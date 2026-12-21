// Efectos de sonido de las clases, sintetizados con Web Audio (sin archivos de audio).
// Son cortos y suaves; suenan solo si el sonido de la clase está activado.

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Nota con envolvente rápida: sube en 10 ms y se apaga en `dur` segundos. */
function tone(freq: number, at: number, dur: number, vol = 0.12, type: OscillatorType = 'sine', slideTo?: number) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** Ruido filtrado que barre de grave a agudo: el «zas» de un cambio de plano. */
function whoosh(at = 0, dur = 0.55, vol = 0.07) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(300, t);
  f.frequency.exponentialRampToValueAtTime(2400, t + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  /** Golpe grave de cine al empezar la clase. */
  intro() {
    tone(55, 0, 1.8, 0.22, 'sine', 40);
    whoosh(0, 0.9, 0.06);
    [262, 330, 392, 523].forEach((f, i) => tone(f, 0.9 + i * 0.12, 1.2, 0.05, 'triangle'));
  },
  scene: () => whoosh(),
  pop: () => tone(660, 0, 0.12, 0.08, 'sine', 990),
  right() {
    tone(784, 0, 0.18, 0.1, 'triangle');
    tone(1175, 0.1, 0.35, 0.1, 'triangle');
  },
  wrong: () => tone(196, 0, 0.35, 0.1, 'sawtooth', 147),
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.5, 0.08, 'triangle'));
    tone(1047, 0.6, 0.9, 0.06, 'sine');
  },
};
