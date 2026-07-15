import { useState, useEffect, useRef, useCallback } from 'react';
import { usePlayerStore } from '../store/playerStore';

/** Debounce a fast-changing value (search input -> API call). */
export const useDebounce = (value, delay = 350) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
};

/** Track a CSS media query. */
export const useMediaQuery = (query) => {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches
  );
  useEffect(() => {
    const mql = window.matchMedia(query);
    const handler = (e) => setMatches(e.matches);
    mql.addEventListener('change', handler);
    setMatches(mql.matches);
    return () => mql.removeEventListener('change', handler);
  }, [query]);
  return matches;
};

/** Call `handler` on clicks outside the returned ref. */
export const useClickOutside = (handler) => {
  const ref = useRef(null);
  useEffect(() => {
    const listener = (e) => {
      if (ref.current && !ref.current.contains(e.target)) handler();
    };
    document.addEventListener('mousedown', listener);
    return () => document.removeEventListener('mousedown', listener);
  }, [handler]);
  return ref;
};

/** IntersectionObserver sentinel for infinite scroll. */
export const useInfiniteScroll = (onLoadMore, { enabled = true } = {}) => {
  const ref = useRef(null);
  useEffect(() => {
    if (!enabled || !ref.current) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && onLoadMore(),
      { rootMargin: '300px' } // fetch before the user hits the bottom
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [onLoadMore, enabled]);
  return ref;
};

/**
 * Global media keyboard shortcuts.
 * Space play/pause, arrows seek/volume, S shuffle, R repeat, M mute, F fullscreen.
 * Ignored while typing in an input.
 */
export const useKeyboardShortcuts = () => {
  const { togglePlay, next, prev, seek, setVolume, toggleMute, toggleShuffle, cycleRepeat,
          toggleFullScreen, progress, duration, volume } = usePlayerStore();

  useEffect(() => {
    const isTyping = (el) =>
      el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);

    const onKey = (e) => {
      if (isTyping(document.activeElement)) return;

      switch (e.code) {
        case 'Space':
          e.preventDefault(); // stop the page scrolling
          togglePlay();
          break;
        case 'ArrowRight':
          if (e.shiftKey) next();
          else seek(Math.min(duration, progress + 10));
          break;
        case 'ArrowLeft':
          if (e.shiftKey) prev();
          else seek(Math.max(0, progress - 10));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setVolume(volume + 0.1);
          break;
        case 'ArrowDown':
          e.preventDefault();
          setVolume(volume - 0.1);
          break;
        case 'KeyM': toggleMute(); break;
        case 'KeyS': toggleShuffle(); break;
        case 'KeyR': cycleRepeat(); break;
        case 'KeyF': toggleFullScreen(); break;
        default: break;
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePlay, next, prev, seek, setVolume, toggleMute, toggleShuffle, cycleRepeat,
      toggleFullScreen, progress, duration, volume]);
};

/** Persisted state backed by localStorage. */
export const useLocalStorage = (key, initial) => {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });

  const set = useCallback(
    (v) => {
      setValue((prev) => {
        const next = v instanceof Function ? v(prev) : v;
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {
          /* quota exceeded / private mode — keep the in-memory value */
        }
        return next;
      });
    },
    [key]
  );

  return [value, set];
};
