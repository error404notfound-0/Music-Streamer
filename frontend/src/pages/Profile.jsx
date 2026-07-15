import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiCamera, FiLock, FiDownload, FiStar } from 'react-icons/fi';
import { userApi, authApi, favoriteApi, historyApi } from '../services/endpoints';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui';
import { toast } from '../store/toastStore';
import { formatDate } from '../utils/format';

/** Small stat tile. */
const Stat = ({ label, value }) => (
  <div className="rounded-xl bg-card p-4 text-center">
    <p className="text-2xl font-bold text-brand">{value}</p>
    <p className="text-xs text-muted">{label}</p>
  </div>
);

const Profile = () => {
  const { user, setUser, isPremium } = useAuthStore();
  const qc = useQueryClient();
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  /* ---------- counts for the stat row ---------- */
  const liked = useQuery({ queryKey: ['favorites', 'Song'], queryFn: () => favoriteApi.list('Song') });
  const history = useQuery({ queryKey: ['history'], queryFn: () => historyApi.list(50) });
  const likedAlbums = useQuery({ queryKey: ['favorites', 'Album'], queryFn: () => favoriteApi.list('Album') });

  /* ---------- profile form ---------- */
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({ defaultValues: { name: user?.name ?? '' } });

  const onSaveProfile = async ({ name }) => {
    try {
      const updated = await userApi.updateProfile({ name });
      setUser(updated);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    }
  };

  /* ---------- avatar ---------- */
  const onAvatarPicked = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Cheap client-side guard; the server enforces this too.
    if (file.size > 5 * 1024 * 1024) return toast.error('Image must be under 5 MB');
    if (!file.type.startsWith('image/')) return toast.error('Please choose an image file');

    setUploading(true);
    try {
      const form = new FormData();
      form.append('image', file);
      const { avatar } = await userApi.uploadAvatar(form);
      setUser({ ...user, avatar });
      toast.success('Avatar updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  /* ---------- password ---------- */
  const passwordForm = useForm({ defaultValues: { currentPassword: '', newPassword: '' } });

  const changePassword = useMutation({
    mutationFn: (values) => authApi.changePassword(values),
    onSuccess: () => {
      toast.success('Password changed');
      passwordForm.reset();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <div className="pt-4">
      {/* ---------- Header ---------- */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex flex-col items-center gap-6 md:flex-row md:items-end"
      >
        <div className="group relative">
          {user?.avatar ? (
            <img src={user.avatar} alt="" className="h-40 w-40 rounded-full object-cover shadow-2xl" />
          ) : (
            <div className="grid h-40 w-40 place-items-center rounded-full bg-brand text-6xl font-bold text-black shadow-2xl">
              {user?.name?.[0]?.toUpperCase()}
            </div>
          )}

          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            aria-label="Change avatar"
            className="absolute inset-0 grid place-items-center rounded-full bg-black/60 opacity-0
                       transition-opacity group-hover:opacity-100 disabled:opacity-60"
          >
            <FiCamera size={28} />
            <span className="mt-1 text-xs font-semibold">{uploading ? 'Uploading…' : 'Change'}</span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onAvatarPicked} />
        </div>

        <div className="text-center md:text-left">
          <p className="text-xs font-bold uppercase tracking-wider">Profile</p>
          <h1 className="my-2 text-4xl font-extrabold tracking-tight md:text-6xl">{user?.name}</h1>
          <p className="text-sm text-muted">
            {user?.email} · Joined {formatDate(user?.createdAt)}
          </p>
          {isPremium() && (
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-brand/20 px-3 py-1 text-xs font-bold text-brand">
              <FiStar size={11} /> PREMIUM
            </span>
          )}
        </div>
      </motion.div>

      {/* ---------- Stats ---------- */}
      <div className="mb-10 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Liked songs" value={liked.data?.meta?.total ?? 0} />
        <Stat label="Saved albums" value={likedAlbums.data?.meta?.total ?? 0} />
        <Stat label="Recently played" value={history.data?.length ?? 0} />
        <Stat label="Following" value={user?.followedArtists?.length ?? 0} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ---------- Edit profile ---------- */}
        <section className="rounded-xl bg-card p-6">
          <h2 className="mb-4 text-lg font-bold">Edit profile</h2>
          <form onSubmit={handleSubmit(onSaveProfile)} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Display name</label>
              <input
                className="input"
                {...register('name', {
                  required: 'Name is required',
                  maxLength: { value: 60, message: 'Name is too long' },
                })}
              />
              {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Email</label>
              <input className="input opacity-60" value={user?.email ?? ''} disabled />
              <p className="mt-1 text-xs text-subtle">Email cannot be changed.</p>
            </div>

            <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
              Save changes
            </Button>
          </form>
        </section>

        {/* ---------- Change password ---------- */}
        <section className="rounded-xl bg-card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <FiLock size={17} /> Change password
          </h2>

          {user?.provider === 'google' ? (
            <p className="text-sm text-muted">
              You signed in with Google, so there's no password to change here. Manage it from your
              Google account.
            </p>
          ) : (
            <form
              onSubmit={passwordForm.handleSubmit((v) => changePassword.mutate(v))}
              className="space-y-4"
            >
              <div>
                <label className="mb-1.5 block text-sm font-medium">Current password</label>
                <input
                  type="password"
                  autoComplete="current-password"
                  className="input"
                  {...passwordForm.register('currentPassword', { required: 'Required' })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">New password</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  className="input"
                  {...passwordForm.register('newPassword', {
                    required: 'Required',
                    minLength: { value: 8, message: 'At least 8 characters' },
                    validate: {
                      hasLetter: (v) => /[a-zA-Z]/.test(v) || 'Must contain a letter',
                      hasNumber: (v) => /\d/.test(v) || 'Must contain a number',
                    },
                  })}
                />
                {passwordForm.formState.errors.newPassword && (
                  <p className="mt-1 text-xs text-red-400">
                    {passwordForm.formState.errors.newPassword.message}
                  </p>
                )}
              </div>

              <Button type="submit" loading={changePassword.isPending}>Update password</Button>
            </form>
          )}
        </section>

        {/* ---------- Downloads ---------- */}
        <section className="rounded-xl bg-card p-6 lg:col-span-2">
          <h2 className="mb-2 flex items-center gap-2 text-lg font-bold">
            <FiDownload size={17} /> Downloads
          </h2>
          {isPremium() ? (
            <p className="text-sm text-muted">
              You have no downloaded tracks on this device. Offline downloads require the service
              worker cache — see the README for how to enable it.
            </p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-muted">Offline downloads are a Premium feature.</p>
              <Link to="/premium"><Button size="sm" className="gap-1.5"><FiStar size={13} /> Upgrade</Button></Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Profile;
