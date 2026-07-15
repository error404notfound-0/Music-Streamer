import { create } from 'zustand';
import { songApi, historyApi } from '../services/endpoints';
import { toast } from './toastStore';

/**
 * Playback engine.
 *
 * The HTMLAudioElement is a module-level singleton rather than React state, so
 * audio keeps playing across route changes and re-renders never restart a track.
 * React subscribes to this store for UI; the element itself is the source of truth
 * for time/duration.
 */

let audio = null;

/** Lazily create the element (guards against SSR / test environments). */
const getAudio = () => {
  if (typeof window === 'undefined') return null;
  if (!audio) {
    audio = new Audio();
    audio.preload = 'metadata';
    audio.crossOrigin = 'anonymous'; // required for the Web Audio visualizer
  }
  return audio;
};

const shuffleArray = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const usePlayerStore = create((set, get) => ({
  /* ------------------------------ state ------------------------------ */
  currentSong: null,
  queue: [],
  unshuffledQueue: [], // restored when shuffle is turned off
  currentIndex: -1,

  isPlaying: false,
  isLoading: false,
  progress: 0,
  duration: 0,
  volume: Number(localStorage.getItem('ms-volume') ?? 0.8),
  muted: false,
  speed: 1,
  repeat: 'off', // 'off' | 'all' | 'one'
  shuffle: false,

  // UI panels
  isFullScreen: false,
  showQueue: false,
  showLyrics: false,

  getAudioElement: getAudio,

  /* ----------------------------- actions ----------------------------- */

  /**
   * Play a song, optionally replacing the queue with its context (album,
   * playlist, search results...). Hits the API first so the play is recorded
   * and the premium gate is enforced server-side.
   */
  playSong: async (song, queue = null) => {
    const el = getAudio();
    if (!el || !song) return;

    set({ isLoading: true, currentSong: song });

    try {
      const { audioUrl } = await songApi.play(song._id);

      const nextQueue = queue ?? get().queue;
      const list = nextQueue.length ? nextQueue : [song];
      const index = list.findIndex((s) => s._id === song._id);

      set({
        queue: list,
        unshuffledQueue: list,
        currentIndex: index === -1 ? 0 : index,
        shuffle: false,
      });

      el.src = audioUrl;
      el.playbackRate = get().speed;
      el.volume = get().muted ? 0 : get().volume;
      await el.play();

      set({ isPlaying: true, isLoading: false });
    } catch (err) {
      set({ isLoading: false, isPlaying: false, currentSong: null });
      // 403 => premium-only track; anything else is a real failure.
      toast.error(err.status === 403 ? 'This track is Premium only 🔒' : err.message);
    }
  },

  togglePlay: async () => {
    const el = getAudio();
    if (!el || !get().currentSong) return;

    if (get().isPlaying) {
      el.pause();
      set({ isPlaying: false });
    } else {
      try {
        await el.play();
        set({ isPlaying: true });
      } catch {
        // Browsers reject play() without a user gesture — ignore.
        set({ isPlaying: false });
      }
    }
  },

  next: (auto = false) => {
    const { queue, currentIndex, repeat } = get();
    if (!queue.length) return;

    // Repeat-one only auto-repeats; pressing "next" should still advance.
    if (repeat === 'one' && auto) {
      const el = getAudio();
      el.currentTime = 0;
      el.play();
      return;
    }

    const isLast = currentIndex >= queue.length - 1;
    if (isLast && repeat === 'off' && auto) {
      set({ isPlaying: false });
      return;
    }

    const nextIndex = isLast ? 0 : currentIndex + 1;
    get().playAt(nextIndex);
  },

  prev: () => {
    const el = getAudio();
    // Standard behaviour: restart the track if we're past 3s.
    if (el && el.currentTime > 3) {
      el.currentTime = 0;
      return;
    }
    const { queue, currentIndex } = get();
    if (!queue.length) return;
    const prevIndex = currentIndex <= 0 ? queue.length - 1 : currentIndex - 1;
    get().playAt(prevIndex);
  },

  /** Play the queue entry at `index` without rebuilding the queue. */
  playAt: async (index) => {
    const { queue } = get();
    const song = queue[index];
    if (!song) return;

    const el = getAudio();
    set({ isLoading: true, currentSong: song, currentIndex: index });

    try {
      const { audioUrl } = await songApi.play(song._id);
      el.src = audioUrl;
      el.playbackRate = get().speed;
      await el.play();
      set({ isPlaying: true, isLoading: false });
    } catch (err) {
      set({ isLoading: false, isPlaying: false });
      toast.error(err.status === 403 ? 'This track is Premium only 🔒' : err.message);
      // Skip past a track we can't play rather than stalling the queue.
      if (err.status === 403 && index < queue.length - 1) get().playAt(index + 1);
    }
  },

  seek: (seconds) => {
    const el = getAudio();
    if (!el) return;
    el.currentTime = seconds;
    set({ progress: seconds });
  },

  setVolume: (v) => {
    const el = getAudio();
    const volume = Math.min(1, Math.max(0, v));
    if (el) el.volume = volume;
    localStorage.setItem('ms-volume', String(volume));
    set({ volume, muted: volume === 0 });
  },

  toggleMute: () => {
    const el = getAudio();
    const muted = !get().muted;
    if (el) el.volume = muted ? 0 : get().volume;
    set({ muted });
  },

  setSpeed: (speed) => {
    const el = getAudio();
    if (el) el.playbackRate = speed;
    set({ speed });
  },

  toggleShuffle: () => {
    const { shuffle, queue, unshuffledQueue, currentSong } = get();

    if (shuffle) {
      // Restore original order, keeping the current track selected.
      const index = unshuffledQueue.findIndex((s) => s._id === currentSong?._id);
      set({ shuffle: false, queue: unshuffledQueue, currentIndex: index === -1 ? 0 : index });
    } else {
      // Keep the current track first, shuffle the rest.
      const rest = queue.filter((s) => s._id !== currentSong?._id);
      const shuffled = currentSong ? [currentSong, ...shuffleArray(rest)] : shuffleArray(rest);
      set({ shuffle: true, unshuffledQueue: queue, queue: shuffled, currentIndex: 0 });
    }
  },

  cycleRepeat: () =>
    set((s) => ({ repeat: { off: 'all', all: 'one', one: 'off' }[s.repeat] })),

  addToQueue: (song) => {
    set((s) => ({ queue: [...s.queue, song], unshuffledQueue: [...s.unshuffledQueue, song] }));
    toast.success(`Added "${song.title}" to the queue`);
  },

  removeFromQueue: (index) =>
    set((s) => {
      const queue = s.queue.filter((_, i) => i !== index);
      // Keep currentIndex pointing at the same song after the splice.
      const currentIndex = index < s.currentIndex ? s.currentIndex - 1 : s.currentIndex;
      return { queue, currentIndex };
    }),

  clearQueue: () => set({ queue: [], unshuffledQueue: [], currentIndex: -1 }),

  /* --------------------------- UI toggles --------------------------- */
  toggleFullScreen: () => set((s) => ({ isFullScreen: !s.isFullScreen })),
  toggleQueue: () => set((s) => ({ showQueue: !s.showQueue, showLyrics: false })),
  toggleLyrics: () => set((s) => ({ showLyrics: !s.showLyrics, showQueue: false })),

  /* ------------------- internal, called by the engine ------------------ */
  _setProgress: (progress) => set({ progress }),
  _setDuration: (duration) => set({ duration }),

  /** Persist listening position so "Continue Listening" can resume. */
  _syncHistory: async (completed = false) => {
    const { currentSong, progress } = get();
    if (!currentSong) return;
    try {
      await historyApi.record({ songId: currentSong._id, progress: Math.floor(progress), completed });
    } catch {
      /* history is best-effort — never interrupt playback */
    }
  },
}));
