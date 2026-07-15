import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiChevronLeft, FiChevronRight, FiUser, FiLogOut, FiSettings, FiShield, FiStar } from 'react-icons/fi';
import { useAuthStore } from '../../store/authStore';
import { useClickOutside } from '../../hooks';
import { Button } from '../ui';
import { toast } from '../../store/toastStore';

/** Sticky top bar: history nav, upgrade CTA and the account menu. */
const Topbar = () => {
  const navigate = useNavigate();
  const { user, logout, isAdmin, isPremium } = useAuthStore();
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(() => setOpen(false));

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 bg-base/70 px-4 py-3 backdrop-blur-xl md:px-6">
      {/* Browser-style history controls */}
      <div className="hidden items-center gap-2 md:flex">
        <button
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white/80 hover:text-white"
        >
          <FiChevronLeft size={18} />
        </button>
        <button
          onClick={() => navigate(1)}
          aria-label="Go forward"
          className="grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white/80 hover:text-white"
        >
          <FiChevronRight size={18} />
        </button>
      </div>

      <div className="flex-1 md:hidden" />

      <div className="flex items-center gap-3">
        {!isPremium() && (
          <Link to="/premium" className="hidden sm:block">
            <Button size="sm" variant="ghost" className="gap-1.5">
              <FiStar size={14} /> Upgrade
            </Button>
          </Link>
        )}

        <div className="relative" ref={ref}>
          <button
            onClick={() => setOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={open}
            className="flex items-center gap-2 rounded-full bg-black/60 p-1 pr-3 transition-colors hover:bg-black/80"
          >
            {user?.avatar ? (
              <img src={user.avatar} alt="" className="h-7 w-7 rounded-full object-cover" />
            ) : (
              <span className="grid h-7 w-7 place-items-center rounded-full bg-brand text-sm font-bold text-black">
                {user?.name?.[0]?.toUpperCase() ?? '?'}
              </span>
            )}
            <span className="hidden max-w-[8rem] truncate text-sm font-semibold sm:block">{user?.name}</span>
          </button>

          <AnimatePresence>
            {open && (
              <motion.div
                role="menu"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="absolute right-0 mt-2 w-52 overflow-hidden rounded-lg border border-white/10 bg-elevated shadow-2xl"
              >
                <div className="border-b border-white/10 px-4 py-3">
                  <p className="truncate text-sm font-semibold">{user?.name}</p>
                  <p className="truncate text-xs text-muted">{user?.email}</p>
                  {isPremium() && (
                    <span className="mt-1 inline-block rounded-full bg-brand/20 px-2 py-0.5 text-[10px] font-bold text-brand">
                      PREMIUM
                    </span>
                  )}
                </div>

                {[
                  { to: '/profile', label: 'Profile', icon: FiUser },
                  { to: '/settings', label: 'Settings', icon: FiSettings },
                  ...(isAdmin() ? [{ to: '/admin', label: 'Admin Dashboard', icon: FiShield }] : []),
                ].map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-muted hover:bg-white/10 hover:text-white"
                  >
                    <Icon size={15} /> {label}
                  </Link>
                ))}

                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 border-t border-white/10 px-4 py-2.5 text-sm text-muted hover:bg-white/10 hover:text-white"
                >
                  <FiLogOut size={15} /> Log out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};

export default Topbar;
