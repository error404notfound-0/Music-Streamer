import { NavLink } from 'react-router-dom';
import { FiHome, FiSearch, FiGrid, FiHeart } from 'react-icons/fi';
import { usePlayerStore } from '../../store/playerStore';

const ITEMS = [
  { to: '/home', label: 'Home', icon: FiHome },
  { to: '/search', label: 'Search', icon: FiSearch },
  { to: '/browse', label: 'Browse', icon: FiGrid },
  { to: '/library/liked', label: 'Library', icon: FiHeart },
];

/**
 * Bottom tab bar for small screens. Sits above the player when a track is
 * loaded, otherwise flush with the bottom edge.
 */
const MobileNav = () => {
  const currentSong = usePlayerStore((s) => s.currentSong);

  return (
    <nav
      className="fixed inset-x-0 z-30 border-t border-white/10 bg-black/90 backdrop-blur-xl lg:hidden"
      style={{ bottom: currentSong ? 'var(--player-h)' : 0 }}
    >
      <div className="flex items-center justify-around">
        {ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors ${
                isActive ? 'text-brand' : 'text-muted'
              }`
            }
          >
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

export default MobileNav;
