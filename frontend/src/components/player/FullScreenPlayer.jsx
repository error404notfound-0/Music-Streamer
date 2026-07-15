import { motion } from 'framer-motion';
import {
  FiPlay, FiPause, FiSkipBack, FiSkipForward, FiShuffle, FiRepeat,
  FiChevronDown, FiList, FiMic,
} from 'react-icons/fi';
import { usePlayerStore } from '../../store/playerStore';
import { formatTime, coverFallback } from '../../utils/format';
import { RangeSlider } from './Player';
import Visualizer from './Visualizer';
import { LyricsScroller } from './Panels';

/**
 * Immersive full-screen player: blurred cover as the backdrop, a slowly
 * rotating "record" for the art, live spectrum and synced lyrics.
 */
const FullScreenPlayer = () => {
  const {
    currentSong, isPlaying, progress, duration, shuffle, repeat, showLyrics,
    togglePlay, next, prev, seek, toggleShuffle, cycleRepeat,
    toggleFullScreen, toggleQueue, toggleLyrics,
  } = usePlayerStore();

  if (!currentSong) return null;
  const cover = currentSong.cover || coverFallback(currentSong.title);

  return (
    <motion.div
      initial={{ opacity: 0, y: '100%' }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: '100%' }}
      transition={{ type: 'spring', damping: 28, stiffness: 220 }}
      className="fixed inset-0 z-[60] overflow-hidden bg-base"
    >
      {/* Blurred artwork backdrop + drifting brand gradients */}
      <div className="absolute inset-0">
        <img src={cover} alt="" className="h-full w-full scale-125 object-cover opacity-30 blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-base/80 to-base" />
        <div className="absolute -left-32 top-0 h-96 w-96 animate-gradient-drift rounded-full bg-brand/20 blur-3xl" />
        <div
          className="absolute -right-32 bottom-0 h-96 w-96 animate-gradient-drift rounded-full bg-purple-500/20 blur-3xl"
          style={{ animationDelay: '4s' }}
        />
      </div>

      <div className="relative flex h-full flex-col p-4 md:p-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <button
            onClick={toggleFullScreen}
            aria-label="Close full screen"
            className="rounded-full p-2.5 text-white/70 hover:bg-white/10 hover:text-white"
          >
            <FiChevronDown size={24} />
          </button>
          <p className="text-xs font-semibold uppercase tracking-widest text-white/60">Now Playing</p>
          <div className="flex gap-1">
            <button
              onClick={toggleLyrics}
              aria-label="Lyrics"
              className={`rounded-full p-2.5 hover:bg-white/10 ${showLyrics ? 'text-brand' : 'text-white/70'}`}
            >
              <FiMic size={20} />
            </button>
            <button
              onClick={toggleQueue}
              aria-label="Queue"
              className="rounded-full p-2.5 text-white/70 hover:bg-white/10 hover:text-white"
            >
              <FiList size={20} />
            </button>
          </div>
        </div>

        {/* Body: art (+ lyrics when open) */}
        <div className="grid flex-1 items-center gap-8 overflow-hidden py-4 lg:grid-cols-2">
          <div className="flex justify-center">
            <motion.div
              animate={{ rotate: isPlaying ? 360 : 0 }}
              transition={{ duration: 24, repeat: isPlaying ? Infinity : 0, ease: 'linear' }}
              className="relative"
              style={{ perspective: 1000 }}
            >
              <img
                src={cover}
                alt={currentSong.title}
                className="aspect-square w-56 rounded-full object-cover shadow-2xl shadow-black/60
                           ring-1 ring-white/10 sm:w-72 lg:w-80"
              />
              {/* Record spindle */}
              <div className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-black/60 bg-base" />
              <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/40" />
            </motion.div>
          </div>

          {showLyrics && (
            <div className="hidden h-full max-h-[50vh] overflow-hidden lg:block">
              <LyricsScroller />
            </div>
          )}
        </div>

        {/* Footer: meta, visualizer, seek, transport */}
        <div className="mx-auto w-full max-w-2xl">
          <div className="mb-3 text-center">
            <h2 className="truncate text-2xl font-bold md:text-3xl">{currentSong.title}</h2>
            <p className="truncate text-muted">{currentSong.artist?.name || 'Unknown artist'}</p>
          </div>

          <Visualizer height={48} bars={64} className="mb-2 opacity-80" />

          <div className="mb-4 flex items-center gap-3 text-xs tabular-nums text-muted">
            <span className="w-10 text-right">{formatTime(progress)}</span>
            <div className="flex-1">
              <RangeSlider value={progress} max={duration} onChange={seek} ariaLabel="Seek" />
            </div>
            <span className="w-10">{formatTime(duration)}</span>
          </div>

          <div className="flex items-center justify-center gap-6">
            <button
              onClick={toggleShuffle}
              aria-label="Shuffle"
              aria-pressed={shuffle}
              className={shuffle ? 'text-brand' : 'text-muted hover:text-white'}
            >
              <FiShuffle size={20} />
            </button>
            <button onClick={prev} aria-label="Previous" className="text-white/80 hover:text-white">
              <FiSkipBack size={28} fill="currentColor" />
            </button>
            <button
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="grid h-16 w-16 place-items-center rounded-full bg-white text-black
                         transition-transform hover:scale-105 active:scale-95"
            >
              {isPlaying ? <FiPause size={26} fill="currentColor" /> : <FiPlay size={26} fill="currentColor" className="ml-1" />}
            </button>
            <button onClick={() => next(false)} aria-label="Next" className="text-white/80 hover:text-white">
              <FiSkipForward size={28} fill="currentColor" />
            </button>
            <button
              onClick={cycleRepeat}
              aria-label={`Repeat: ${repeat}`}
              className={`relative ${repeat !== 'off' ? 'text-brand' : 'text-muted hover:text-white'}`}
            >
              <FiRepeat size={20} />
              {repeat === 'one' && <span className="absolute -right-1 -top-1 text-[10px] font-bold">1</span>}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default FullScreenPlayer;
