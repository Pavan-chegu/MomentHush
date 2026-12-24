/**
 * Pure Web Audio API chime synthesizer for optional eyes-closed breathing cues.
 * Zero external files, zero network requests, muted by default.
 */

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedCtx) {
    try {
      sharedCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {
      // Ignore autoplay restrictions until user gesture
    });
  }
  return sharedCtx;
}

/**
 * Plays a very gentle, soft sine tone to mark inhale or exhale transitions.
 */
export function playBreathingCue(phase: 'inhale' | 'exhale'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Soft calming interval (A4 warm inhale -> E4 gentle exhale)
    osc.type = 'sine';
    osc.frequency.setValueAtTime(phase === 'inhale' ? 396 : 297, now);

    // Gentle fade-in and fade-out envelope so there is never a harsh click
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.7);
  } catch {
    // Gracefully ignore audio errors on headless/muted systems
  }
}
