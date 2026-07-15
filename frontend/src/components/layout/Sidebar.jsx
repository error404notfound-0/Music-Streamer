import { NavLink, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiHome, FiSearch, FiGrid, FiHeart, FiClock, FiPlusCircle, FiSettings, FiShield,
} from 'react-icons/fi';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import { playlistApi } from '../../services/endpoints';

const NAV = [
  { to: '/home', label: 'Home', icon: FiHome },
  { to: '/search', label: 'Search', icon: FiSearch },
  { to: '/browse', label: 'Browse', icon: FiGrid },
];

const LIBRARY = [
  { to: '/library/liked', label: 'Liked Songs', icon: FiHeart },
  { to: '/library/history', label: 'Recently Played', icon: FiClock },
];

const linkClass = ({ isActive }) =>
  `group relative flex items-center gap-4 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors ${
    isActive ? 'text-white' : 'text-muted hover:text-white'
  }`;

/** Persistent desktop sidebar. Hidden below lg; MobileNav takes over there. */
const Sidebar = () => {
  const { user, isAdmin } = useAuthStore();

  // The user's own playlists, for quick navigation.
  const { data } = useQuery({
    queryKey: ['playlists', 'mine'],
    queryFn: () => playlistApi.list({ mine: true, limit: 30 }),
    enabled: Boolean(user),
    staleTime: 60_000,
  });

  return (
    <aside className="hidden w-64 shrink-0 flex-col gap-2 p-2 lg:flex">
      {/* Brand */}
      <div className="rounded-lg bg-card px-5 py-4">
        <Link to="/home" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-black">♪</span>
          <span>Music<span className="text-brand">Stream</span></span>
        </Link>
      </div>

      {/* Primary nav */}
      <nav className="rounded-lg bg-card p-2">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={linkClass}>
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active"
                    className="absolute inset-y-1 left-0 w-1 rounded-r bg-brand"
                  />
                )}
                <Icon size={20} className="shrink-0" />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Library */}
      <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-card p-2">
        <div className="px-3 py-2">
          <p className="text-xs font-bold uppercase tracking-wider text-subtle">Your Library</p>
        </div>

        {LIBRARY.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={linkClass}>
            <Icon size={18} className="shrink-0" />
            {label}
          </NavLink>
        ))}

        <NavLink to="/library/playlists" className={linkClass}>
          <FiPlusCircle size={18} className="shrink-0" />
          Create Playlist
        </NavLink>

        <div className="my-2 h-px bg-white/10" />

        {/* Playlist list scrolls independently */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {data?.items?.map((pl) => (
            <NavLink
              key={pl._id}
              to={`/playlist/${pl._id}`}
              className={({ isActive }) =>
                `block truncate rounded-md px-3 py-2 text-sm transition-colors ${
                  isActive ? 'bg-white/10 text-white' : 'text-muted hover:text-white'
                }`
              }
            >
              {pl.name}
            </NavLink>
          ))}
          {data?.items?.length === 0 && (
            <p className="px-3 py-2 text-xs text-subtle">No playlists yet.</p>
          )}
        </div>

        {/* Footer links */}
        <div className="mt-2 border-t border-white/10 pt-2">
          {isAdmin() && (
            <NavLink to="/admin" className={linkClass}>
              <FiShield size={18} className="shrink-0 text-brand" />
              Admin
            </NavLink>
          )}
          <NavLink to="/settings" className={linkClass}>
            <FiSettings size={18} className="shrink-0" />
            Settings
          </NavLink>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
