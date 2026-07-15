import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiPlay, FiPause, FiSkipBack, FiSkipForward, FiShuffle, FiRepeat,
  FiVolume2, FiVolume1, FiVolumeX, FiList, FiMaximize2, FiHeart, FiMic,
} from 'react-icons/fi';
import { usePlayerStore } from '../../store/playerStore';
import { useAuthStore } from '../../store/authStore';
import { favoriteApi } from '../../services/endpoints';
import { toast } from '../../store/toastStore';
import { formatTime, coverFallback } from '../../utils/format';
import { Spinner } from '../ui';
import FullScreenPlayer from './FullScreenPlayer';
import { QueuePanel, LyricsPanel } from './Panels';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

/**
 * Binds the singleton <audio> element's events to the store. Rendered once.
 * Kept separate from the UI so the listeners attach exactly once.
 */
const useAudioEngine = () => {
  const { getAudioElement, _setProgress, _setDuration, _syncHistory, next, currentSong } =
    usePlayerStore();
  const lastSync = useRef(0);

  useEffect(() => {
    const el = getAudioElement();
    if (!el) return undefined;

    const onTime = () => {
      _setProgress(el.currentTime);
      // Persist listening position at most once every 15s.
      if (el.currentTime - lastSync.current > 15) {
        lastSync.current = el.currentTime;
        _syncHistory(false);
      }
    };
    const onLoaded = () => _setDuration(el.duration || 0);
    const onEnded = () => {
      _syncHistory(true);
      lastSync.current = 0;
      next(true); // auto-advance honours repeat mode
    };
    const onError = () => {
      if (el.src) toast.error('Could not play this track. The audio source may be unavailable.');
    };

    el.addEventListener('timeupdate', onTime);
    el.addEventListener('loadedmetadata', onLoaded);
    el.addEventListener('ended', onEnded);
    el.addEventListener('error', onError);

    return () => {
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('loadedmetadata', onLoaded);
      el.removeEventListener('ended', onEnded);
      el.removeEventListener('error', onError);
    };
  }, [getAudioElement, _setProgress, _setDuration, _syncHistory, next]);

  // Media Session: lock-screen / hardware media key integration.
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentSong) return;
    navigator.mediaSession.metadata = new window.MediaMetadata({
      title: currentSong.title,
      artist: currentSong.artist?.name || 'Unknown artist',
      album: currentSong.album?.title || '',
      artwork: [{ src: currentSong.cover || coverFallback(currentSong.title), sizes: '512x512' }],
    });
  }, [currentSong]);
};

/** Seek/volume slider with a filled track that follows the value. */
export const RangeSlider = ({ value, max, onChange, className = '', ariaLabel }) => {
  const percent = max > 0 ? (value / max) * 100 : 0;
  return (
    <input
      type="range"
      min={0}
      max={max || 100}
      step={0.1}
      value={value}
      aria-label={ariaLabel}
      onChange={(e) => onChange(Number(e.target.value))}
      className={`range-brand group ${className}`}
      style={{
        background: `linear-gradient(to right, #1DB954 ${percent}%, rgba(255,255,255,0.2) ${percent}%)`,
      }}
    />
  );
};

