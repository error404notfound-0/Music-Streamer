import { useEffect, useRef } from 'react';
import { usePlayerStore } from '../../store/playerStore';

/**
 * Real-time audio spectrum via the Web Audio API.
 *
 * The AnalyserNode is created once and cached on the module: an <audio> element
 * can only ever be connected to one MediaElementSourceNode, so re-creating it
 * on re-render would throw and permanently mute playback.
 *
 * Requires CORS-enabled audio (the element sets crossOrigin="anonymous").
 * If the source blocks CORS the analyser yields silence — we draw a flat line
 * rather than breaking playback.
 */

let audioCtx = null;
let analyser = null;
let sourceNode = null;

const initAnalyser = (el) => {
  if (analyser) return analyser;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;

    audioCtx = new Ctx();
    sourceNode = audioCtx.createMediaElementSource(el);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128; // 64 frequency bins — plenty for a bar display
    analyser.smoothingTimeConstant = 0.8;

    sourceNode.connect(analyser);
    analyser.connect(audioCtx.destination); // keep audio audible
    return analyser;
  } catch {
    return null; // autoplay policy or an already-connected element
  }
};

export const Visualizer = ({ height = 56, bars = 48, className = '' }) => {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const { isPlaying, getAudioElement } = usePlayerStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    const el = getAudioElement();
    if (!canvas || !el) return undefined;

    const ctx = canvas.getContext('2d');
    const node = initAnalyser(el);

    // Browsers start the context suspended until a user gesture.
    if (audioCtx?.state === 'suspended' && isPlaying) audioCtx.resume().catch(() => {});

    const data = node ? new Uint8Array(node.frequencyBinCount) : null;

    const draw = () => {
      rafRef.current = requestAnimationFrame(draw);

      const { width, height: h } = canvas;
      ctx.clearRect(0, 0, width, h);

      if (node && isPlaying) node.getByteFrequencyData(data);

      const barWidth = width / bars;
      for (let i = 0; i < bars; i++) {
        // Fall back to a gentle idle wave when there's no analyser data.
        const value = data && isPlaying ? data[Math.floor((i / bars) * data.length)] / 255 : 0.04;
        const barHeight = Math.max(2, value * h);

        const gradient = ctx.createLinearGradient(0, h, 0, h - barHeight);
        gradient.addColorStop(0, '#1DB954');
        gradient.addColorStop(1, '#1ED760');
        ctx.fillStyle = gradient;

        ctx.beginPath();
        ctx.roundRect(i * barWidth + 1, h - barHeight, barWidth - 2, barHeight, 2);
        ctx.fill();
      }
    };

    draw();
    return () => cancelAnimationFrame(rafRef.current);
  }, [isPlaying, bars, getAudioElement]);

  return (
    <canvas
      ref={canvasRef}
      width={600}
      height={height}
      aria-hidden="true"
      className={`w-full ${className}`}
      style={{ height }}
    />
  );
};

export default Visualizer;
