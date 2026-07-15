import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiBell, FiGlobe, FiMusic, FiLogOut, FiMonitor, FiCommand } from 'react-icons/fi';
import { userApi } from '../services/endpoints';
import { useAuthStore } from '../store/authStore';
import { Button, ConfirmModal } from '../components/ui';
import { toast } from '../store/toastStore';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ta', label: 'தமிழ்' },
];

const QUALITIES = [
  { value: 'low', label: 'Low', desc: 'Uses the least data (~96 kbps)' },
  { value: 'normal', label: 'Normal', desc: 'Balanced quality (~160 kbps)' },
  { value: 'high', label: 'High', desc: 'Best quality (~320 kbps)' },
];

const SHORTCUTS = [
  ['Space', 'Play / pause'],
  ['← / →', 'Seek 10 seconds'],
  ['Shift + ← / →', 'Previous / next track'],
  ['↑ / ↓', 'Volume up / down'],
  ['M', 'Mute'],
  ['S', 'Shuffle'],
  ['R', 'Repeat mode'],
  ['F', 'Full screen player'],
];

/** Reusable settings block. */
const Card = ({ icon: Icon, title, description, children }) => (
  <section className="rounded-xl bg-card p-6">
    <h2 className="mb-1 flex items-center gap-2 text-lg font-bold">
      <Icon size={17} className="text-brand" /> {title}
    </h2>
    {description && <p className="mb-4 text-sm text-muted">{description}</p>}
    {children}
  </section>
);

/** Accessible switch. */
const Toggle = ({ checked, onChange, label }) => (
  <button
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-brand' : 'bg-white/20'}`}
  >
    <span
      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
        checked ? 'translate-x-[22px]' : 'translate-x-0.5'
      }`}
    />
  </button>
);

const Settings = () => {
  const { user, setUser, logout } = useAuthStore();
  const navigate = useNavigate();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [settings, setSettings] = useState({
    language: user?.settings?.language ?? 'en',
    notifications: user?.settings?.notifications ?? true,
    audioQuality: user?.settings?.audioQuality ?? 'normal',
    theme: user?.settings?.theme ?? 'dark',
  });

  /** Optimistically update local state, then persist. */
  const update = async (patch) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    setSaving(true);
    try {
      const updated = await userApi.updateProfile({ settings: next });
      setUser(updated);
      toast.success('Settings saved');
    } catch (err) {
      setSettings(settings); // roll back
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/login');
  };

  return (
    <div className="max-w-3xl pt-4">
      <h1 className="mb-1 text-2xl font-bold md:text-3xl">Settings</h1>
      <p className="mb-8 text-sm text-muted">
        {saving ? 'Saving…' : 'Changes are saved automatically.'}
      </p>

      <div className="space-y-6">
        {/* ---------- Notifications ---------- */}
        <Card icon={FiBell} title="Notifications" description="Choose what we tell you about.">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">New releases and recommendations</p>
              <p className="text-xs text-subtle">
                Get notified when artists you follow release something new.
              </p>
            </div>
            <Toggle
              checked={settings.notifications}
              onChange={(v) => update({ notifications: v })}
              label="Notifications"
            />
          </div>
        </Card>

        {/* ---------- Language ---------- */}
        <Card icon={FiGlobe} title="Language" description="Language for the interface.">
          <select
            value={settings.language}
            onChange={(e) => update({ language: e.target.value })}
            className="input max-w-xs"
            aria-label="Language"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} className="bg-elevated">{l.label}</option>
            ))}
          </select>
          <p className="mt-2 text-xs text-subtle">
            Your choice is saved to your account. UI strings are English-only for now — wiring this
            to i18n is a follow-up (see the README).
          </p>
        </Card>

        {/* ---------- Audio ---------- */}
        <Card icon={FiMusic} title="Audio quality" description="Higher quality uses more data.">
          <div className="space-y-2">
            {QUALITIES.map((q) => (
              <label
                key={q.value}
                className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${
                  settings.audioQuality === q.value
                    ? 'border-brand bg-brand/10'
                    : 'border-white/10 hover:bg-white/5'
                }`}
              >
                <input
                  type="radio"
                  name="quality"
                  value={q.value}
                  checked={settings.audioQuality === q.value}
                  onChange={() => update({ audioQuality: q.value })}
                  className="h-4 w-4 accent-[#1DB954]"
                />
                <div>
                  <p className="text-sm font-medium">{q.label}</p>
                  <p className="text-xs text-subtle">{q.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </Card>

        {/* ---------- Theme ---------- */}
        <Card icon={FiMonitor} title="Theme" description="How the app looks.">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Dark mode</p>
              <p className="text-xs text-subtle">
                The interface is designed dark-first. A light theme isn't implemented yet.
              </p>
            </div>
            <Toggle checked disabled onChange={() => toast.info('Light theme is not available yet')} label="Dark mode" />
          </div>
        </Card>

        {/* ---------- Shortcuts ---------- */}
        <Card icon={FiCommand} title="Keyboard shortcuts" description="Available anywhere except in text fields.">
          <div className="grid gap-2 sm:grid-cols-2">
            {SHORTCUTS.map(([key, action]) => (
              <div key={key} className="flex items-center justify-between gap-3 rounded-lg bg-white/5 px-3 py-2">
                <span className="text-xs text-muted">{action}</span>
                <kbd className="rounded border border-white/15 bg-black/40 px-2 py-0.5 text-[11px] font-semibold">
                  {key}
                </kbd>
              </div>
            ))}
          </div>
        </Card>

        {/* ---------- Account ---------- */}
        <Card icon={FiLogOut} title="Account">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">{user?.name}</p>
              <p className="text-xs text-subtle">{user?.email}</p>
            </div>
            <Button variant="danger" size="sm" onClick={() => setLogoutOpen(true)} className="gap-1.5">
              <FiLogOut size={13} /> Log out
            </Button>
          </div>
        </Card>
      </div>

      <ConfirmModal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={handleLogout}
        title="Log out?"
        message="You'll need to sign in again to keep listening."
        confirmLabel="Log out"
      />
    </div>
  );
};

export default Settings;