const Player = () => {
  useAudioEngine();

  const {
    currentSong, isPlaying, isLoading, progress, duration, volume, muted, speed,
    repeat, shuffle, showQueue, showLyrics, isFullScreen,
    togglePlay, next, prev, seek, setVolume, toggleMute, setSpeed,
    toggleShuffle, cycleRepeat, toggleQueue, toggleLyrics, toggleFullScreen,
  } = usePlayerStore();

  const { user } = useAuthStore();
  const [liked, setLiked] = useState(false);
  const [showSpeed, setShowSpeed] = useState(false);

  useEffect(() => setLiked(Boolean(currentSong?.isFavorite)), [currentSong]);

  const handleLike = async () => {
    if (!user) return toast.info('Log in to save songs to your library');
    try {
      const { isFavorite } = await favoriteApi.toggle('Song', currentSong._id);
      setLiked(isFavorite);
      toast.success(isFavorite ? 'Added to your Liked Songs' : 'Removed from your Liked Songs');
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Nothing playing yet -> keep the bar out of the layout entirely.
  if (!currentSong) return null;

  const VolumeIcon = muted || volume === 0 ? FiVolumeX : volume < 0.5 ? FiVolume1 : FiVolume2;

  return (
    <>
      <AnimatePresence>{showQueue && <QueuePanel />}</AnimatePresence>
      <AnimatePresence>{showLyrics && <LyricsPanel />}</AnimatePresence>
      <AnimatePresence>{isFullScreen && <FullScreenPlayer />}</AnimatePresence>

      <motion.footer
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', damping: 20 }}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-black/80 backdrop-blur-2xl"
        style={{ height: 'var(--player-h)' }}
      >
        {/* Seek bar pinned to the top edge of the bar */}
        <div className="group absolute -top-1 left-0 right-0 px-0">
          <RangeSlider value={progress} max={duration} onChange={seek} ariaLabel="Seek" />
        </div>

        <div className="mx-auto flex h-full max-w-screen-2xl items-center justify-between gap-4 px-3 md:px-6">
          {/* ---------- Track info ---------- */}
          <div className="flex min-w-0 flex-1 items-center gap-3 md:w-1/4 md:flex-none">
            <button onClick={toggleFullScreen} className="shrink-0" aria-label="Open full screen player">
              <img
                src={currentSong.cover || coverFallback(currentSong.title)}
                alt=""
                className="h-12 w-12 rounded-md object-cover shadow-lg transition-transform hover:scale-105 md:h-14 md:w-14"
              />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{currentSong.title}</p>
              <Link
                to={`/artist/${currentSong.artist?._id || currentSong.artist}`}
                className="truncate text-xs text-muted hover:text-white hover:underline"
              >
                {currentSong.artist?.name || 'Unknown artist'}
              </Link>
            </div>
            <button
              onClick={handleLike}
              aria-label={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
              className={`hidden shrink-0 p-2 transition-colors sm:block ${
                liked ? 'text-brand' : 'text-muted hover:text-white'
              }`}
            >
              <FiHeart size={17} fill={liked ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* ---------- Transport ---------- */}
          <div className="flex flex-col items-center gap-1 md:flex-1">
            <div className="flex items-center gap-2 md:gap-4">
              <button
                onClick={toggleShuffle}
                aria-label="Shuffle"
                aria-pressed={shuffle}
                className={`hidden p-2 transition-colors sm:block ${
                  shuffle ? 'text-brand' : 'text-muted hover:text-white'
                }`}
              >
                <FiShuffle size={16} />
              </button>

              <button onClick={prev} aria-label="Previous" className="p-2 text-muted hover:text-white">
                <FiSkipBack size={18} fill="currentColor" />
              </button>

              <button
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="grid h-9 w-9 place-items-center rounded-full bg-white text-black
                           transition-transform hover:scale-105 active:scale-95 md:h-10 md:w-10"
              >
                {isLoading ? (
                  <Spinner size={16} />
                ) : isPlaying ? (
                  <FiPause size={18} fill="currentColor" />
                ) : (
                  <FiPlay size={18} fill="currentColor" className="ml-0.5" />
                )}
              </button>

              <button onClick={() => next(false)} aria-label="Next" className="p-2 text-muted hover:text-white">
                <FiSkipForward size={18} fill="currentColor" />
              </button>

              <button
                onClick={cycleRepeat}
                aria-label={`Repeat: ${repeat}`}
                className={`relative hidden p-2 transition-colors sm:block ${
                  repeat !== 'off' ? 'text-brand' : 'text-muted hover:text-white'
                }`}
              >
                <FiRepeat size={16} />
                {repeat === 'one' && (
                  <span className="absolute right-1 top-0.5 text-[9px] font-bold">1</span>
                )}
              </button>
            </div>

            {/* Time readout (desktop) */}
            <div className="hidden w-full max-w-md items-center gap-2 text-[11px] tabular-nums text-muted md:flex">
              <span className="w-9 text-right">{formatTime(progress)}</span>
              <div className="flex-1">
                <RangeSlider value={progress} max={duration} onChange={seek} ariaLabel="Seek" />
              </div>
              <span className="w-9">{formatTime(duration)}</span>
            </div>
          </div>

          {/* ---------- Right-hand controls ---------- */}
          <div className="hidden items-center justify-end gap-1 md:flex md:w-1/4">
            <button
              onClick={toggleLyrics}
              aria-label="Lyrics"
              className={`p-2 ${showLyrics ? 'text-brand' : 'text-muted hover:text-white'}`}
            >
              <FiMic size={16} />
            </button>

            <button
              onClick={toggleQueue}
              aria-label="Queue"
              className={`p-2 ${showQueue ? 'text-brand' : 'text-muted hover:text-white'}`}
            >
              <FiList size={16} />
            </button>

            {/* Speed */}
            <div className="relative">
              <button
                onClick={() => setShowSpeed((v) => !v)}
                aria-label="Playback speed"
                className="w-9 rounded px-1 py-2 text-xs font-semibold text-muted hover:text-white"
              >
                {speed}×
              </button>
              <AnimatePresence>
                {showSpeed && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute bottom-full right-0 mb-2 overflow-hidden rounded-lg border border-white/10 bg-elevated shadow-xl"
                  >
                    {SPEEDS.map((s) => (
                      <button
                        key={s}
                        onClick={() => {
                          setSpeed(s);
                          setShowSpeed(false);
                        }}
                        className={`block w-full px-4 py-2 text-left text-xs hover:bg-white/10 ${
                          s === speed ? 'text-brand' : 'text-white'
                        }`}
                      >
                        {s}×
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Volume */}
            <div className="group flex items-center gap-2">
              <button onClick={toggleMute} aria-label="Mute" className="p-2 text-muted hover:text-white">
                <VolumeIcon size={16} />
              </button>
              <div className="w-20">
                <RangeSlider
                  value={muted ? 0 : volume * 100}
                  max={100}
                  onChange={(v) => setVolume(v / 100)}
                  ariaLabel="Volume"
                />
              </div>
            </div>

            <button onClick={toggleFullScreen} aria-label="Full screen" className="p-2 text-muted hover:text-white">
              <FiMaximize2 size={16} />
            </button>
          </div>
        </div>
      </motion.footer>
    </>
  );
};

export default Player;
