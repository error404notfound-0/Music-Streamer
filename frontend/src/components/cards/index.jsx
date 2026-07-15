import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiPlay, FiPause, FiHeart, FiMoreHorizontal } from 'react-icons/fi';
import { HiBadgeCheck } from 'react-icons/hi';
import { usePlayerStore } from '../../store/playerStore';
import { formatCount, formatTime, coverFallback } from '../../utils/format';

/** Animated bars shown on the card that is currently playing. */
export const NowPlayingBars = ({ className = '' }) => (
  <div className={`flex items-end gap-[2px] ${className}`} aria-label="Now playing">
    {[0, 0.15, 0.3, 0.45].map((delay, i) => (
      <span
        key={i}
        className="w-[3px] origin-bottom animate-eq rounded-sm bg-brand"
        style={{ height: 14, animationDelay: `${delay}s` }}
      />
    ))}
  </div>
);

/** Circular play button that fades up on card hover. */
const PlayFab = ({ isPlaying, onClick, visible }) => (
  <motion.button
    onClick={onClick}
    aria-label={isPlaying ? 'Pause' : 'Play'}
    initial={false}
    animate={{ opacity: visible || isPlaying ? 1 : 0, y: visible || isPlaying ? 0 : 8 }}
    transition={{ duration: 0.2 }}
    className="absolute bottom-2 right-2 grid h-11 w-11 place-items-center rounded-full
               bg-brand text-black shadow-xl shadow-black/40 hover:scale-105 hover:bg-brand-accent
               active:scale-95"
  >
    {isPlaying ? <FiPause size={18} /> : <FiPlay size={18} className="ml-0.5" />}
  </motion.button>
);

/* ------------------------------ SongCard ------------------------------ */

export const SongCard = ({ song, queue = [] }) => {
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayerStore();
  const isCurrent = currentSong?._id === song._id;
  const isThisPlaying = isCurrent && isPlaying;

  const handlePlay = (e) => {
    e.preventDefault();
    if (isCurrent) togglePlay();
    else playSong(song, queue.length ? queue : [song]);
  };

  return (
    <motion.div whileHover="hover" initial="rest" animate="rest" className="group">
      <div className="rounded-xl bg-card p-4 transition-colors duration-300 hover:bg-elevated">
        <div className="relative mb-4 overflow-hidden rounded-lg">
          <motion.img
            src={song.cover || coverFallback(song.title)}
            alt={song.title}
            loading="lazy"
            variants={{ rest: { scale: 1 }, hover: { scale: 1.06 } }}
            transition={{ duration: 0.4 }}
            className="aspect-square w-full object-cover"
          />
          {song.isPremium && (
            <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-brand backdrop-blur">
              PREMIUM
            </span>
          )}
          <motion.div variants={{ rest: { opacity: 0 }, hover: { opacity: 1 } }}>
            <PlayFab isPlaying={isThisPlaying} onClick={handlePlay} visible />
          </motion.div>
        </div>

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className={`truncate text-sm font-semibold ${isCurrent ? 'text-brand' : 'text-white'}`}>
              {song.title}
            </h3>
            <Link
              to={`/artist/${song.artist?._id || song.artist}`}
              onClick={(e) => e.stopPropagation()}
              className="truncate text-xs text-muted hover:text-white hover:underline"
            >
              {song.artist?.name || 'Unknown artist'}
            </Link>
          </div>
          {isThisPlaying && <NowPlayingBars className="mt-1 shrink-0" />}
        </div>
      </div>
    </motion.div>
  );
};

/* ------------------------------ SongRow ------------------------------- */

