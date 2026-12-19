import { useCallback, useRef } from 'react';
import { useSettingsStore } from '../store/useSettingsStore';

/**
 * Lightweight Web Audio synthesizer for instant, zero-asset sound effects.
 * Automatically respects the global mute toggle in useSettingsStore.
 */
export function useSoundFx() {
  const muted = useSettingsStore((s) => s.muted);
  const ctxRef = useRef<AudioContext | null>(null);

  const getContext = useCallback(() => {
    if (muted) return null;
    if (!ctxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') {
      void ctxRef.current.resume();
    }
    return ctxRef.current;
  }, [muted]);

  const playTone = useCallback(
    (freq: number, endFreq: number, durationSec: number, type: OscillatorType = 'triangle', volume = 0.14) => {
      const ctx = getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);

      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    },
    [getContext]
  );

  // Tactile UI click / pop
  const playPop = useCallback(() => playTone(320, 620, 0.07, 'sine', 0.12), [playTone]);

  // Correct guess cheerful chime
  const playDing = useCallback(() => {
    playTone(587.33, 587.33, 0.12, 'triangle', 0.15);
    setTimeout(() => playTone(880, 1046.5, 0.22, 'triangle', 0.15), 80);
  }, [playTone]);

  // Timer tick
  const playTick = useCallback(() => playTone(900, 720, 0.04, 'square', 0.06), [playTone]);

  // Roast / burn whoosh
  const playWhoosh = useCallback(() => playTone(460, 140, 0.22, 'sawtooth', 0.09), [playTone]);

  // Round-end buzzer
  const playBuzzer = useCallback(() => playTone(165, 110, 0.35, 'sawtooth', 0.12), [playTone]);

  return { playPop, playDing, playTick, playWhoosh, playBuzzer };
}
