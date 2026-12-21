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

// ---------- Música de fondo: acordes suaves que cambian con cada escena ----------
const N = (semi: number) => 110 * 2 ** (semi / 12); // semitonos desde La2
const PROGRESSIONS: Record<string, number[][]> = {
  slate: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], // Lam, Fa, Do, Sol
  parchment: [[5, 8, 12], [1, 5, 8], [-4, 0, 3], [3, 7, 10]], // Rem, Sib, Fa, Do
  night: [[3, 6, 10], [-1, 3, 6], [-6, -2, 1], [1, 5, 8]], // Dom, Lab, Mib, Sib
};
let music: { bus: GainNode; voices: { o: OscillatorNode[]; g: GainNode } | null; key: string } | null = null;

function chord(semis: number[]) {
  const a = audio()!;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, a.currentTime);
  g.gain.exponentialRampToValueAtTime(1, a.currentTime + 2.5);
  g.connect(music!.bus);
  const o = semis.flatMap((s) =>
    [0, 7].map((det) => {
      const osc = a.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = N(s);
      osc.detune.value = det - 3.5;
      osc.connect(g);
      osc.start();
      return osc;
    }),
  );
  return { o, g };
}

export const sfx = {
  /** Pone (o cambia) el acorde de fondo para la escena `i`. */
  music(i: number, style: string) {
    const a = audio();
    if (!a) return;
    if (!music) {
      const bus = a.createGain();
      bus.gain.value = 0.022;
      const lp = a.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 900;
      bus.connect(lp).connect(a.destination);
      music = { bus, voices: null, key: '' };
    }
    const prog = PROGRESSIONS[style] ?? PROGRESSIONS.slate;
    const key = `${style}:${i % prog.length}`;
    if (music.key === key) return;
    music.key = key;
    const old = music.voices;
    if (old) {
      old.g.gain.cancelScheduledValues(a.currentTime);
      old.g.gain.setValueAtTime(old.g.gain.value, a.currentTime);
      old.g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 2.5);
      old.o.forEach((o) => o.stop(a.currentTime + 2.6));
    }
    music.voices = chord(prog[i % prog.length]);
  },
  musicStop() {
    if (!music || !ctx) return;
    const t = ctx.currentTime;
    music.bus.gain.setTargetAtTime(0, t, 0.4);
    const m = music;
    music = null;
    m.voices?.o.forEach((o) => o.stop(t + 2));
    setTimeout(() => m.bus.disconnect(), 2200);
  },
  /** Golpe grave de cine al empezar la clase. */
  intro() {
    tone(55, 0, 1.8, 0.22, 'sine', 40);
    whoosh(0, 0.9, 0.06);
    [262, 330, 392, 523].forEach((f, i) => tone(f, 0.9 + i * 0.12, 1.2, 0.05, 'triangle'));
  },
  scene: () => whoosh(),
  pop: () => tone(660, 0, 0.12, 0.08, 'sine', 990),
  /** Saludo amistoso al tocar a la mascota. */
  chirp() {
    tone(523, 0, 0.09, 0.07, 'sine', 784);
    tone(784, 0.08, 0.12, 0.07, 'triangle', 1047);
  },
  right() {
    tone(784, 0, 0.18, 0.1, 'triangle');
    tone(1175, 0.1, 0.35, 0.1, 'triangle');
  },
  /** Acorde ascendente alegre al encadenar racha de aciertos. */
  streak() {
    [587, 740, 880, 1175].forEach((f, i) => tone(f, i * 0.06, 0.26, 0.09, 'triangle'));
  },
  wrong: () => tone(196, 0, 0.35, 0.08, 'triangle', 155),
  /** Campanita al aparecer cada estrella final. */
  star(idx: number) {
    const notes = [659, 784, 1047];
    tone(notes[idx % notes.length], 0, 0.28, 0.08, 'triangle');
  },
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.5, 0.08, 'triangle'));
    tone(1047, 0.6, 0.9, 0.06, 'sine');
  },
};
