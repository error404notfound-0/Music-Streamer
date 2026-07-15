import { Outlet, useLocation } from 'react-router-dom';
import { Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import MobileNav from '../components/layout/MobileNav';
import Player from '../components/player/Player';
import { PageLoader } from '../components/ui';
import { useKeyboardShortcuts } from '../hooks';
import { usePlayerStore } from '../store/playerStore';

/**
 * Shell for the authenticated app: sidebar + topbar + routed page + player.
 * Page transitions are keyed on the pathname.
 */
const MainLayout = () => {
  const location = useLocation();
  const currentSong = usePlayerStore((s) => s.currentSong);

  useKeyboardShortcuts();

  return (
    <div className="flex h-screen overflow-hidden bg-black">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <main
          className="flex-1 overflow-y-auto rounded-none bg-gradient-to-b from-[#1f1f1f] to-base lg:m-2 lg:ml-0 lg:rounded-lg"
          style={{
            // Leave room for the player and the mobile tab bar.
            paddingBottom: currentSong ? 'calc(var(--player-h) + 64px)' : '64px',
          }}
        >
          <Topbar />

          <div className="px-4 pb-8 md:px-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              >
                <Suspense fallback={<PageLoader />}>
                  <Outlet />
                </Suspense>
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      <MobileNav />
      <Player />
    </div>
  );
};

export default MainLayout;
