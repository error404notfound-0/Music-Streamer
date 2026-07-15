import { Outlet, NavLink, Link, useLocation } from 'react-router-dom';
import { Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiBarChart2, FiMusic, FiUsers, FiDisc, FiMic, FiTag, FiArrowLeft,
} from 'react-icons/fi';
import { PageLoader } from '../components/ui';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: FiBarChart2, end: true },
  { to: '/admin/songs', label: 'Songs', icon: FiMusic },
  { to: '/admin/artists', label: 'Artists', icon: FiMic },
  { to: '/admin/albums', label: 'Albums', icon: FiDisc },
  { to: '/admin/genres', label: 'Genres', icon: FiTag },
  { to: '/admin/users', label: 'Users', icon: FiUsers },
];

/** Admin shell — separate chrome from the listener-facing app. */
const AdminLayout = () => {
  const location = useLocation();

  return (
    <div className="flex min-h-screen bg-base">
      <aside className="hidden w-60 shrink-0 border-r border-white/10 bg-card p-4 md:block">
        <Link to="/home" className="mb-6 flex items-center gap-2 text-sm text-muted hover:text-white">
          <FiArrowLeft size={16} /> Back to app
        </Link>

        <p className="mb-4 px-3 text-xs font-bold uppercase tracking-wider text-subtle">Admin</p>

        <nav className="space-y-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'bg-brand/15 text-brand' : 'text-muted hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon size={17} /> {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Mobile admin nav */}
        <div className="flex gap-1 overflow-x-auto border-b border-white/10 bg-card p-2 md:hidden">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
                  isActive ? 'bg-brand text-black' : 'text-muted'
                }`
              }
            >
              <Icon size={13} /> {label}
            </NavLink>
          ))}
        </div>

        <main className="p-4 md:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Suspense fallback={<PageLoader />}>
                <Outlet />
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
