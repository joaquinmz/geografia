let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playCorrectSound(enabled: boolean) {
  if (!enabled) return;
  playTone(587.33, 0.12, 'triangle', 0.09, 0);
  playTone(880, 0.18, 'triangle', 0.08, 0.07);
}

export function playWrongSound(enabled: boolean) {
  if (!enabled) return;
  playTone(220, 0.14, 'sawtooth', 0.05, 0);
  playTone(174.61, 0.18, 'sawtooth', 0.05, 0.08);
}

export function playVictorySound(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0.14, 'triangle', 0.09, 0);
  playTone(659.25, 0.14, 'triangle', 0.09, 0.1);
  playTone(783.99, 0.14, 'triangle', 0.09, 0.2);
  playTone(1046.5, 0.35, 'triangle', 0.1, 0.3);
}