/** Compact list row used on album/playlist/search pages. */
export const SongRow = ({ song, index, queue = [], onLike, onMore, showCover = true }) => {
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayerStore();
  const isCurrent = currentSong?._id === song._id;

  const handlePlay = () => {
    if (isCurrent) togglePlay();
    else playSong(song, queue.length ? queue : [song]);
  };

  return (
    <div
      onDoubleClick={handlePlay}
      className="group grid grid-cols-[24px_1fr_auto] items-center gap-4 rounded-md px-3 py-2
                 transition-colors hover:bg-white/10 md:grid-cols-[24px_1fr_120px_auto]"
    >
      {/* Index swaps to a play button on hover */}
      <div className="relative grid h-5 w-5 place-items-center text-sm text-muted">
        {isCurrent && isPlaying ? (
          <NowPlayingBars />
        ) : (
          <>
            <span className="group-hover:opacity-0">{index + 1}</span>
            <button
              onClick={handlePlay}
              aria-label={`Play ${song.title}`}
              className="absolute inset-0 grid place-items-center opacity-0 group-hover:opacity-100"
            >
              <FiPlay size={14} className="text-white" />
            </button>
          </>
        )}
      </div>

      <div className="flex min-w-0 items-center gap-3">
        {showCover && (
          <img
            src={song.cover || coverFallback(song.title)}
            alt=""
            loading="lazy"
            className="h-10 w-10 shrink-0 rounded object-cover"
          />
        )}
        <div className="min-w-0">
          <p className={`truncate text-sm font-medium ${isCurrent ? 'text-brand' : 'text-white'}`}>
            {song.title}
            {song.isPremium && <span className="ml-2 text-[10px] font-bold text-brand">PREMIUM</span>}
          </p>
          <p className="truncate text-xs text-muted">{song.artist?.name || 'Unknown artist'}</p>
        </div>
      </div>

      <p className="hidden truncate text-xs text-muted md:block">{formatCount(song.plays)} plays</p>

      <div className="flex items-center gap-1">
        {onLike && (
          <button
            onClick={() => onLike(song)}
            aria-label="Like"
            className={`p-2 transition-colors ${
              song.isFavorite ? 'text-brand' : 'text-muted opacity-0 group-hover:opacity-100 hover:text-white'
            }`}
          >
            <FiHeart size={16} fill={song.isFavorite ? 'currentColor' : 'none'} />
          </button>
        )}
        <span className="w-10 text-right text-xs tabular-nums text-muted">{formatTime(song.duration)}</span>
        {onMore && (
          <button
            onClick={() => onMore(song)}
            aria-label="More options"
            className="p-2 text-muted opacity-0 hover:text-white group-hover:opacity-100"
          >
            <FiMoreHorizontal size={16} />
          </button>
        )}
      </div>
    </div>
  );
};

/* ----------------------------- AlbumCard ------------------------------ */

export const AlbumCard = ({ album }) => (
  <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.2 }}>
    <Link to={`/album/${album._id}`} className="block rounded-xl bg-card p-4 transition-colors hover:bg-elevated">
      <div className="mb-4 overflow-hidden rounded-lg">
        <img
          src={album.cover || coverFallback(album.title)}
          alt={album.title}
          loading="lazy"
          className="aspect-square w-full object-cover transition-transform duration-500 hover:scale-105"
        />
      </div>
      <h3 className="truncate text-sm font-semibold">{album.title}</h3>
      <p className="truncate text-xs capitalize text-muted">
        {album.type} · {album.artist?.name || 'Various artists'}
      </p>
    </Link>
  </motion.div>
);

/* ----------------------------- ArtistCard ----------------------------- */

export const ArtistCard = ({ artist }) => (
  <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.2 }}>
    <Link
      to={`/artist/${artist._id}`}
      className="block rounded-xl bg-card p-4 text-center transition-colors hover:bg-elevated"
    >
      <div className="mx-auto mb-4 overflow-hidden rounded-full">
        <img
          src={artist.image || coverFallback(artist.name)}
          alt={artist.name}
          loading="lazy"
          className="aspect-square w-full object-cover transition-transform duration-500 hover:scale-105"
        />
      </div>
      <h3 className="flex items-center justify-center gap-1 truncate text-sm font-semibold">
        {artist.name}
        {artist.verified && <HiBadgeCheck className="shrink-0 text-brand" size={14} />}
      </h3>
      <p className="text-xs text-muted">{formatCount(artist.monthlyListeners)} monthly listeners</p>
    </Link>
  </motion.div>
);

/* ---------------------------- PlaylistCard ---------------------------- */

export const PlaylistCard = ({ playlist }) => (
  <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.2 }}>
    <Link to={`/playlist/${playlist._id}`} className="block rounded-xl bg-card p-4 transition-colors hover:bg-elevated">
      <div className="mb-4 overflow-hidden rounded-lg">
        <img
          src={playlist.cover || coverFallback(playlist.name)}
          alt={playlist.name}
          loading="lazy"
          className="aspect-square w-full object-cover transition-transform duration-500 hover:scale-105"
        />
      </div>
      <h3 className="truncate text-sm font-semibold">{playlist.name}</h3>
      <p className="line-clamp-2 text-xs text-muted">
        {playlist.description || `By ${playlist.owner?.name || 'you'}`}
      </p>
    </Link>
  </motion.div>
);

/* ---------------------------- Section shell --------------------------- */

/** "Heading + See all" wrapper used by every carousel row on Home/Browse. */
export const Section = ({ title, subtitle, action, children }) => (
  <section className="mb-10">
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-bold tracking-tight md:text-2xl">{title}</h2>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

/** Responsive grid used for every card type. */
export const CardGrid = ({ children, className = '' }) => (
  <div className={`grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 ${className}`}>
    {children}
  </div>
);
