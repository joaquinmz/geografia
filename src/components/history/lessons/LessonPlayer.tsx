import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { setLang, tr, useLang, type Lang, type Text } from '../../../lib/i18n';
import { agoLabel, fmtNum, sentences, yearLabel } from './format';
import { arrowHeadImage, cumulative, easeInOut, partial, smoothPath } from './arrows';
import type { Lesson, LessonScene, LngLat } from './types';
import { lessonPlace } from './curriculum';
import { lessonCover } from './data';
import { Mascot, MASCOTS, type MascotSpecies, type MascotState } from './Mascot';
import { pickAnswerReaction, profileOf } from './mascotVoice';
import type { HistoryProgress } from './progress';
import { addBorders, BORDERS_CREDITS, labelBorders, stageFor, type Stage } from './borders';
import { adaptQuality } from './quality';
import { addRelief, RELIEF_CREDITS } from './relief';
import { matchPlace } from './places';
import { PlaceCard, type MoreCard } from './PlaceCard';
import { sfx } from './sfx';

const POINT_LAYERS = [1, 2, 3, 4].map((r) => `history-points-r${r}`);
const ARROW_MS = 2600;

const BATTLE_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" y1="14" x2="9" y2="18"/><line x1="7" y1="17" x2="4" y2="20"/></svg>`;
const STAR_SVG = `<svg width="12" height="12" viewBox="0 0 24 24" fill="white"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;

const UI: Record<string, Text> = {
  close: { es: 'Cerrar', en: 'Close' },
  voice: { es: 'Voz y sonido', en: 'Voice and sound' },
  prev: { es: 'Anterior', en: 'Previous' },
  next: { es: 'Siguiente', en: 'Next' },
  pause: { es: 'Pausa', en: 'Pause' },
  play: { es: 'Seguir', en: 'Play' },
  done: { es: 'Clase completada', en: 'Lesson complete' },
  keys: { es: 'Lo esencial', en: 'Key takeaways' },
  sources: { es: 'Fuentes (Wikipedia)', en: 'Sources (Wikipedia)' },
  replay: { es: 'Repetir', en: 'Replay' },
  nextLesson: { es: 'Siguiente clase', en: 'Next lesson' },
  menu: { es: 'Temario', en: 'Course' },
  photo: { es: 'Foto', en: 'Photo' },
  think: { es: 'Pregunta rápida', en: 'Quick check' },
  continue: { es: 'Continuar', en: 'Continue' },
  lesson: { es: 'clase', en: 'lesson' },
  score: { es: 'Preguntas acertadas', en: 'Questions answered right' },
  perfect: { es: 'Pleno perfecto. Has clavado cada pregunta.', en: 'Perfect score. You nailed every question.' },
  good: { es: 'Muy buen trabajo. Ya dominas esta época.', en: 'Great job. You have a solid grasp of this era.' },
  retry: { es: 'Buen comienzo. Repítela para conseguir las 3 estrellas.', en: 'Good start. Replay to earn all 3 stars.' },
  commons: { es: 'Ver en Wikimedia Commons', en: 'View on Wikimedia Commons' },
  borrowed: { es: 'Imagen de otro momento de la clase', en: 'Image from another part of the lesson' },
  skipIntro: { es: 'Toca para empezar', en: 'Tap to begin' },
};

const STYLES = {
  slate: { ocean: '#0b3a66', land: '#3a4f63', border: '#0a1626', grid: 'rgba(186, 230, 253, 0.10)', water: '#3d78a8', shadow: '#0b1626', light: '#9fb4c4', relief: 0.55 },
  parchment: { ocean: '#8fb3bd', land: '#e7d3a4', border: '#8a6a3c', grid: 'rgba(120, 85, 40, 0.18)', water: '#6f9fae', shadow: '#7a5426', light: '#fff6dc', relief: 0.55 },
  night: { ocean: '#020617', land: '#253247', border: '#475569', grid: 'rgba(148, 163, 184, 0.08)', water: '#2b5583', shadow: '#01040c', light: '#6b7f99', relief: 0.6 },
} as const;

function pickVoice(lang: Lang) {
  const voices = window.speechSynthesis.getVoices();
  const want = lang === 'es' ? ['es-ES', 'es'] : ['en-GB', 'en-US', 'en'];
  for (const w of want) {
    const v = voices.find((x) => x.lang.replace('_', '-').startsWith(w));
    if (v) return v;
  }
  return undefined;
}

const sceneMs = (s: LessonScene, lang: Lang, speed: number) =>
  Math.max(6200, (tr(s.text, lang).split(/\s+/).length * 410 + 1400) / speed);

function useTween(target: number | undefined, log: boolean, ms = 1600) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (target == null) return;
    const start = from.current ?? target;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = easeInOut(Math.min(1, (t - t0) / ms));
      const val =
        log && start > 0 && target > 0
          ? Math.exp(Math.log(start) + (Math.log(target) - Math.log(start)) * k)
          : start + (target - start) * k;
      from.current = val;
      setV(val);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, log, ms]);
  return v;
}

interface Visual {
  kind: 'image' | 'video';
  url: string;
  poster?: string;
  author: string;
  license: string;
  caption?: { es?: string; en?: string };
  from?: string;
  /** Imagen de otra escena de la clase: ilustrativa, no del momento que se cuenta. */
  borrowed?: boolean;
}

function visualsOf(s: LessonScene): Visual[] {
  const out: Visual[] = [];
  const media = s.media ?? [];
  const vids = media.filter((m) => m.type === 'video' && m.src);
  const imgs = media.filter((m) => m.type === 'image' && m.thumb);
  const asV = (m: (typeof media)[number]): Visual =>
    m.type === 'video'
      ? { kind: 'video', url: m.src!, poster: m.thumb ?? undefined, author: m.author, license: m.license, caption: m.caption, from: m.from }
      : { kind: 'image', url: m.thumb!, author: m.author, license: m.license, caption: m.caption, from: m.from };
  // Documental: hasta dos vídeos seguidos a pantalla completa al empezar la escena.
  vids.slice(0, 2).forEach((m) => out.push(asV(m)));
  if (s.photo) out.push({ kind: 'image', url: s.photo.thumb, author: s.photo.author, license: s.photo.license });
  imgs.forEach((m) => out.push(asV(m)));
  vids.slice(2).forEach((m) => out.push(asV(m)));
  return out;
}

interface Slot {
  v: Visual;
  start: number;
  end: number;
}
const KB = ['doc-kb-a', 'doc-kb-b', 'doc-kb-c', 'doc-kb-d'];
const VIDEO_MS = 9000;
const IMG_MS = 3400;
const INSET_MS = 4600;
const closeUp = (s: LessonScene) =>
  s.camera.zoom >= 8 && !s.arrows?.length && !s.zones?.length && !s.highlight?.length;

/** Escenas sin metraje propio (la mayoría de la Enciclopedia) toman prestada una imagen de otra escena de la misma clase, para que nunca se quede un mapa vacío. */
function spareFor(lesson: Lesson, idx: number, usable: (v: Visual) => boolean): Visual[] {
  if (visualsOf(lesson.scenes[idx]).some(usable)) return [];
  const pool: Visual[] = [];
  lesson.scenes
    .map((sc, i) => ({ sc, d: Math.abs(i - idx) }))
    .sort((a, b) => a.d - b.d)
    .forEach(({ sc }) => visualsOf(sc).filter((v) => v.kind === 'image' && usable(v)).forEach((v) => pool.push(v)));
  return pool.length ? [{ ...pool[idx % Math.min(pool.length, 4)], borrowed: true }] : [];
}

/** Qué se ve y cuándo en una escena. Lo que no se ha podido cargar (`bad`) se salta, para no dejar la pantalla en negro. */
function planOf(lesson: Lesson, idx: number, speed: number, bad: Record<string, boolean>) {
  const s = lesson.scenes[idx];
  const usable = (v: Visual) => !bad[v.url];
  const own = visualsOf(s).filter(usable);
  const spare = spareFor(lesson, idx, usable);
  const vs = own.length ? own : spare;
  const total = sceneMs(s, 'es', speed);
  // Una imagen prestada nunca ocupa toda la escena: el mapa sí es del momento que se cuenta.
  const whole = closeUp(s) && own.length > 0;
  // Si la escena tiene metraje, el vídeo manda: más tiempo a pantalla completa antes del mapa.
  const hasVideo = vs[0]?.kind === 'video';
  const budget = whole
    ? Infinity
    : Math.max(IMG_MS / speed, Math.min((hasVideo ? 16000 : 10500) / speed, total * (hasVideo ? 0.7 : 0.52)));
  const full: Slot[] = [];
  const insets: Slot[] = [];
  let t = 0;
  const rest: Visual[] = [];
  for (const v of vs) {
    const d = (v.kind === 'video' ? VIDEO_MS : IMG_MS) / speed;
    if (!full.length) {
      const dd = Math.min(d, budget);
      full.push({ v, start: 0, end: dd });
      t = dd;
    } else if (t + d <= budget) {
      full.push({ v, start: t, end: t + d });
      t += d;
    } else rest.push(v);
  }
  if (whole && full.length) full[full.length - 1].end = 1e9;
  const fullEnd = whole ? 1e9 : t;
  // La cifra grande ocupa ese hueco durante casi cinco segundos: el recuadro espera a que se vaya.
  let u = fullEnd + (s.stat ? 5000 : 2000);
  for (const v of rest) {
    if (u + INSET_MS > total + 4000) break;
    insets.push({ v, start: u, end: u + INSET_MS });
    u += INSET_MS + 600;
  }
  return { full, insets, fullEnd, whole };
}

/** Palabra a palabra con retraso escalonado (acción principal + secundaria desfasada). */
const Words: React.FC<{ text: string; step?: number; base?: number; className: string }> = ({ text, step = 55, base = 0, className }) => (
  <>
    {text.split(' ').map((w, i, a) => (
      <React.Fragment key={i}>
        <span className={className} style={{ animationDelay: `${base + i * step}ms` }}>
          {w}
        </span>
        {i < a.length - 1 ? ' ' : null}
      </React.Fragment>
    ))}
  </>
);

const DocStat: React.FC<{ value: number; lang: Lang }> = ({ value, lang }) => {
  const [v, setV] = useState(0);
  useEffect(() => {
    const t0 = performance.now() + 250;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.max(0, Math.min(1, (t - t0) / 1600));
      setV(value * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  const dec = Number.isInteger(value) ? 0 : String(value).split('.')[1]?.length ?? 1;
  const shown = dec === 0 ? fmtNum(v, lang) : v.toFixed(dec).replace('.', lang === 'es' ? ',' : '.');
  return <p className="doc-stat-num font-serif text-6xl font-bold tabular-nums leading-none text-amber-300">{shown}</p>;
};

const CONFETTI = ['#fbbf24', '#f87171', '#34d399', '#60a5fa', '#a78bfa', '#f472b6'];
const Confetti: React.FC = () => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    {Array.from({ length: 34 }, (_, i) => (
      <span
        key={i}
        className="lesson-confetti"
        style={{
          left: `${(i * 29) % 100}%`,
          background: CONFETTI[i % CONFETTI.length],
          animationDelay: `${(i % 8) * 0.11}s`,
          ['--dx' as string]: `${((i * 53) % 70) - 35}px`,
        }}
      />
    ))}
  </div>
);

interface Props {
  map: maplibregl.Map;
  lesson: Lesson;
  mascot?: MascotSpecies;
  onChangeMascot?: (next: MascotSpecies) => void;
  onClose: () => void;
  onDone?: (right: number, totalAsked: number) => { progress: HistoryProgress; xpEarned: number; earnedStars: number };
  next?: { id: string; title: Text; open: () => void };
}

const COURSE_MASCOT: Record<string, MascotSpecies> = {
  mundo: 'guacamayo',
  espana: 'guacamayo',
  regiones: 'camaleon',
  ciencia: 'pinguino',
  guerras: 'rinoceronte',
};

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Marcador o nombre de estado bajo el dedo (la capa táctil los tapa), con margen para acertar en el móvil. */
function pickOnMap(x: number, y: number): HTMLButtonElement | null {
  if (document.querySelector('.doc-photo:not(.doc-photo-out)')) return null;
  let best: HTMLButtonElement | null = null;
  let min = 14;
  document.querySelectorAll<HTMLButtonElement>('.lesson-marker-more, .lesson-polity').forEach((el) => {
    const b = el.getBoundingClientRect();
    const d = Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom));
    if (d < min) [best, min] = [el, d];
  });
  return best;
}

function onNearSide(map: maplibregl.Map, [lon, lat]: [number, number]) {
  const c = map.getCenter();
  const r = Math.PI / 180;
  const cos =
    Math.sin(lat * r) * Math.sin(c.lat * r) +
    Math.cos(lat * r) * Math.cos(c.lat * r) * Math.cos((lon - c.lng) * r);
  return cos > Math.cos(85 * r);
}

const SPEEDS = [0.85, 1, 1.25] as const;

export const LessonPlayer: React.FC<Props> = ({
  map,
  lesson,
  mascot: propMascot,
  onChangeMascot,
  onClose,
  onDone,
  next,
}) => {
  const lang = useLang();
  const [idx, setIdx] = useState(0);
  const [ended, setEnded] = useState(false);
  const [playing, setPlaying] = useState(true);
  const pausedRef = useRef(false);
  pausedRef.current = !playing;
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [sound, setSound] = useState(() => localStorage.getItem('historia-voz') !== 'no');
  const [elapsed, setElapsed] = useState(0);
  const speakingRef = useRef(false);
  const [speaking, setSpeaking] = useState(false);
  const scene = lesson.scenes[idx];
  const total = lesson.scenes.length;

  // Preguntas y racha interactiva estilo compañero vivo.
  const [picked, setPicked] = useState<number | null>(null);
  const [askDismissed, setAskDismissed] = useState(false);
  const [zoomPhoto, setZoomPhoto] = useState(false);
  /** Ficha abierta al tocar el mapa; `resume`: la clase sonaba y debe seguir al cerrarla. */
  const [more, setMore] = useState<{ card: MoreCard; resume: boolean } | null>(null);
  const [answers, setAnswers] = useState<Record<number, boolean>>({});
  const [streak, setStreak] = useState(0);
  const [finishSummary, setFinishSummary] = useState<{
    xpEarned: number;
    earnedStars: number;
    streakDays: number;
  } | null>(null);

  const asked = lesson.scenes.filter((x) => x.ask).length;
  const okCount = Object.values(answers).filter(Boolean).length;
  const baseMs = sceneMs(scene, lang, speed);
  const revealMs = scene.ask
    ? Math.max(4800, tr(scene.ask.reveal, lang).split(/\s+/).length * 380 + 1400)
    : 0;
  const ms = baseMs + (picked != null && askDismissed ? revealMs : 0);

  // Al llegar a una pregunta, la escena se detiene hasta que eliges y pulsas Continuar (o auto-avanza tras leer).
  const askOpen = !!scene.ask && !askDismissed && elapsed >= baseMs - 200;
  const holding = !!scene.ask && !askDismissed;

  const place = useMemo(() => lessonPlace(lesson.id), [lesson.id]);
  const courseId = place?.course.id ?? 'mundo';
  const [localSpecies, setLocalSpecies] = useState<MascotSpecies>(
    () => propMascot ?? COURSE_MASCOT[courseId] ?? 'guacamayo',
  );
  const species = propMascot ?? localSpecies;
  const [mascotBubble, setMascotBubble] = useState<string | null>(null);
  const calm = useMemo(reducedMotion, []);

  // Intro cinematográfica
  const [intro, setIntro] = useState(true);
  useEffect(() => {
    if (!intro) return;
    const t = setTimeout(() => setIntro(false), calm ? 1800 : 3800);
    return () => clearTimeout(t);
  }, [intro, calm]);

  const soundRef = useRef(sound);
  soundRef.current = sound;
  const play = useCallback(
    (k: 'intro' | 'scene' | 'pop' | 'right' | 'wrong' | 'fanfare' | 'streak' | 'chirp') =>
      soundRef.current && sfx[k](),
    [],
  );

  useEffect(() => {
    if (intro) play('intro');
  }, [intro, play]);

  const cycleMascot = () => {
    play('chirp');
    const i = MASCOTS.findIndex((m) => m.id === species);
    const n = MASCOTS[(i + 1) % MASCOTS.length].id;
    setLocalSpecies(n);
    onChangeMascot?.(n);
    const prof = profileOf(n);
    setMascotBubble(`${prof.name}: ${tr(prof.greeting, lang)}`);
  };

  useEffect(() => {
    if (!mascotBubble) return;
    const t = setTimeout(() => setMascotBubble(null), 2600);
    return () => clearTimeout(t);
  }, [mascotBubble]);

  const finishLesson = useCallback(
    (finalAnswers: Record<number, boolean>) => {
      setEnded(true);
      const finalRight = Object.values(finalAnswers).filter(Boolean).length;
      const res = onDone?.(finalRight, asked);
      if (res) {
        setFinishSummary({
          xpEarned: res.xpEarned,
          earnedStars: res.earnedStars,
          streakDays: res.progress.streakDays,
        });
        if (soundRef.current) {
          for (let i = 0; i < res.earnedStars; i++) {
            window.setTimeout(() => sfx.star(i), 320 + i * 240);
          }
        }
      }
    },
    [asked, onDone],
  );

  const answersRef = useRef(answers);
  answersRef.current = answers;

  const go = useCallback(
    (d: number) => {
      setEnded(false);
      setAskDismissed(false);
      setPicked(null);
      setIdx((i) => Math.max(0, Math.min(total - 1, i + d)));
      setElapsed(0);
    },
    [total],
  );

  const jumpTo = useCallback((targetIdx: number) => {
    setEnded(false);
    setAskDismissed(false);
    setPicked(null);
    setIdx(targetIdx);
    setElapsed(0);
  }, []);

  const handleAnswer = useCallback(
    (k: number) => {
      if (!scene.ask || picked != null) return;
      const isRight = k === scene.ask.answer;
      setPicked(k);
      const nextStreak = isRight ? streak + 1 : 0;
      setStreak(nextStreak);
      play(isRight ? (nextStreak >= 2 ? 'streak' : 'right') : 'wrong');
      setAnswers((a) => (idx in a ? a : { ...a, [idx]: isRight }));
    },
    [scene.ask, picked, streak, play, idx],
  );

  const continueAfterAsk = useCallback(() => {
    setAskDismissed(true);
    if (idx + 1 < total) {
      setIdx(idx + 1);
      setElapsed(0);
      setPicked(null);
      setAskDismissed(false);
    } else {
      finishLesson(answersRef.current);
    }
  }, [idx, total, finishLesson]);

  const openMore = useCallback((card: MoreCard) => {
    play('pop');
    setMore({ card, resume: !pausedRef.current });
    setPlaying(false);
  }, [play]);
  const closeMore = useCallback(() => {
    if (more?.resume) setPlaying(true);
    setMore(null);
  }, [more]);

  // Atajos de teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (more) {
        if (e.key === 'Escape') closeMore();
        return;
      }
      if (e.key === 'Escape') {
        if (zoomPhoto) {
          setZoomPhoto(false);
          setPlaying(true);
        } else {
          onClose();
        }
        return;
      }
      if (intro) {
        if (e.key === ' ' || e.key === 'Enter') setIntro(false);
        return;
      }
      if (ended) return;
      if (askOpen && scene.ask) {
        if (picked == null && ['1', '2', '3'].includes(e.key)) {
          const opt = Number(e.key) - 1;
          if (opt < scene.ask.options.length) handleAnswer(opt);
        } else if (picked != null && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          continueAfterAsk();
        }
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') {
        if (idx + 1 < total) go(1);
        else finishLesson(answersRef.current);
      } else if (e.key === 'ArrowLeft') {
        go(-1);
      } else if (e.key.toLowerCase() === 'm') {
        setSound((s) => {
          localStorage.setItem('historia-voz', s ? 'no' : 'si');
          return !s;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [intro, ended, askOpen, scene.ask, picked, zoomPhoto, idx, total, onClose, go, handleAnswer, continueAfterAsk, finishLesson, more, closeMore]);

  // ---------- Capas del mapa ----------
  const bordersRef = useRef<ReturnType<typeof addBorders> | null>(null);
  useEffect(() => {
    document.body.classList.add('lesson-open');
    document.body.classList.toggle('lesson-parchment', lesson.style === 'parchment');
    if (!map.hasImage('lesson-head')) map.addImage('lesson-head', arrowHeadImage(), { sdf: true, pixelRatio: 2 });
    const empty: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
    map.addSource('lesson-arrows', { type: 'geojson', data: empty });
    map.addSource('lesson-heads', { type: 'geojson', data: empty });
    map.addSource('lesson-pulse', { type: 'geojson', data: empty });
    const before = map.getLayer('countries-border') ? 'countries-border' : undefined;
    map.addLayer(
      {
        id: 'lesson-highlight',
        type: 'fill',
        source: 'countries',
        filter: ['in', ['get', 'countryId'], ['literal', []]],
        paint: { 'fill-color': '#f59e0b', 'fill-opacity': 0.85, 'fill-opacity-transition': { duration: 0 } },
      },
      before,
    );
    map.addLayer({
      id: 'lesson-arrows-glow',
      type: 'line',
      source: 'lesson-arrows',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'color'], 'line-width': 12, 'line-blur': 8, 'line-opacity': ['*', 0.5, ['get', 'o']] },
    });
    map.addLayer({
      id: 'lesson-arrows-line',
      type: 'line',
      source: 'lesson-arrows',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      filter: ['!=', ['get', 'dashed'], true],
      paint: { 'line-color': ['get', 'color'], 'line-width': 3.8, 'line-opacity': ['get', 'o'] },
    });
    map.addLayer({
      id: 'lesson-arrows-dash',
      type: 'line',
      source: 'lesson-arrows',
      layout: { 'line-cap': 'butt', 'line-join': 'round' },
      filter: ['==', ['get', 'dashed'], true],
      paint: { 'line-color': ['get', 'color'], 'line-width': 3, 'line-opacity': ['get', 'o'], 'line-dasharray': [2, 1.5] },
    });
    map.addLayer({
      id: 'lesson-pulse',
      type: 'circle',
      source: 'lesson-pulse',
      paint: {
        'circle-color': '#fffbeb',
        'circle-radius': ['+', 1.5, ['*', 2.8, ['get', 'o']]],
        'circle-blur': 0.5,
        'circle-opacity': ['get', 'o'],
        'circle-pitch-alignment': 'map',
      },
    });
    map.addLayer({
      id: 'lesson-heads',
      type: 'symbol',
      source: 'lesson-heads',
      layout: {
        'icon-image': 'lesson-head',
        'icon-size': 0.8,
        'icon-rotate': ['get', 'rot'],
        'icon-rotation-alignment': 'map',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
      paint: { 'icon-color': ['get', 'color'], 'icon-opacity': ['get', 'o'] },
    });
    for (const l of POINT_LAYERS) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', 'none');
    const st = STYLES[lesson.style ?? 'slate'];
    const saved = {
      fill: map.getPaintProperty('countries-fill', 'fill-color'),
      ocean: map.getPaintProperty('ocean', 'background-color'),
      border: map.getPaintProperty('countries-border', 'line-color'),
      grid: map.getPaintProperty('graticule', 'line-color'),
    };
    map.setPaintProperty('countries-fill', 'fill-color', st.land);
    map.setPaintProperty('ocean', 'background-color', st.ocean);
    map.setPaintProperty('countries-border', 'line-color', st.border);
    map.setPaintProperty('graticule', 'line-color', st.grid);
    map.addLayer(
      {
        id: 'lesson-zones',
        type: 'fill',
        source: 'countries',
        filter: ['in', ['get', 'countryId'], ['literal', []]],
        paint: { 'fill-color': '#f59e0b', 'fill-opacity': 0.72 },
      },
      before,
    );
    const removeRelief = addRelief(map, { ...st, oldBorders: !lesson.era.year || lesson.era.year[1] < 1900 });
    const borders = addBorders(map, st.shadow === STYLES.parchment.shadow ? '#6b4a1e' : '#cbd5e1');
    bordersRef.current = borders;
    const restoreQuality = adaptQuality(map);
    return () => {
      restoreQuality();
      bordersRef.current = null;
      borders.remove();
      removeRelief();
      map.setPaintProperty('countries-fill', 'fill-color', saved.fill ?? ['get', 'atlasColor']);
      map.setPaintProperty('ocean', 'background-color', saved.ocean ?? '#0b4b83');
      map.setPaintProperty('countries-border', 'line-color', saved.border ?? '#07223e');
      map.setPaintProperty('graticule', 'line-color', saved.grid ?? 'rgba(186, 230, 253, 0.13)');
      if (map.getLayer('lesson-zones')) map.removeLayer('lesson-zones');
      document.body.classList.remove('lesson-open', 'lesson-parchment');
      window.speechSynthesis?.cancel();
      for (const l of ['lesson-heads', 'lesson-pulse', 'lesson-arrows-dash', 'lesson-arrows-line', 'lesson-arrows-glow', 'lesson-highlight'])
        if (map.getLayer(l)) map.removeLayer(l);
      for (const s of ['lesson-arrows', 'lesson-heads', 'lesson-pulse']) if (map.getSource(s)) map.removeSource(s);
      for (const l of POINT_LAYERS) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', 'visible');
    };
  }, [map, lesson.style, lesson.era]);

  const curves = useMemo(
    () =>
      lesson.scenes.map((s) =>
        (s.arrows ?? []).map((a) => {
          const line = smoothPath(a.path);
          return {
            line,
            acc: cumulative(line),
            color: a.color ?? '#fbbf24',
            delay: a.delay ?? 0,
            icon: a.icon,
            dashed: !!a.dashed,
            ms: a.ms ?? ARROW_MS,
          };
        }),
      ),
    [lesson],
  );

  const langRef = useRef(lang);
  langRef.current = lang;
  /** Ms en que la foto a pantalla completa deja paso al mapa. */
  const photoEndRef = useRef(0);
  /** Lleva la cámara al encuadre de la escena actual (lo usa la pausa al reanudar). */
  const cameraRef = useRef<(() => void) | null>(null);

  // ---------- Animación del mapa por escena ----------
  useEffect(() => {
    if (ended) return;
    const s = lesson.scenes[idx];
    const bottom = Math.round(window.innerHeight * 0.42);
    map.flyTo({
      center: s.camera.center,
      zoom: s.camera.zoom,
      bearing: s.camera.bearing ?? 0,
      pitch: s.camera.pitch ?? 0,
      duration: s.camera.duration ?? 3000,
      padding: { top: 140, bottom, left: 20, right: 20 },
      essential: true,
    });
    const reducedCam = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const drift = () =>
      !pausedRef.current &&
      map.easeTo({
        zoom: s.camera.zoom + 0.22,
        bearing: (s.camera.bearing ?? 0) + (idx % 2 ? -3 : 3),
        duration: 11000,
        easing: (k) => k,
        padding: { top: 140, bottom, left: 20, right: 20 },
      });
    if (!reducedCam) map.once('moveend', drift);
    cameraRef.current = () => {
      map.off('moveend', drift);
      if (!reducedCam) map.once('moveend', drift);
      map.easeTo({
        center: s.camera.center,
        zoom: s.camera.zoom,
        bearing: s.camera.bearing ?? 0,
        pitch: s.camera.pitch ?? 0,
        duration: 1200,
        padding: { top: 140, bottom, left: 20, right: 20 },
      });
    };
    if (intro) return () => map.off('moveend', drift);

    map.setFilter('lesson-highlight', ['in', ['get', 'countryId'], ['literal', s.highlight ?? []]]);
    const zoneIds = (s.zones ?? []).flatMap((z) => z.ids);
    map.setFilter('lesson-zones', ['in', ['get', 'countryId'], ['literal', zoneIds]]);
    if (zoneIds.length) {
      const match: unknown[] = ['match', ['get', 'countryId']];
      const seen = new Set<string>();
      for (const z of s.zones!) {
        const ids = z.ids.filter((id) => !seen.has(id));
        ids.forEach((id) => seen.add(id));
        if (ids.length) match.push(ids, z.color);
      }
      match.push('#f59e0b');
      map.setPaintProperty('lesson-zones', 'fill-color', match as maplibregl.ExpressionSpecification);
    }

    let first = idx;
    while (first > 0 && !lesson.scenes[first].clear) first--;
    const old = curves.slice(first, idx).flat();
    const cur = curves[idx];
    const feature = (coords: LngLat[], color: string, o: number, dashed = false): GeoJSON.Feature => ({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: coords },
      properties: { color, o, dashed },
    });
    const head = (at: LngLat, rot: number, color: string, o: number): GeoJSON.Feature => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: at },
      properties: { rot, color, o },
    });
    const oldLines = old.map((c) => feature(c.line, c.color, 0.4, c.dashed));
    const oldHeads = old.map((c) => {
      const p = partial(c.line, c.acc, 1);
      return head(p.tip, p.bearing, c.color, 0.4);
    });
    const arrows = map.getSource('lesson-arrows') as maplibregl.GeoJSONSource;
    const heads = map.getSource('lesson-heads') as maplibregl.GeoJSONSource;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Reloj de la escena: no avanza en pausa, así flechas y marcadores se congelan con todo lo demás.
    let clock = 0;
    let last = performance.now();
    // Se calculan en cada fotograma: si una foto no carga, el mapa entra antes.
    const flight = s.camera.duration ?? 3000;
    const arrowsAt = () => (reduced ? photoEndRef.current : Math.max(photoEndRef.current + 250, Math.min(1600, flight * 0.5)));
    const markersAt = () => (reduced ? photoEndRef.current : Math.max(photoEndRef.current + 450, Math.min(2000, flight)));
    let raf = 0;

    const riders = cur.map((c) => {
      if (!c.icon) return null;
      const el = document.createElement('div');
      el.className = 'lesson-rider';
      el.textContent = c.icon;
      el.style.opacity = '0';
      return new maplibregl.Marker({ element: el }).setLngLat(c.line[0]).addTo(map);
    });

    const markers: maplibregl.Marker[] = [];
    const addMarkers = () => {
      if (s.markers?.length) play('pop');
      (s.markers ?? []).forEach((m, i) => {
        const el = document.createElement('div');
        const inner = document.createElement('button');
        inner.type = 'button';
        inner.disabled = true;
        inner.className = `lesson-marker${m.kind ? ` lesson-marker-${m.kind}` : ''}`;
        inner.style.setProperty('--d', `${i * 220}ms`);
        inner.innerHTML = `<span class="lesson-marker-dot">${
          m.kind === 'battle' ? BATTLE_SVG : m.kind === 'star' ? STAR_SVG : ''
        }</span><span class="lesson-marker-label"></span>`;
        (inner.lastChild as HTMLElement).textContent = tr(m.label);
        el.append(inner);
        void matchPlace(m.label.es, m.at, s.year).then((match) => {
          if (!alive || !match) return;
          inner.disabled = false;
          inner.classList.add('lesson-marker-more');
          inner.addEventListener('click', () => openMore({ kind: 'place', label: tr(m.label, langRef.current), match }));
        });
        markers.push(new maplibregl.Marker({ element: el, anchor: 'left', offset: [-7, 0] }).setLngLat(m.at).addTo(map));
      });
    };
    let marked = false;
    let alive = true;

    // Fronteras de la época: se cambian bajo la foto y, al salir el mapa, el territorio crece hasta el año de la escena.
    let stage: Stage | null | undefined;
    let step = -1;
    let names: maplibregl.Marker[] | null = null;
    void stageFor(lesson, idx).then((x) => {
      if (!alive) return;
      stage = x;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    });
    /** Avanza las fronteras; devuelve true mientras quede algo por hacer. */
    const drawBorders = () => {
      if (stage === undefined) return false; // al cargar se vuelve a llamar
      if (clock < Math.min(700, photoEndRef.current)) return true;
      const steps = stage?.steps ?? [];
      const from = photoEndRef.current + 500;
      const span = Math.min(2800, steps.length * 380);
      const k = reduced || steps.length < 2 ? 1 : Math.max(0, Math.min(1, (clock - from) / span));
      const want = Math.max(0, Math.round(k * (steps.length - 1)));
      if (step !== want) {
        if (step < 0) bordersRef.current?.neighbours(stage?.rest ?? [], !!stage);
        bordersRef.current?.heroes(steps[want] ?? []);
        step = want;
      }
      if (!stage) return false;
      if (!names && k === 1 && clock >= photoEndRef.current + 700) {
        names = labelBorders(map, stage, (s.markers ?? []).map((m) => m.at), s.stat ? 290 : 130, langRef.current, (name, km2) =>
          openMore({ kind: 'polity', name, km2, year: s.year! }),
        );
      }
      return !names;
    };

    // Un destello recorre cada ruta ya dibujada, para que se vea hacia dónde iba.
    const pulse = map.getSource('lesson-pulse') as maplibregl.GeoJSONSource;
    let pulsed = -1;
    const drawPulse = () => {
      if (reduced || !cur.length || clock - pulsed < 32) return;
      pulsed = clock;
      const dots: GeoJSON.Feature[] = [];
      cur.forEach((c) => {
        const since = clock - arrowsAt() - c.delay - c.ms / speed - 500;
        if (since < 0) return;
        const k = (since % 3400) / 2300;
        for (let j = 0; j < 7; j++) {
          const f = k - j * 0.014;
          if (f <= 0 || f >= 1) continue;
          const o = (1 - j / 7) * Math.min(1, f * 8, (1 - f) * 8);
          dots.push(head(partial(c.line, c.acc, f).tip, 0, c.color, o));
        }
      });
      pulse.setData({ type: 'FeatureCollection', features: dots });
    };

    // Los países en color entran por grupos (Aliados, luego Eje…); si ya estaban en la escena anterior, no se repite.
    const prevScene = lesson.scenes[idx - 1];
    const sameZones = JSON.stringify(prevScene?.zones?.map((z) => z.ids)) === JSON.stringify(s.zones?.map((z) => z.ids));
    const sameHighlight = String(prevScene?.highlight) === String(s.highlight);
    const zones = reduced || sameZones ? [] : s.zones ?? [];
    const glow = reduced || sameHighlight ? [] : s.highlight ?? [];
    let shown = -1;
    const drawZones = () => {
      const t = clock - photoEndRef.current - 200;
      const end = Math.max(zones.length * 450 + 700, 900);
      if (shown >= end || (!zones.length && !glow.length)) return false;
      const now = Math.max(0, Math.min(end, t));
      if (now !== shown) {
        const ease = (ms: number, d: number) => easeInOut(Math.max(0, Math.min(1, ms / d)));
        if (zones.length) {
          const m: unknown[] = ['match', ['get', 'countryId']];
          const seen = new Set<string>();
          zones.forEach((z, i) => {
            const ids = z.ids.filter((id) => !seen.has(id));
            ids.forEach((id) => seen.add(id));
            if (ids.length) m.push(ids, 0.72 * ease(now - i * 450, 700));
          });
          m.push(0);
          if (seen.size) map.setPaintProperty('lesson-zones', 'fill-opacity', m as maplibregl.ExpressionSpecification);
        }
        if (glow.length) map.setPaintProperty('lesson-highlight', 'fill-opacity', 0.85 * ease(now, 900));
        shown = now;
      }
      return now < end;
    };
    if (!zones.length) map.setPaintProperty('lesson-zones', 'fill-opacity', 0.72);
    if (!glow.length) map.setPaintProperty('lesson-highlight', 'fill-opacity', 0.85);

    const frame = (t: number) => {
      if (!pausedRef.current) clock += t - last;
      last = t;
      if (!marked && clock >= markersAt()) {
        marked = true;
        addMarkers();
      }
      let running = !marked;
      if (drawBorders()) running = true;
      if (drawZones()) running = true;
      drawPulse();
      if (cur.length && !reduced) running = true;
      const lines = [...oldLines];
      const tips = [...oldHeads];
      cur.forEach((c, i) => {
        const k = reduced ? 1 : (clock - arrowsAt() - c.delay) / (c.ms / speed);
        if (k < 1) running = true;
        if (k <= 0) return;
        const p = partial(c.line, c.acc, easeInOut(Math.min(1, k)));
        if (p.coords.length > 1) lines.push(feature(p.coords, c.color, 1, c.dashed));
        const rider = riders[i];
        if (rider) {
          rider.setLngLat(p.tip);
          rider.getElement().style.opacity = onNearSide(map, p.tip) ? '1' : '0';
        } else tips.push(head(p.tip, p.bearing, c.color, 1));
      });
      // Una vez dibujadas del todo, las flechas no se vuelven a mandar al mapa.
      const done = cur.every((c) => reduced || clock - arrowsAt() - c.delay >= c.ms / speed);
      if (!drawn) {
        arrows.setData({ type: 'FeatureCollection', features: lines });
        heads.setData({ type: 'FeatureCollection', features: tips });
        drawn = done;
      }
      if (running) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
      }
    };
    let drawn = false;
    raf = requestAnimationFrame(frame);

    return () => {
      alive = false;
      pulse.setData({ type: 'FeatureCollection', features: [] });
      names?.forEach((m) => m.remove());
      cancelAnimationFrame(raf);
      cameraRef.current = null;
      markers.forEach((m) => m.remove());
      riders.forEach((r) => r?.remove());
      map.off('moveend', drift);
    };
  }, [idx, ended, lesson, curves, map, intro, speed, play, openMore]);

  useEffect(() => {
    document.querySelectorAll<HTMLElement>('.lesson-marker').forEach((el, i) => {
      const m = scene.markers?.[i];
      if (m) (el.lastChild as HTMLElement).textContent = tr(m.label, lang);
    });
  }, [lang, scene]);

  // ---------- Voz ----------
  /** Frase que se está leyendo: al reanudar, la voz sigue por ella en vez de volver al principio. */
  const subRef = useRef(0);
  const spokenScene = useRef<LessonScene | null>(null);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    speakingRef.current = false;
    setSpeaking(false);
    if (!sound || !playing || ended || intro) return;
    const from = spokenScene.current === scene ? subRef.current : 0;
    spokenScene.current = scene;
    const said =
      picked != null && scene.ask
        ? tr(scene.ask.reveal, lang)
        : `${sentences(tr(scene.text, lang)).slice(from).join(' ')}${scene.ask ? ` ${tr(scene.ask.q, lang)}` : ''}`;
    const u = new SpeechSynthesisUtterance(said);
    u.lang = lang === 'es' ? 'es-ES' : 'en-GB';
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.rate = (lang === 'en' ? 0.95 : 1) * speed;
    u.onend = u.onerror = () => {
      speakingRef.current = false;
      setSpeaking(false);
    };
    const t = window.setTimeout(() => {
      speakingRef.current = true;
      setSpeaking(true);
      synth.speak(u);
    }, picked != null ? 120 : scene.card ? 1500 : 500);
    return () => {
      clearTimeout(t);
      synth.cancel();
      speakingRef.current = false;
      setSpeaking(false);
    };
  }, [scene, lang, sound, playing, ended, picked, intro, speed]);

  // ---------- Reloj de la escena ----------
  useEffect(() => {
    setElapsed(0);
    setPicked(null);
    setAskDismissed(false);
    if (idx > 0) play('scene');
  }, [idx, play]);

  useEffect(() => {
    if (ended) play(asked > 0 && okCount * 2 < asked ? 'pop' : 'fanfare');
  }, [ended, asked, okCount, play]);

  useEffect(() => {
    if (ended) return;
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = t - last;
      last = t;
      if (playing && !intro) {
        setElapsed((e) => {
          const n = e + dt;
          if (holding) return Math.min(n, baseMs);
          if (n >= ms && !(sound && speakingRef.current)) {
            if (idx + 1 < total) setIdx(idx + 1);
            else finishLesson(answersRef.current);
            return 0;
          }
          return Math.min(n, ms);
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, ms, baseMs, idx, total, sound, ended, holding, intro, finishLesson]);

  const toggleSound = () =>
    setSound((s) => {
      localStorage.setItem('historia-voz', s ? 'no' : 'si');
      return !s;
    });

  const cycleSpeed = () => {
    const i = SPEEDS.indexOf(speed);
    setSpeed(SPEEDS[(i + 1) % SPEEDS.length]);
  };

  // ---------- Línea del tiempo ----------
  const useAgo = lesson.era.ago != null;
  const [eMin, eMax] = useAgo ? [lesson.era.ago![1], lesson.era.ago![0]] : lesson.era.year!;
  const dateOf = (s: LessonScene) => (useAgo ? s.ago : s.year);
  const target = dateOf(scene);
  const shown = useTween(target, useAgo);
  const pos = (v: number) =>
    useAgo
      ? (Math.log(eMax) - Math.log(Math.max(v, eMin))) / (Math.log(eMax) - Math.log(eMin))
      : (v - eMin) / (eMax - eMin || 1);
  const dateText = (v: number) => (useAgo ? agoLabel(v, lang) : yearLabel(Math.round(v), lang));
  const roundShown = (v: number) => {
    const mag = 10 ** Math.max(0, Math.floor(Math.log10(Math.abs(v) || 1)) - 1);
    return Math.round(v / mag) * mag;
  };

  // ---------- Documental ----------
  const [badUrl, setBadUrl] = useState<Record<string, boolean>>({});
  const [loadedUrl, setLoadedUrl] = useState<Record<string, boolean>>({});
  const markLoaded = (url: string) => setLoadedUrl((l) => (l[url] ? l : { ...l, [url]: true }));
  const plan = useMemo(() => planOf(lesson, idx, speed, badUrl), [lesson, idx, speed, badUrl]);
  const photoMs = plan.fullEnd;
  photoEndRef.current = photoMs;
  // Las fotos de la escena siguiente se piden antes, para que el corte no espere a la red.
  useEffect(() => {
    if (idx + 1 >= total) return;
    planOf(lesson, idx + 1, speed, {}).full.forEach(({ v }) => {
      const url = v.kind === 'image' ? v.url : v.poster;
      if (url) new Image().src = url;
    });
  }, [lesson, idx, total, speed]);
  const slotNow = plan.full.findIndex((f) => elapsed >= f.start && elapsed < f.end);
  // Al irse la foto se queda la última (no vuelve a la primera ni repite el título mientras se funde).
  const slot = slotNow >= 0 ? slotNow : Math.max(0, plan.full.length - 1);
  const slotVisual = plan.full[slot]?.v;
  const insetNow = plan.insets.find((f) => elapsed >= f.start && elapsed < f.end);
  // Los recuadros se bajan antes de que les toque: solo aparecen con la foto ya cargada.
  useEffect(() => {
    plan.insets.forEach(({ v }) => {
      if (v.kind !== 'image') return;
      const img = new Image();
      img.onload = () => markLoaded(v.url);
      img.onerror = () => setBadUrl((b) => (b[v.url] ? b : { ...b, [v.url]: true }));
      img.src = v.url;
    });
  }, [plan, markLoaded]);
  const capOf = (v?: Visual) => (v?.caption ? v.caption[lang] : undefined);
  const inPhoto = !ended && !intro && elapsed < photoMs;

  const parts = sentences(tr(scene.text, lang));
  const weights = parts.map((p) => p.split(/\s+/).length);
  const totalW = weights.reduce((x, y) => x + y, 0) || 1;
  let acc = 0;
  const ends = weights.map((w) => (acc += w) / totalW);
  const frac = Math.min(1, elapsed / (baseMs * 0.97));
  const sub = Math.max(0, ends.findIndex((x) => frac < x));
  const subIndex = frac >= 1 ? parts.length - 1 : sub;
  subRef.current = subIndex;
  const statAt = plan.whole ? 2400 : photoMs + 400;
  const statOn = !!scene.stat && !ended && !intro && elapsed > statAt && elapsed < statAt + 4800;

  // Estado expresivo de la mascota
  const mood: MascotState = ended
    ? asked > 0 && okCount * 2 < asked
      ? 'encourage'
      : streak >= 2 || okCount === asked
        ? 'streak'
        : 'cheer'
    : picked != null && scene.ask
      ? picked === scene.ask.answer
        ? streak >= 2
          ? 'streak'
          : 'cheer'
        : 'encourage'
      : askOpen
        ? 'think'
        : statOn
          ? 'surprised'
          : (scene.arrows?.length || scene.markers?.length) && elapsed < photoMs + 2400
            ? 'point'
            : playing
              ? 'talk'
              : 'idle';

  const mascotEl = (
    <button
      onClick={(e) => {
        e.stopPropagation();
        cycleMascot();
      }}
      className="pointer-events-auto absolute bottom-full right-1 z-10 -mb-1 transition-transform active:scale-95"
      aria-label={profileOf(species).name}
    >
      {mascotBubble && (
        <span className="story-fade-up absolute -top-9 right-0 max-w-[220px] truncate rounded-xl border border-white/15 bg-surface-base/95 px-3 py-1 text-xs font-semibold text-white shadow-xl">
          {mascotBubble}
        </span>
      )}
      {speaking && sound && !mascotBubble && (
        <span
          aria-hidden="true"
          className="voice-eq absolute -left-4 bottom-8 flex h-4 items-end gap-[2px] rounded-full border border-amber-400/30 bg-surface-base/85 px-1.5 py-0.5"
        >
          <span />
          <span />
          <span />
        </span>
      )}
      <Mascot species={species} state={mood} size={74} flip reducedMotion={calm} />
    </button>
  );

  // Controles ocultos que aparecen al tocar
  const [ui, setUi] = useState(false);
  const tapRef = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  // La cámara también se congela al pausar y, al seguir, retoma el viaje hacia su encuadre.
  useEffect(() => {
    if (playing) return;
    const box = map.getContainer();
    box.classList.add('doc-paused');
    map.stop();
    return () => {
      box.classList.remove('doc-paused');
      cameraRef.current?.();
    };
  }, [playing, map]);
  // Pausa real: los vídeos del plano se detienen y el CSS congela las animaciones (ver .doc-paused).
  useEffect(() => {
    rootRef.current?.querySelectorAll('video').forEach((v) => (playing ? void v.play().catch(() => {}) : v.pause()));
  }, [playing, idx]);
  useEffect(() => {
    if (!ui || !playing) return;
    const t = setTimeout(() => setUi(false), 3800);
    return () => clearTimeout(t);
  }, [ui, playing, idx]);

  // Música de fondo
  useEffect(() => {
    if (!sound || ended || !playing) {
      sfx.musicStop();
      return;
    }
    sfx.music(idx, lesson.style ?? 'slate');
  }, [sound, ended, playing, idx, lesson.style]);
  useEffect(() => () => sfx.musicStop(), []);

  const earnedStars = finishSummary?.earnedStars ?? (asked === 0 || okCount === asked ? 3 : okCount * 2 >= asked ? 2 : 1);

  return (
    <div ref={rootRef} className={`pointer-events-none absolute inset-0 z-40 overflow-hidden ${playing ? '' : 'doc-paused'}`}>
      <div className="lesson-vignette pointer-events-none absolute inset-0" />
      {!calm && <div className="film-grain pointer-events-none absolute inset-0 z-[45]" />}

      {/* Capa táctil para mostrar/ocultar controles */}
      {!intro && !ended && !askOpen && (
        <div
          className="pointer-events-auto absolute inset-0 z-10 touch-none select-none"
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => {
            // Se espera al click (y no a soltar el dedo) para que ese mismo click no caiga en la ficha recién abierta.
            if (!tapRef.current) return;
            tapRef.current = false;
            const hit = pickOnMap(e.clientX, e.clientY);
            if (hit) hit.click();
            else setUi((u) => !u);
          }}
          onPointerDown={(e) => {
            tapRef.current = false;
            // Mantener pulsado = pausa (como en las historias); deslizar = capítulo anterior/siguiente.
            const x0 = e.clientX;
            const y0 = e.clientY;
            let held = false;
            const wasPlaying = playing;
            const timer = window.setTimeout(() => {
              held = true;
              if (wasPlaying) setPlaying(false);
            }, 380);
            const up = (ev: PointerEvent) => {
              window.clearTimeout(timer);
              window.removeEventListener('pointerup', up);
              window.removeEventListener('pointercancel', up);
              if (ev.type === 'pointercancel') {
                if (held && wasPlaying) setPlaying(true);
                return;
              }
              const dx = ev.clientX - x0;
              const dy = ev.clientY - y0;
              if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
                if (held && wasPlaying) setPlaying(true);
                if (dx < 0 && idx + 1 < total) go(1);
                else if (dx > 0 && idx > 0) go(-1);
              } else if (held) {
                if (wasPlaying) setPlaying(true);
              } else {
                tapRef.current = true;
              }
            };
            window.addEventListener('pointerup', up);
            window.addEventListener('pointercancel', up);
          }}
        />
      )}

      {more && <PlaceCard card={more.card} lang={lang} onClose={closeMore} />}

      {/* Planos a pantalla completa */}
      {!ended && !intro && plan.full.length > 0 && (
        <div key={`ph-${idx}`} className={`doc-photo pointer-events-none absolute inset-0 z-20 transition-colors duration-700 ${
            slotVisual && loadedUrl[slotVisual.url] ? 'bg-black' : 'bg-slate-950/40'
          } ${inPhoto ? '' : 'doc-photo-out'}`}>
          {plan.full.map((f, k) => {
            const on = k === slot;
            const ready = !!loadedUrl[f.v.url];
            const dur = f.end > 1e8 ? Math.max(9000, ms) : f.end - f.start + 1500;
            return f.v.kind === 'video' ? (
              on && (
                <video
                  key={k}
                  src={f.v.url}
                  poster={f.v.poster}
                  autoPlay
                  muted
                  playsInline
                  loop
                  className={`doc-layer absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}
                  onLoadedData={() => markLoaded(f.v.url)}
                  onError={() => setBadUrl((b) => ({ ...b, [f.v.url]: true }))}
                />
              )
            ) : (
              <img
                key={k}
                src={f.v.url}
                alt=""
                className={`doc-layer absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                  on && ready ? 'opacity-100' : 'opacity-0'
                } ${on && !calm ? KB[(k + idx) % KB.length] : ''}`}
                style={on ? { animationDuration: `${dur}ms` } : undefined}
                onLoad={() => markLoaded(f.v.url)}
                onError={() => setBadUrl((b) => ({ ...b, [f.v.url]: true }))}
              />
            );
          })}
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/15 to-black/85" />
          {!calm && <div key={`leak-${slot}`} className="doc-leak absolute inset-0" />}
          {!calm && <div className="doc-sweep absolute inset-0" />}
          {slot === 0 && (
            <div className={`absolute inset-x-0 top-[28%] mx-auto max-w-2xl px-6 ${plan.whole ? 'doc-title-fade' : ''}`}>
              <p className="doc-kicker text-xs font-bold uppercase tracking-[0.35em] text-amber-300">
                {lang === 'es' ? 'Capítulo' : 'Chapter'} {idx + 1}
                {scene.card && scene.title ? ` · ${tr(scene.title, lang)}` : ''}
              </p>
              <h2 className="doc-title mt-2 font-serif text-4xl font-bold leading-[1.08] text-white sm:text-5xl">
                {calm ? tr(scene.card ?? scene.title ?? lesson.title, lang) : <Words text={tr(scene.card ?? scene.title ?? lesson.title, lang)} base={650} step={110} className="doc-tword" />}
              </h2>
              <div className="doc-chapter-rule mt-3 h-0.5 w-20 rounded-full bg-amber-400" />
            </div>
          )}
          {slot > 0 && capOf(slotVisual) && (
            <p
              key={`cap-${slot}`}
              className="doc-caption absolute inset-x-0 top-[34%] mx-auto max-w-xl px-8 text-center font-serif text-base font-medium italic leading-snug text-white/95"
            >
              {capOf(slotVisual)}
            </p>
          )}
          {slotVisual && (
            <div
              className="absolute right-3 max-w-[56%] text-right text-xs leading-snug"
              style={{ top: 'calc(env(safe-area-inset-top, 0px) + 10px)' }}
            >
              <p className="truncate text-white/70">
                {slotVisual.author} · {slotVisual.license}
              </p>
              {slotVisual.borrowed && (
                <p className="mt-0.5 line-clamp-3 font-semibold text-amber-200">
                  {tr(UI.borrowed, lang)}
                  {capOf(slotVisual) ? `: ${capOf(slotVisual)}` : ''}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Recuadros documentales sobre el mapa */}
      {!ended && !intro && !inPhoto && !askOpen && insetNow && !badUrl[insetNow.v.url] && (insetNow.v.kind === 'video' || loadedUrl[insetNow.v.url]) && (
        <div
          key={`in-${idx}-${insetNow.start}`}
          className="doc-inset pointer-events-none absolute right-3 z-30 w-[46%] max-w-[260px]"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 70px)' }}
        >
          <div className="overflow-hidden rounded-xl bg-surface-base shadow-2xl ring-1 ring-white/20">
            {insetNow.v.kind === 'video' ? (
              <video
                src={insetNow.v.url}
                poster={insetNow.v.poster}
                autoPlay
                muted
                playsInline
                loop
                className="aspect-video w-full object-cover"
                onError={() => setBadUrl((b) => ({ ...b, [insetNow.v.url]: true }))}
              />
            ) : (
              <div className="overflow-hidden">
                <img
                  src={insetNow.v.url}
                  alt=""
                  className="doc-kb-a aspect-[4/3] w-full object-cover"
                  style={{ animationDuration: `${INSET_MS + 1500}ms` }}
                  onError={() => setBadUrl((b) => ({ ...b, [insetNow.v.url]: true }))}
                />
              </div>
            )}
            {capOf(insetNow.v) && (
              <p className="line-clamp-2 px-2.5 py-1.5 text-xs leading-tight text-slate-100">{capOf(insetNow.v)}</p>
            )}
            <p className="truncate px-2.5 pb-1.5 text-xs text-slate-400">
              {insetNow.v.author} · {insetNow.v.license}
            </p>
          </div>
        </div>
      )}

      {/* Corte a negro entre escenas */}
      {!ended && !intro && idx > 0 && !calm && <div key={`dip-${idx}`} className="film-dip pointer-events-none absolute inset-0 z-30" />}

      {/* Fecha, línea del tiempo, leyenda de zonas y racha en vivo */}
      {!ended && !intro && !ui && target != null && shown != null && (
        <div className="pointer-events-none absolute left-4 z-30" style={{ top: 'calc(env(safe-area-inset-top, 0px) + 14px)' }}>
          <div className="flex items-center gap-2.5">
            <p className="doc-date font-serif text-2xl font-bold tabular-nums leading-none text-white sm:text-3xl">
              {dateText(useAgo ? roundShown(shown) : Math.round(shown))}
            </p>
            {streak >= 2 && (
              <span className="streak-badge-pop inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-slate-950 shadow">
                <Flame size={13} aria-hidden="true" />
                {streak} {lang === 'es' ? 'seguidas' : 'in a row'}
              </span>
            )}
          </div>
          <div className="mt-1.5 h-[3px] w-32 overflow-hidden rounded-full bg-white/20">
            <div className="h-full bg-amber-400" style={{ width: `${Math.max(4, pos(shown) * 100)}%` }} />
          </div>
          {!inPhoto && scene.title && (
            <p key={`ch-${idx}`} className="story-fade-up mt-1.5 max-w-[65vw] truncate text-xs font-semibold text-slate-200/90 drop-shadow">
              {idx + 1}/{total} · {tr(scene.title, lang)}
            </p>
          )}
          {!inPhoto && scene.zones?.some((z) => z.label) && (
            <div key={`zones-${idx}`} className="story-fade-up mt-2 flex max-w-[70vw] flex-wrap gap-1.5">
              {scene.zones
                .filter((z) => z.label)
                .map((z, i) => (
                  <span
                    key={i}
                    className="flex items-center gap-1.5 rounded-full border border-white/15 bg-surface-base/80 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur-sm"
                  >
                    <span className="h-2 w-2 rounded-full" style={{ background: z.color }} />
                    {tr(z.label, lang)}
                  </span>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Cifra destacada */}
      {statOn && scene.stat && (
        <div key={`stat-${idx}`} className="doc-stat pointer-events-none absolute inset-x-0 top-[17%] z-30 flex flex-col items-center px-6 text-center">
          <DocStat value={scene.stat.value} lang={lang} />
          {scene.stat.unit && (
            <p className="mt-1 text-lg font-bold uppercase tracking-widest text-amber-200">{tr(scene.stat.unit, lang)}</p>
          )}
          <p className="mt-1 max-w-xs text-sm font-medium text-white/95">{tr(scene.stat.label, lang)}</p>
        </div>
      )}

      {/* Subtítulos */}
      {!ended && !intro && !askOpen && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 26px)' }}>
          <div className="doc-subs-bg absolute inset-x-0 bottom-0 h-56" />
          <div className="relative mx-auto max-w-xl px-5">
            {!inPhoto && mascotEl}
            <p key={`sub-${idx}-${subIndex}-${lang}`} className="doc-sub text-center text-lg font-semibold leading-snug text-white sm:text-xl">
              {calm ? parts[subIndex] : <Words text={parts[subIndex] ?? ''} step={38} className="doc-word" />}
            </p>
          </div>
        </div>
      )}

      {/* Pregunta interactiva con compañero vivo, feedback inmediato y botón Continuar */}
      {!ended && !intro && askOpen && scene.ask && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={tr(UI.think, lang)}
          className="doc-ask pointer-events-auto absolute inset-0 z-[55] flex flex-col justify-center bg-slate-950/85 px-5 backdrop-blur-md"
        >
          <div className="mx-auto w-full max-w-md rounded-3xl border border-white/15 bg-surface-raised p-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                {picked != null && picked === scene.ask.answer && (
                  <span
                    key={`xp-${idx}-${picked}`}
                    className="doc-xp-float pointer-events-none absolute -top-1 left-1/2 z-10 inline-flex items-center gap-0.5 whitespace-nowrap rounded-full bg-amber-500 px-2 py-0.5 text-xs font-extrabold text-slate-950 shadow-lg"
                  >
                    <Zap size={11} aria-hidden="true" /> +20 XP
                  </span>
                )}
                <Mascot
                  species={species}
                  state={
                    picked == null
                      ? 'think'
                      : picked === scene.ask.answer
                        ? streak >= 2
                          ? 'streak'
                          : 'cheer'
                        : 'encourage'
                  }
                  size={88}
                  reducedMotion={calm}
                />
              </div>
              <div className="relative min-w-0 flex-1 rounded-2xl border border-white/15 bg-surface-base px-3.5 py-2.5">
                <span
                  aria-hidden="true"
                  className="absolute -left-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 border-b border-l border-white/15 bg-surface-base"
                />
                <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  {picked == null
                    ? `${profileOf(species).name} · ${tr(UI.think, lang)}`
                    : pickAnswerReaction(picked === scene.ask.answer, streak, idx, lang)}
                </p>
                {picked != null && (
                  <p className="mt-1 text-xs leading-relaxed text-slate-200">{tr(scene.ask.reveal, lang)}</p>
                )}
              </div>
            </div>

            <p className="mt-4 font-serif text-xl font-bold leading-snug text-white">{tr(scene.ask.q, lang)}</p>

            <div className="mt-4 grid gap-2.5">
              {scene.ask.options.map((o, k) => {
                const isPicked = picked === k;
                const isCorrect = k === scene.ask!.answer;
                const revealed = picked != null;
                let cls = 'border-white/15 bg-surface-base text-white hover:border-amber-400/50 hover:bg-surface-subtle';
                if (revealed && isCorrect) {
                  cls = 'doc-answer-pop border-emerald-400 bg-emerald-500/20 text-emerald-100';
                } else if (revealed && isPicked && !isCorrect) {
                  cls = 'doc-answer-shake border-rose-400 bg-rose-500/20 text-rose-100';
                } else if (revealed) {
                  cls = 'border-white/10 bg-surface-base/40 text-slate-400';
                }
                return (
                  <button
                    key={k}
                    disabled={revealed}
                    onClick={() => handleAnswer(k)}
                    className={`doc-option flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${cls}`}
                    style={{ animationDelay: `${0.08 + k * 0.08}s` }}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/5 text-xs tabular-nums">
                        {k + 1}
                      </span>
                      <span>{tr(o, lang)}</span>
                    </span>
                    {revealed && isCorrect && <Check className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />}
                    {revealed && isPicked && !isCorrect && <X className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            {picked != null && (
              <button
                onClick={continueAfterAsk}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
              >
                <span>{tr(UI.continue, lang)}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Controles al tocar */}
      {!ended && !intro && ui && (
        <div className="doc-ui pointer-events-none absolute inset-0 z-50">
          <div
            className="pointer-events-auto absolute inset-x-0 top-0 bg-gradient-to-b from-slate-950/90 to-transparent px-4 pb-10"
            style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 10px)' }}
          >
            <div className="mx-auto flex max-w-3xl items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
                  {place ? `${tr(place.course.title, lang)} · ${tr(UI.lesson, lang)} ${place.number}` : ''} · {idx + 1}/{total}
                </p>
                <h2 className="truncate font-serif text-lg font-bold text-white">{tr(lesson.title, lang)}</h2>
              </div>
              <button
                onClick={cycleSpeed}
                className="flex items-center gap-1 rounded-full border border-white/20 bg-surface-base/80 px-2.5 py-1.5 text-xs font-semibold text-white tabular-nums"
                aria-label={lang === 'es' ? 'Cambiar velocidad' : 'Change speed'}
              >
                <Gauge size={14} aria-hidden="true" /> {speed}×
              </button>
              <button
                onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
                className="rounded-full border border-white/20 bg-surface-base/80 px-2.5 py-1.5 text-xs font-semibold text-white"
                aria-label="Idioma / Language"
              >
                {lang === 'es' ? 'ES' : 'EN'}
              </button>
              <button
                onClick={toggleSound}
                className="rounded-full border border-white/20 bg-surface-base/80 p-2 text-white"
                aria-label={tr(UI.voice, lang)}
              >
                {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button
                onClick={onClose}
                className="rounded-full border border-white/20 bg-surface-base/80 p-2 text-white"
                aria-label={tr(UI.close, lang)}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="pointer-events-auto absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-6">
            <button
              onClick={() => go(-1)}
              disabled={idx === 0}
              className="rounded-full bg-slate-950/75 p-3 text-white backdrop-blur-sm transition hover:bg-slate-900 disabled:opacity-30"
              aria-label={tr(UI.prev, lang)}
            >
              <ChevronLeft size={26} />
            </button>
            <button
              onClick={() => setPlaying((p) => !p)}
              className="rounded-full bg-amber-500 p-4 text-slate-950 shadow-2xl transition hover:bg-amber-400"
              aria-label={tr(playing ? UI.pause : UI.play, lang)}
            >
              {playing ? <Pause size={30} /> : <Play size={30} />}
            </button>
            <button
              onClick={() => (idx + 1 < total ? go(1) : finishLesson(answersRef.current))}
              className="rounded-full bg-slate-950/75 p-3 text-white backdrop-blur-sm transition hover:bg-slate-900"
              aria-label={tr(UI.next, lang)}
            >
              <ChevronRight size={26} />
            </button>
          </div>

          {scene.photo && (
            <button
              onClick={() => {
                setZoomPhoto(true);
                setPlaying(false);
              }}
              className="pointer-events-auto absolute bottom-36 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-surface-base/85 px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              {tr(UI.photo, lang)} · {scene.photo.author}
            </button>
          )}
        </div>
      )}

      {/* Barra interactiva de progreso por capítulos (clicable) */}
      {!ended && !intro && (
        <div
          className="pointer-events-auto absolute inset-x-0 bottom-0 z-40 flex gap-1 px-2 pt-2"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 6px)' }}
        >
          {lesson.scenes.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                jumpTo(i);
              }}
              aria-label={`${lang === 'es' ? 'Ir al capítulo' : 'Jump to chapter'} ${i + 1}${s.title ? `: ${tr(s.title, lang)}` : ''}`}
              className="group flex flex-1 items-center py-1"
            >
              <span className="h-1 w-full overflow-hidden rounded-full bg-white/25 transition-all group-hover:h-1.5">
                <span
                  className="block h-full bg-amber-400"
                  style={{ width: i < idx ? '100%' : i === idx ? `${Math.min(100, (elapsed / ms) * 100)}%` : '0%' }}
                />
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Intro cinematográfica */}
      {intro && (
        <div
          className={`film-intro pointer-events-auto absolute inset-0 z-[70] cursor-pointer ${calm ? 'film-calm' : ''}`}
          onClick={() => setIntro(false)}
        >
          <div className="film-bar film-bar-top" />
          <div className="film-bar film-bar-bottom" />
          <div className="absolute inset-x-0 top-[27%] flex flex-col items-center px-6 text-center">
            {place && (
              <p className="film-line text-xs font-bold uppercase tracking-[0.3em] text-amber-300" style={{ animationDelay: '0.35s' }}>
                {tr(place.course.title, lang)} · {tr(UI.lesson, lang)} {place.number}
              </p>
            )}
            <h1
              className="film-title mt-3 max-w-2xl font-serif text-4xl font-bold leading-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)] sm:text-5xl"
              style={{ animationDelay: '0.7s' }}
            >
              {tr(lesson.title, lang)}
            </h1>
            <p className="film-line mt-3 text-sm font-semibold tabular-nums text-slate-200" style={{ animationDelay: '1.2s' }}>
              {useAgo ? `${agoLabel(eMax, lang)} – ${agoLabel(eMin, lang)}` : `${yearLabel(eMin, lang)} – ${yearLabel(eMax, lang)}`}
            </p>
            <p className="film-line mt-4 text-xs text-slate-300/80" style={{ animationDelay: '1.6s' }}>
              {tr(UI.skipIntro, lang)}
            </p>
          </div>
          <div className="film-mascot absolute inset-x-0 bottom-[13%] flex justify-center" style={{ animationDelay: '1.4s' }}>
            <Mascot species={species} state="wave" size={116} reducedMotion={calm} />
          </div>
        </div>
      )}

      {/* Foto a pantalla completa */}
      {zoomPhoto && scene.photo && (
        <div
          role="dialog"
          aria-modal="true"
          className="pointer-events-auto absolute inset-0 z-[60] flex flex-col items-center justify-center bg-slate-950/95 p-4"
          onClick={() => {
            setZoomPhoto(false);
            setPlaying(true);
          }}
        >
          <img src={scene.photo.thumb} alt="" className="story-fade-up max-h-[70vh] w-full max-w-3xl rounded-xl object-contain shadow-2xl" />
          {scene.title && <p className="mt-3 text-center font-serif text-base font-bold text-white">{tr(scene.title, lang)}</p>}
          <p className="mt-1 text-center text-xs text-slate-300">
            {scene.photo.author} · {scene.photo.license}
          </p>
          <a
            href={scene.photo.pageUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="mt-2 text-xs font-semibold text-amber-300 underline"
          >
            {tr(UI.commons, lang)}
          </a>
          <button
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white"
            aria-label={tr(UI.close, lang)}
            style={{ marginTop: 'env(safe-area-inset-top, 0px)' }}
          >
            <X size={20} />
          </button>
        </div>
      )}

      {/* Pantalla final con celebración, estrellas SVG, XP y siguiente clase */}
      {ended && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={tr(UI.done, lang)}
          className="pointer-events-auto absolute inset-x-0 bottom-0 z-40 mx-auto w-full max-w-xl px-3"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
        >
          <div className="max-h-[82vh] overflow-y-auto">
            <div className="story-fade-up relative overflow-hidden rounded-3xl border border-white/15 bg-surface-raised p-5 shadow-2xl">
              {earnedStars === 3 && <Confetti />}

              <div className="flex items-center gap-4">
                <Mascot species={species} state={mood} size={96} reducedMotion={calm} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-300">{tr(UI.done, lang)}</p>
                  <h3 className="mt-0.5 font-serif text-xl font-bold text-white">{tr(lesson.title, lang)}</h3>
                  <div className="mt-2 flex items-center gap-1" aria-label={`${earnedStars}/3`}>
                    {[1, 2, 3].map((n) => (
                      <Star
                        key={n}
                        size={24}
                        className={`lesson-star ${
                          n <= earnedStars ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                        }`}
                        style={{ animationDelay: `${0.18 + n * 0.18}s` }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Recompensas: XP, racha y aciertos */}
              <div className="mt-4 grid grid-cols-3 gap-2 text-center tabular-nums">
                <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 p-2.5">
                  <div className="flex items-center justify-center gap-1 text-xs text-sky-300">
                    <Zap size={13} aria-hidden="true" /> XP
                  </div>
                  <div className="mt-0.5 text-lg font-bold text-white">+{finishSummary?.xpEarned ?? 25}</div>
                </div>
                <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-2.5">
                  <div className="flex items-center justify-center gap-1 text-xs text-amber-300">
                    <Flame size={13} aria-hidden="true" /> {lang === 'es' ? 'Racha' : 'Streak'}
                  </div>
                  <div className="mt-0.5 text-lg font-bold text-white">
                    {finishSummary?.streakDays ?? 1} {lang === 'es' ? 'd' : 'd'}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-2.5">
                  <div className="text-xs text-emerald-300">{lang === 'es' ? 'Aciertos' : 'Score'}</div>
                  <div className="mt-0.5 text-lg font-bold text-white">
                    {asked > 0 ? `${okCount}/${asked}` : '100%'}
                  </div>
                </div>
              </div>

              {asked > 0 && (
                <p className="mt-2.5 text-xs text-slate-300">
                  {tr(okCount === asked ? UI.perfect : okCount * 2 >= asked ? UI.good : UI.retry, lang)}
                </p>
              )}

              {lesson.summary && (
                <div className="mt-4 rounded-2xl border border-white/10 bg-surface-base/70 p-3.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{tr(UI.keys, lang)}</p>
                  <ul className="mt-2 space-y-1.5 text-sm text-slate-200">
                    {lesson.summary[lang].map((k, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="font-bold text-amber-400">•</span>
                        <span>{k}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {lesson.books && lesson.books.length > 0 && (
                <div className="mt-3 rounded-2xl border border-amber-400/20 bg-amber-500/5 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                    <BookOpen size={13} aria-hidden="true" />
                    {lang === 'es' ? 'Libros de referencia' : 'Reference books'}
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-200">
                    {lesson.books.map((b, i) => (
                      <li key={i}>
                        <span className="font-serif font-semibold text-white">{b.title}</span> — {b.author}
                        {b.year ? ` (${b.year})` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {next && (
                <button
                  onClick={next.open}
                  className="mt-4 flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-amber-400/40 bg-amber-500 p-3 text-left text-slate-950 shadow-lg transition hover:bg-amber-400"
                >
                  {lessonCover(next.id) && (
                    <img
                      src={lessonCover(next.id)}
                      alt=""
                      className="h-12 w-16 shrink-0 rounded-lg object-cover"
                      onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-900/75">
                      {tr(UI.nextLesson, lang)}
                    </p>
                    <p className="truncate font-serif text-base font-bold">{tr(next.title, lang)}</p>
                  </div>
                  <ArrowRight size={20} className="shrink-0" aria-hidden="true" />
                </button>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    setEnded(false);
                    setIdx(0);
                    setElapsed(0);
                    setPlaying(true);
                    setAnswers({});
                    setStreak(0);
                    setPicked(null);
                    setAskDismissed(false);
                    setFinishSummary(null);
                  }}
                  className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-surface-base px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:bg-surface-subtle"
                >
                  <RotateCcw size={14} aria-hidden="true" /> {tr(UI.replay, lang)}
                </button>
                <button
                  onClick={onClose}
                  className="rounded-xl border border-white/15 bg-surface-base px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:bg-surface-subtle"
                >
                  {tr(UI.menu, lang)}
                </button>
              </div>

              <details className="mt-4 text-xs text-slate-400">
                <summary className="cursor-pointer font-semibold text-slate-300">{tr(UI.sources, lang)}</summary>
                <ul className="mt-1 space-y-0.5">
                  {lesson.sources.map((s) => (
                    <li key={s.url}>
                      <a
                        className="underline"
                        href={s.rev ? `${s.url}?oldid=${s.rev}` : s.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {s.title} ({s.lang})
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="mt-1">
                  CC BY-SA 4.0 · {fmtNum(lesson.scenes.length, lang)} {lang === 'es' ? 'escenas' : 'scenes'}
                </p>
                <p className="mt-1">
                  {lang === 'es' ? 'Relieve del mapa' : 'Map relief'}:{' '}
                  <a className="underline" href={RELIEF_CREDITS} target="_blank" rel="noreferrer">
                    USGS, NOAA, Copernicus EU-DEM {lang === 'es' ? 'y otros' : 'and others'}
                  </a>
                  . {lang === 'es' ? 'Ríos y lagos' : 'Rivers and lakes'}: Natural Earth.
                </p>
                <p className="mt-1">
                  {lang === 'es' ? 'Fronteras de cada época (aproximadas, simplificadas)' : 'Borders of each period (approximate, simplified)'}:{' '}
                  <a className="underline" href={BORDERS_CREDITS} target="_blank" rel="noreferrer">
                    Cliopatria, Seshat Global History Databank
                  </a>
                  ,{' '}
                  <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
                    CC BY 4.0
                  </a>
                  .
                </p>
              </details>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
