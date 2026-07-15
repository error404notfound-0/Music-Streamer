import { useMemo, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiX, FiTrash2, FiMusic } from 'react-icons/fi';
import { usePlayerStore } from '../../store/playerStore';
import { formatTime, coverFallback } from '../../utils/format';
import { NowPlayingBars } from '../cards';
import { EmptyState } from '../ui';

/** Shared slide-over shell for the queue/lyrics panels. */
const SidePanel = ({ title, onClose, children }) => (
  <motion.aside
    initial={{ x: '100%' }}
    animate={{ x: 0 }}
    exit={{ x: '100%' }}
    transition={{ type: 'spring', damping: 26, stiffness: 240 }}
    className="fixed right-0 top-0 z-50 flex h-[calc(100vh-var(--player-h))] w-full flex-col
               border-l border-white/10 bg-elevated/95 backdrop-blur-2xl sm:w-96"
  >
    <div className="flex items-center justify-between border-b border-white/10 p-4">
      <h3 className="font-semibold">{title}</h3>
      <button onClick={onClose} aria-label="Close panel" className="rounded-full p-1.5 text-muted hover:bg-white/10 hover:text-white">
        <FiX size={18} />
      </button>
    </div>
    <div className="flex-1 overflow-y-auto">{children}</div>
  </motion.aside>
);

/* ------------------------------ Queue -------------------------------- */

export const QueuePanel = () => {
  const { queue, currentIndex, currentSong, isPlaying, playAt, removeFromQueue, clearQueue, toggleQueue } =
    usePlayerStore();

  const upNext = queue.slice(currentIndex + 1);

  return (
    <SidePanel title="Queue" onClose={toggleQueue}>
      {currentSong && (
        <div className="p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Now playing</p>
          <div className="flex items-center gap-3 rounded-lg bg-white/5 p-2">
            <img src={currentSong.cover || coverFallback(currentSong.title)} alt="" className="h-11 w-11 rounded object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-brand">{currentSong.title}</p>
              <p className="truncate text-xs text-muted">{currentSong.artist?.name}</p>
            </div>
            {isPlaying && <NowPlayingBars />}
          </div>
        </div>
      )}

      <div className="px-4 pb-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Next up ({upNext.length})
          </p>
          {queue.length > 0 && (
            <button onClick={clearQueue} className="text-xs text-muted hover:text-white">
              Clear
            </button>
          )}
        </div>

        {upNext.length === 0 ? (
          <p className="py-8 text-center text-sm text-subtle">
            Nothing queued. Play an album or playlist to fill this up.
          </p>
        ) : (
          upNext.map((song, i) => {
            const queueIndex = currentIndex + 1 + i;
            return (
              <div
                key={`${song._id}-${queueIndex}`}
                className="group flex items-center gap-3 rounded-lg p-2 hover:bg-white/10"
              >
                <button onClick={() => playAt(queueIndex)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <img src={song.cover || coverFallback(song.title)} alt="" className="h-10 w-10 rounded object-cover" />
                  <div className="min-w-0">
                    <p className="truncate text-sm">{song.title}</p>
                    <p className="truncate text-xs text-muted">{song.artist?.name}</p>
                  </div>
                </button>
                <span className="text-xs tabular-nums text-subtle">{formatTime(song.duration)}</span>
                <button
                  onClick={() => removeFromQueue(queueIndex)}
                  aria-label={`Remove ${song.title} from queue`}
                  className="p-1.5 text-muted opacity-0 hover:text-red-400 group-hover:opacity-100"
                >
                  <FiTrash2 size={14} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </SidePanel>
  );
};

/* ------------------------------ Lyrics ------------------------------- */

/**
 * Time-synced lyrics. The active line is derived from playback progress and
 * scrolled into view as it changes.
 */
export const LyricsScroller = () => {
  const { currentSong, progress, seek } = usePlayerStore();
  const activeRef = useRef(null);

  const lyrics = currentSong?.lyrics ?? [];

  const activeIndex = useMemo(() => {
    if (!lyrics.length) return -1;
    // Last line whose timestamp has passed.
    let idx = -1;
    for (let i = 0; i < lyrics.length; i++) {
      if (lyrics[i].time <= progress) idx = i;
      else break;
    }
    return idx;
  }, [lyrics, progress]);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeIndex]);

  if (!lyrics.length) {
    return (
      <EmptyState
        icon={FiMusic}
        title="No lyrics available"
        message="This track doesn't have lyrics yet. An admin can add timestamped lines when uploading."
      />
    );
  }

  return (
    <div className="h-full overflow-y-auto px-6 py-8 mask-fade-b">
      {lyrics.map((line, i) => (
        <button
          key={i}
          ref={i === activeIndex ? activeRef : null}
          onClick={() => seek(line.time)}
          className={`block w-full py-2 text-left text-lg font-semibold transition-all duration-300 md:text-2xl ${
            i === activeIndex
              ? 'scale-100 text-white'
              : 'scale-95 text-white/30 hover:text-white/60'
          }`}
        >
          {line.text}
        </button>
      ))}
    </div>
  );
};

export const LyricsPanel = () => {
  const { toggleLyrics } = usePlayerStore();
  return (
    <SidePanel title="Lyrics" onClose={toggleLyrics}>
      <LyricsScroller />
    </SidePanel>
  );
};
