import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { setLang, tr, useLang, type Lang, type Text } from '../../../lib/i18n';
import { agoLabel, fmtNum, sentences, yearLabel } from './format';
import { arrowHeadImage, cumulative, easeInOut, partial, smoothPath } from './arrows';
import type { Lesson, LessonScene, LngLat } from './types';
import { lessonPlace } from './curriculum';
import { Mascot, MASCOTS, type MascotSpecies, type MascotState } from './Mascot';
import { sfx } from './sfx';

// Reproductor de una clase: el mapa es la pizarra. En cada escena la cámara vuela, se iluminan
// países, crecen flechas de movimiento, aparecen lugares y una línea del tiempo viaja a la fecha,
// mientras el texto (y la voz del móvil, si quieres) lo explica. Todo hecho con código.

const POINT_LAYERS = [1, 2, 3, 4].map((r) => `history-points-r${r}`);
const ARROW_MS = 2600;
const UI: Record<string, Text> = {
  close: { es: 'Cerrar', en: 'Close' },
  voice: { es: 'Voz', en: 'Voice' },
  prev: { es: 'Anterior', en: 'Previous' },
  next: { es: 'Siguiente', en: 'Next' },
  pause: { es: 'Pausa', en: 'Pause' },
  play: { es: 'Seguir', en: 'Play' },
  approx: { es: 'Rutas aproximadas', en: 'Approximate routes' },
  borders: { es: 'Fronteras actuales', en: 'Present-day borders' },
  done: { es: 'Clase terminada', en: 'Lesson complete' },
  keys: { es: 'Lo esencial', en: 'Key points' },
  sources: { es: 'Fuentes (Wikipedia)', en: 'Sources (Wikipedia)' },
  replay: { es: 'Repetir', en: 'Replay' },
  nextLesson: { es: 'Siguiente clase', en: 'Next lesson' },
  menu: { es: 'Temario', en: 'Course' },
  photo: { es: 'Foto', en: 'Photo' },
  think: { es: '¿Tú qué crees?', en: 'What do you think?' },
  right: { es: '¡Exacto!', en: 'Exactly!' },
  wrong: { es: 'No exactamente…', en: 'Not quite…' },
  lesson: { es: 'clase', en: 'lesson' },
  score: { es: 'Preguntas acertadas', en: 'Questions answered right' },
  perfect: { es: '¡Pleno! Lo has clavado.', en: 'Perfect score!' },
  good: { es: '¡Muy bien!', en: 'Well done!' },
  retry: { es: 'Repítela y prueba otra vez.', en: 'Replay it and try again.' },
  commons: { es: 'Ver en Wikimedia Commons', en: 'View on Wikimedia Commons' },
};

// Colores del mapa según el estilo de la clase.
const STYLES = {
  slate: { ocean: '#0b3a66', land: '#2b3f57', border: '#0a1626', grid: 'rgba(186, 230, 253, 0.10)' },
  parchment: { ocean: '#8fb3bd', land: '#e7d3a4', border: '#8a6a3c', grid: 'rgba(120, 85, 40, 0.18)' },
  night: { ocean: '#020617', land: '#1e293b', border: '#475569', grid: 'rgba(148, 163, 184, 0.08)' },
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

/** Duración de una escena según lo que hay que leer (unas 2,4 palabras por segundo). */
const sceneMs = (s: LessonScene, lang: Lang) => Math.max(7000, tr(s.text, lang).split(/\s+/).length * 420 + 1500);

/** Valor que se anima suavemente hacia su objetivo (para el contador de años). */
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
      const val = log && start > 0 && target > 0 ? Math.exp(Math.log(start) + (Math.log(target) - Math.log(start)) * k) : start + (target - start) * k;
      from.current = val;
      setV(val);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, log, ms]);
  return v;
}

/** Cifra grande que cuenta desde cero. */
/** Lluvia de confeti (CSS) para un pleno en las preguntas. */
const CONFETTI = ['#fbbf24', '#f87171', '#34d399', '#60a5fa', '#a78bfa', '#f472b6'];
const Confetti: React.FC = () => (
  <div className="pointer-events-none absolute inset-0" aria-hidden>
    {Array.from({ length: 28 }, (_, i) => (
      <span
        key={i}
        className="lesson-confetti"
        style={{ left: `${(i * 37) % 100}%`, background: CONFETTI[i % CONFETTI.length], animationDelay: `${(i % 7) * 0.12}s`, ['--dx' as string]: `${((i * 53) % 60) - 30}px` }}
      />
    ))}
  </div>
);

const Stat: React.FC<{ value: number; unit: string; label: string; lang: Lang }> = ({ value, unit, label, lang }) => {
  const [v, setV] = useState(0);
  useEffect(() => {
    const t0 = performance.now() + 700;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.max(0, Math.min(1, (t - t0) / 1800));
      setV(value * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  const shown = Number.isInteger(value) ? fmtNum(v, lang) : v.toFixed(1).replace('.', lang === 'es' ? ',' : '.');
  return (
    <div className="mt-2 flex items-baseline gap-2 rounded-xl bg-white/5 px-3 py-1.5">
      <span className="text-2xl font-black tabular-nums text-amber-300">{shown}</span>
      {unit && <span className="text-sm font-bold text-amber-200">{unit}</span>}
      <span className="ml-1 text-xs leading-tight text-slate-300">{label}</span>
    </div>
  );
};

interface Props {
  map: maplibregl.Map;
  lesson: Lesson;
  onClose: () => void;
  onDone?: () => void;
  next?: { title: Text; open: () => void };
}


/** ¿El punto está en la cara visible del globo? (a menos de ~85° del centro de la vista). */
/** Mascota de cada curso (se puede cambiar tocándola; se guarda en el móvil). */
const COURSE_MASCOT: Record<string, MascotSpecies> = { mundo: 'guacamayo', ciencia: 'pinguino', guerras: 'rinoceronte' };
const mascotKey = (course: string) => `historia-mascota-${course}`;
function savedMascot(course: string): MascotSpecies {
  const v = localStorage.getItem(mascotKey(course));
  return MASCOTS.some((m) => m.id === v) ? (v as MascotSpecies) : COURSE_MASCOT[course] ?? 'guacamayo';
}
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function onNearSide(map: maplibregl.Map, [lon, lat]: [number, number]) {
  const c = map.getCenter();
  const r = Math.PI / 180;
  const cos = Math.sin(lat * r) * Math.sin(c.lat * r) + Math.cos(lat * r) * Math.cos(c.lat * r) * Math.cos((lon - c.lng) * r);
  return cos > Math.cos(85 * r);
}

export const LessonPlayer: React.FC<Props> = ({ map, lesson, onClose, onDone, next }) => {
  const lang = useLang();
  const [idx, setIdx] = useState(0);
  const [ended, setEnded] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [sound, setSound] = useState(() => localStorage.getItem('historia-voz') !== 'no');
  const [elapsed, setElapsed] = useState(0);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const speakingRef = useRef(false);
  const scene = lesson.scenes[idx];
  const total = lesson.scenes.length;
  const [picked, setPicked] = useState<number | null>(null);
  const [zoomPhoto, setZoomPhoto] = useState(false);
  // Respuestas de la clase: índice de escena → acertada o no (para la nota final).
  const [answers, setAnswers] = useState<Record<number, boolean>>({});
  const asked = lesson.scenes.filter((x) => x.ask).length;
  const okCount = Object.values(answers).filter(Boolean).length;
  const baseMs = sceneMs(scene, lang);
  const revealMs = scene.ask ? Math.max(5000, tr(scene.ask.reveal, lang).split(/\s+/).length * 420 + 1500) : 0;
  const ms = baseMs + (picked != null ? revealMs : 0);
  // Con pregunta, la escena espera a que elijas.
  const holding = !!scene.ask && picked == null;
  const place = useMemo(() => lessonPlace(lesson.id), [lesson.id]);
  const courseId = place?.course.id ?? 'mundo';
  const [species, setSpecies] = useState<MascotSpecies>(() => savedMascot(courseId));
  const [mascotName, setMascotName] = useState(false);
  const calm = useMemo(reducedMotion, []);
  // Intro de cine: bandas negras, título y mascota. La clase arranca al acabar (o al tocar).
  const [intro, setIntro] = useState(true);
  useEffect(() => {
    if (!intro) return;
    const t = setTimeout(() => setIntro(false), calm ? 2200 : 4600);
    return () => clearTimeout(t);
  }, [intro, calm]);
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const play = (k: keyof typeof sfx) => soundRef.current && sfx[k]();
  useEffect(() => {
    if (intro) play('intro');
  }, [intro]);
  const nextMascot = () => {
    const i = MASCOTS.findIndex((m) => m.id === species);
    const n = MASCOTS[(i + 1) % MASCOTS.length].id;
    localStorage.setItem(mascotKey(courseId), n);
    setSpecies(n);
    setMascotName(true);
  };
  useEffect(() => {
    if (!mascotName) return;
    const t = setTimeout(() => setMascotName(false), 1600);
    return () => clearTimeout(t);
  }, [mascotName, species]);

  // ---------- Capas del mapa (se crean al abrir la clase y se borran al cerrarla) ----------
  useEffect(() => {
    document.body.classList.add('lesson-open');
    if (!map.hasImage('lesson-head')) map.addImage('lesson-head', arrowHeadImage(), { sdf: true, pixelRatio: 2 });
    const empty: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
    map.addSource('lesson-arrows', { type: 'geojson', data: empty });
    map.addSource('lesson-heads', { type: 'geojson', data: empty });
    const before = map.getLayer('countries-border') ? 'countries-border' : undefined;
    map.addLayer(
      {
        id: 'lesson-highlight',
        type: 'fill',
        source: 'countries',
        filter: ['in', ['get', 'countryId'], ['literal', []]],
        paint: { 'fill-color': '#f59e0b', 'fill-opacity': 0.85, 'fill-opacity-transition': { duration: 900 } },
      },
      before,
    );
    map.addLayer({
      id: 'lesson-arrows-glow',
      type: 'line',
      source: 'lesson-arrows',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'color'], 'line-width': 11, 'line-blur': 7, 'line-opacity': ['*', 0.45, ['get', 'o']] },
    });
    map.addLayer({
      id: 'lesson-arrows-line',
      type: 'line',
      source: 'lesson-arrows',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      filter: ['!=', ['get', 'dashed'], true],
      paint: { 'line-color': ['get', 'color'], 'line-width': 3.5, 'line-opacity': ['get', 'o'] },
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
      id: 'lesson-heads',
      type: 'symbol',
      source: 'lesson-heads',
      layout: {
        'icon-image': 'lesson-head',
        'icon-size': 0.75,
        'icon-rotate': ['get', 'rot'],
        'icon-rotation-alignment': 'map',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
      paint: { 'icon-color': ['get', 'color'], 'icon-opacity': ['get', 'o'] },
    });
    for (const l of POINT_LAYERS) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', 'none');
    // Mapa apagado (pizarra, pergamino o noche) para que resalten las zonas y las flechas.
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
        paint: { 'fill-color': '#f59e0b', 'fill-opacity': 0.8 },
      },
      before,
    );
    return () => {
      map.setPaintProperty('countries-fill', 'fill-color', saved.fill ?? ['get', 'atlasColor']);
      map.setPaintProperty('ocean', 'background-color', saved.ocean ?? '#0b4b83');
      map.setPaintProperty('countries-border', 'line-color', saved.border ?? '#07223e');
      map.setPaintProperty('graticule', 'line-color', saved.grid ?? 'rgba(186, 230, 253, 0.13)');
      if (map.getLayer('lesson-zones')) map.removeLayer('lesson-zones');
      document.body.classList.remove('lesson-open');
      window.speechSynthesis?.cancel();
      for (const l of ['lesson-heads', 'lesson-arrows-dash', 'lesson-arrows-line', 'lesson-arrows-glow', 'lesson-highlight']) if (map.getLayer(l)) map.removeLayer(l);
      for (const s of ['lesson-arrows', 'lesson-heads']) if (map.getSource(s)) map.removeSource(s);
      for (const l of POINT_LAYERS) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', 'visible');
    };
  }, [map, lesson.style]);

  // Curvas suavizadas de todas las flechas (se calculan una vez).
  const curves = useMemo(
    () =>
      lesson.scenes.map((s) =>
        (s.arrows ?? []).map((a) => {
          const line = smoothPath(a.path);
          return { line, acc: cumulative(line), color: a.color ?? '#fbbf24', delay: a.delay ?? 0, icon: a.icon, dashed: !!a.dashed, ms: a.ms ?? ARROW_MS };
        }),
      ),
    [lesson],
  );

  // ---------- Lo que pasa en el mapa en cada escena ----------
  useEffect(() => {
    if (ended) return;
    const s = lesson.scenes[idx];
    // Hueco fijo para el panel de abajo (crece al aparecer las frases).
    const bottom = Math.round(window.innerHeight * 0.42);
    map.flyTo({
      center: s.camera.center,
      zoom: s.camera.zoom,
      bearing: s.camera.bearing ?? 0,
      pitch: s.camera.pitch ?? 0,
      duration: s.camera.duration ?? 3200,
      padding: { top: 140, bottom, left: 20, right: 20 },
      essential: true,
    });
    // Cámara de cine: al llegar, un acercamiento lento con un leve giro mientras se cuenta la escena.
    const reducedCam = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const drift = () =>
      map.easeTo({
        zoom: s.camera.zoom + 0.18,
        bearing: (s.camera.bearing ?? 0) + (idx % 2 ? -2.5 : 2.5),
        duration: 11000,
        easing: (k) => k,
        padding: { top: 140, bottom, left: 20, right: 20 },
      });
    if (!reducedCam) map.once('moveend', drift);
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

    // Flechas de escenas anteriores (desde el último «clear»): quietas y más tenues.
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
    // Las flechas empiezan cuando la cámara casi ha llegado.
    const t0 = performance.now() + (reduced ? 0 : Math.min(1800, (s.camera.duration ?? 3200) * 0.55));
    let raf = 0;
    // Emoji que viajan en la punta de las flechas (barcos, ejércitos…).
    const riders = cur.map((c) => {
      if (!c.icon) return null;
      const el = document.createElement('div');
      el.className = 'lesson-rider';
      el.textContent = c.icon;
      el.style.opacity = '0';
      return new maplibregl.Marker({ element: el }).setLngLat(c.line[0]).addTo(map);
    });
    const frame = (t: number) => {
      let running = false;
      const lines = [...oldLines];
      const tips = [...oldHeads];
      cur.forEach((c, i) => {
        const k = reduced ? 1 : (t - t0 - c.delay) / c.ms;
        if (k < 1) running = true;
        if (k <= 0) return;
        const p = partial(c.line, c.acc, easeInOut(Math.min(1, k)));
        if (p.coords.length > 1) lines.push(feature(p.coords, c.color, 1, c.dashed));
        const rider = riders[i];
        if (rider) {
          rider.setLngLat(p.tip);
          // En el globo, un punto de la cara oculta se pintaría «a través» de la Tierra: se esconde.
          rider.getElement().style.opacity = onNearSide(map, p.tip) ? '1' : '0';
        } else tips.push(head(p.tip, p.bearing, c.color, 1));
      });
      arrows.setData({ type: 'FeatureCollection', features: lines });
      heads.setData({ type: 'FeatureCollection', features: tips });
      if (running) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // Lugares: aparecen al terminar el vuelo, con un pulso.
    const markers: maplibregl.Marker[] = [];
    const timer = window.setTimeout(() => {
      if (s.markers?.length) play('pop');
      (s.markers ?? []).forEach((m, i) => {
        // MapLibre mueve el contenedor con transform: la animación va en el hijo.
        const el = document.createElement('div');
        const inner = document.createElement('div');
        inner.className = `lesson-marker${m.kind ? ` lesson-marker-${m.kind}` : ''}`;
        inner.style.animationDelay = `${i * 250}ms`;
        inner.innerHTML = `<span class="lesson-marker-dot">${m.kind === 'battle' ? '⚔️' : m.kind === 'star' ? '★' : ''}</span><span class="lesson-marker-label"></span>`;
        (inner.lastChild as HTMLElement).textContent = tr(m.label);
        el.append(inner);
        markers.push(new maplibregl.Marker({ element: el, anchor: 'left', offset: [-7, 0] }).setLngLat(m.at).addTo(map));
      });
    }, reduced ? 0 : Math.min(2200, s.camera.duration ?? 3200));
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      markers.forEach((m) => m.remove());
      riders.forEach((r) => r?.remove());
      map.off('moveend', drift);
    };
  }, [idx, ended, lesson, curves, map]);

  // Las etiquetas de los lugares cambian de idioma sin repetir la animación.
  useEffect(() => {
    document.querySelectorAll<HTMLElement>('.lesson-marker').forEach((el, i) => {
      const m = scene.markers?.[i];
      if (m) (el.lastChild as HTMLElement).textContent = tr(m.label, lang);
    });
  }, [lang, scene]);

  // ---------- Voz ----------
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    speakingRef.current = false;
    if (!sound || !playing || ended || intro) return;
    const said = picked != null && scene.ask ? tr(scene.ask.reveal, lang) : `${tr(scene.text, lang)}${scene.ask ? ` ${tr(scene.ask.q, lang)}` : ''}`;
    const u = new SpeechSynthesisUtterance(said);
    u.lang = lang === 'es' ? 'es-ES' : 'en-GB';
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.rate = lang === 'en' ? 0.95 : 1;
    u.onend = u.onerror = () => (speakingRef.current = false);
    // Pequeña espera para que la voz no pise el inicio del vuelo.
    const t = window.setTimeout(() => {
      speakingRef.current = true;
      synth.speak(u);
    }, picked != null ? 100 : scene.card ? 1800 : 600);
    return () => {
      clearTimeout(t);
      synth.cancel();
    };
  }, [scene, lang, sound, playing, ended, picked, intro]);

  // ---------- Reloj de la escena ----------
  useEffect(() => {
    setElapsed(0);
    setPicked(null);
    if (idx > 0) play('scene');
  }, [idx]);
  useEffect(() => {
    if (ended) play(asked > 0 && okCount * 2 < asked ? 'pop' : 'fanfare');
  }, [ended]);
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
          // Con voz, se espera a que termine de hablar antes de pasar.
          if (holding) return Math.min(n, ms);
          if (n >= ms && !(sound && speakingRef.current)) {
            if (idx + 1 < total) setIdx(idx + 1);
            else {
              setEnded(true);
              onDone?.();
            }
            return 0;
          }
          return Math.min(n, ms);
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, ms, idx, total, sound, ended, onDone, holding, intro]);

  const go = useCallback(
    (d: number) => {
      setEnded(false);
      setIdx((i) => Math.max(0, Math.min(total - 1, i + d)));
      setElapsed(0);
    },
    [total],
  );

  const toggleSound = () =>
    setSound((s) => {
      localStorage.setItem('historia-voz', s ? 'no' : 'si');
      return !s;
    });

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
  // Al animar, se redondea para que los números no bailen.
  const roundShown = (v: number) => {
    const mag = 10 ** Math.max(0, Math.floor(Math.log10(Math.abs(v) || 1)) - 1);
    return Math.round(v / mag) * mag;
  };

  // Frases que van apareciendo según avanza la escena.
  const parts = sentences(tr(scene.text, lang));
  const visible = Math.min(parts.length, 1 + Math.floor((elapsed / ms) * parts.length * 1.15));

  // La mascota reacciona a lo que pasa en la escena (no dice nada propio: el texto es el de la clase).
  const mood: MascotState = ended
    ? asked > 0 && okCount * 2 < asked ? 'sad' : 'cheer'
    : picked != null
      ? picked === scene.ask!.answer ? 'cheer' : 'sad'
      : scene.ask && visible >= parts.length
        ? 'think'
        : scene.stat && elapsed > 600 && elapsed < 3200
          ? 'surprised'
          : (scene.arrows?.length || scene.markers?.length) && elapsed < 2400
            ? 'point'
            : playing && visible < parts.length
              ? 'talk'
              : 'idle';
  const mascot = (
    <button onClick={nextMascot} className="pointer-events-auto absolute bottom-full right-1 z-10 -mb-3" aria-label={MASCOTS.find((m) => m.id === species)?.name}>
      {mascotName && (
        <span className="story-fade-up absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950/90 px-2 py-0.5 text-[11px] font-bold text-white">
          {MASCOTS.find((m) => m.id === species)?.name}
        </span>
      )}
      <Mascot species={species} state={mood} size={76} flip reducedMotion={calm} />
    </button>
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-40 flex flex-col">
      <div className="lesson-vignette pointer-events-none absolute inset-0 -z-10" />
      {/* Grano de película y «corte» a negro entre escenas */}
      {!calm && <div className="film-grain pointer-events-none absolute inset-0 -z-10" />}
      {!ended && !intro && idx > 0 && !calm && <div key={`dip-${idx}`} className="film-dip pointer-events-none absolute inset-0 z-30" />}
      {/* Cabecera: progreso por escenas, título y botones */}
      <div className={`film-top pointer-events-auto relative bg-black px-3 pb-2 transition-opacity duration-700 ${intro ? 'opacity-0' : ''}`} style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 8px)' }}>
        <div className="flex gap-1">
          {lesson.scenes.map((_, i) => (
            <button key={i} onClick={() => go(i - idx)} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25" aria-label={`${i + 1}`}>
              <div className="h-full bg-amber-400" style={{ width: i < idx || ended ? '100%' : i === idx ? `${(elapsed / ms) * 100}%` : '0%' }} />
            </button>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">{place ? `${tr(place.course.title, lang)} · ${tr(UI.lesson, lang)} ${place.number}` : ''}</p>
            <h2 className="truncate text-base font-black text-white">{tr(lesson.title, lang)}</h2>
          </div>
          <button
            onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
            className="rounded-full border border-white/20 bg-slate-900/80 px-2.5 py-1.5 text-[11px] font-bold text-white"
            aria-label="Idioma / Language"
          >
            {lang === 'es' ? 'ES → EN' : 'EN → ES'}
          </button>
          <button onClick={toggleSound} className="rounded-full border border-white/20 bg-slate-900/80 p-2 text-white" aria-label={tr(UI.voice, lang)}>
            {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <button onClick={onClose} className="rounded-full border border-white/20 bg-slate-900/80 p-2 text-white" aria-label={tr(UI.close, lang)}>
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Leyenda de las zonas de color */}
      {!ended && scene.zones?.some((z) => z.label) && (
        <div key={`zones-${idx}`} className="story-fade-up flex flex-wrap gap-1.5 px-3">
          {scene.zones.filter((z) => z.label).map((z, i) => (
            <span key={i} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-950/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: z.color }} />
              {tr(z.label, lang)}
            </span>
          ))}
        </div>
      )}

      <div className="flex-1" />

      {/* Panel de la escena (tras la intro) */}
      {!ended && !intro && (
        <div ref={cardRef} className="film-bottom pointer-events-auto relative w-full bg-black" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 4px)' }}>
          <div className="relative mx-auto w-full max-w-xl px-3">
          {mascot}
          {/* Línea del tiempo, en una sola fila */}
          {target != null && shown != null && (
            <div className="flex items-center gap-3 px-1 pt-2">
              <span className="shrink-0 text-base font-black tabular-nums text-amber-300">{dateText(useAgo ? roundShown(shown) : Math.round(shown))}</span>
              <div className="relative h-1.5 flex-1 rounded-full bg-white/15">
                <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-amber-600 to-amber-300" style={{ width: `${pos(shown) * 100}%` }} />
                {lesson.scenes.map((s, i) => {
                  const d = dateOf(s);
                  return d == null ? null : (
                    <span key={i} className={`absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-950 ${i <= idx ? 'bg-amber-300' : 'bg-slate-500'}`} style={{ left: `${pos(d) * 100}%` }} />
                  );
                })}
              </div>
            </div>
          )}

          {/* Texto de la escena */}
          <div key={`${idx}-${lang}`} className="story-fade-up overflow-hidden">
            <div className="max-h-[38vh] overflow-y-auto px-2 pb-1 pt-2">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1 text-center">
                  {scene.title && <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-amber-300/80">{tr(scene.title, lang)}</p>}
                  <p className="film-sub mt-0.5 text-[17px] font-medium leading-snug text-white">
                    {parts.slice(0, visible).map((p, i) => (
                      <span key={i} className="lesson-sentence">{p} </span>
                    ))}
                  </p>
                </div>
              </div>
              {scene.stat && <Stat value={scene.stat.value} unit={tr(scene.stat.unit, lang)} label={tr(scene.stat.label, lang)} lang={lang} />}
              {scene.ask && (visible >= parts.length || picked != null) && (
                <div className="story-fade-up mt-2.5 rounded-xl border border-amber-300/30 bg-amber-400/10 p-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">{tr(UI.think, lang)}</p>
                  <p className="mt-0.5 text-sm font-semibold text-white">{tr(scene.ask.q, lang)}</p>
                  <div className="mt-2 grid gap-1.5">
                    {scene.ask.options.map((o, k) => {
                      const st = picked == null ? '' : k === scene.ask!.answer ? 'ok' : k === picked ? 'bad' : 'dim';
                      return (
                        <button
                          key={k}
                          disabled={picked != null}
                          onClick={() => { setPicked(k); play(k === scene.ask!.answer ? 'right' : 'wrong'); setAnswers((a) => (idx in a ? a : { ...a, [idx]: k === scene.ask!.answer })); }}
                          className={`rounded-lg border px-3 py-1.5 text-left text-[13px] transition-colors ${
                            st === 'ok' ? 'border-emerald-400 bg-emerald-500/25 text-white' : st === 'bad' ? 'border-rose-400 bg-rose-500/20 text-white' : st === 'dim' ? 'border-white/5 text-slate-500' : 'border-white/15 bg-slate-900/70 text-slate-100 active:bg-white/10'
                          }`}
                        >
                          {tr(o, lang)}
                        </button>
                      );
                    })}
                  </div>
                  {picked != null && (
                    <p className="story-fade-up mt-2 text-sm leading-relaxed text-slate-100">
                      <b className={picked === scene.ask.answer ? 'text-emerald-300' : 'text-rose-300'}>{tr(picked === scene.ask.answer ? UI.right : UI.wrong, lang)}</b> {tr(scene.ask.reveal, lang)}
                    </p>
                  )}
                </div>
              )}
              <p className="mt-2 truncate text-[9px] text-slate-500">
                {[scene.arrows?.length ? tr(UI.approx, lang) : '', scene.zones?.length || scene.highlight?.length ? tr(UI.borders, lang) : '', scene.photo ? `${tr(UI.photo, lang)}: ${scene.photo.author} · ${scene.photo.license}` : ''].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="flex items-center justify-between px-3">
              <button onClick={() => go(-1)} disabled={idx === 0} className="rounded-full p-2 text-slate-300 disabled:opacity-30" aria-label={tr(UI.prev, lang)}>
                <ChevronLeft size={22} />
              </button>
              <span className="text-[11px] tabular-nums text-slate-500">{idx + 1} / {total}</span>
              <button onClick={() => setPlaying((p) => !p)} className="rounded-full bg-amber-400 p-2 text-slate-950" aria-label={tr(playing ? UI.pause : UI.play, lang)}>
                {playing ? <Pause size={18} /> : <Play size={18} />}
              </button>
              <span className="w-10" />
              <button
                onClick={() => (idx + 1 < total ? go(1) : (setEnded(true), onDone?.()))}
                className="rounded-full p-2 text-slate-300"
                aria-label={tr(UI.next, lang)}
              >
                <ChevronRight size={22} />
              </button>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* Intro de cine: bandas negras, curso, título, época y mascota. Se salta tocando. */}
      {intro && (
        <div className={`film-intro pointer-events-auto absolute inset-0 z-[70] ${calm ? 'film-calm' : ''}`} onClick={() => setIntro(false)}>
          <div className="film-bar film-bar-top" />
          <div className="film-bar film-bar-bottom" />
          <div className="absolute inset-x-0 top-[30%] flex flex-col items-center px-6 text-center">
            {place && (
              <p className="film-line text-[11px] font-bold uppercase tracking-[0.3em] text-amber-300" style={{ animationDelay: '0.5s' }}>
                {tr(place.course.title, lang)} · {tr(UI.lesson, lang)} {place.number}
              </p>
            )}
            <h1 className="film-title mt-3 text-4xl font-black leading-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)]" style={{ animationDelay: '0.9s' }}>
              {tr(lesson.title, lang)}
            </h1>
            <p className="film-line mt-3 text-sm font-bold tabular-nums text-slate-200" style={{ animationDelay: '1.6s' }}>
              {useAgo ? `${agoLabel(eMax, lang)} – ${agoLabel(eMin, lang)}` : `${yearLabel(eMin, lang)} – ${yearLabel(eMax, lang)}`}
            </p>
          </div>
          <div className="film-mascot absolute inset-x-0 bottom-[14%] flex justify-center" style={{ animationDelay: '1.9s' }}>
            <Mascot species={species} state="cheer" size={120} reducedMotion={calm} />
          </div>
        </div>
      )}

      {/* Rótulo de cine al empezar la escena (encima de todo, en la parte del mapa), con bandas negras */}
      {/* Rótulo de capítulo en cada escena con título (como los capítulos de un documental) */}
      {!ended && !intro && !scene.card && scene.title && (
        <div key={`chap-${idx}-${lang}`} className="film-chapter pointer-events-none absolute inset-x-0 top-[24%] z-50 flex flex-col items-center px-6 text-center">
          <p className="text-[10px] font-black uppercase tracking-[0.4em] text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            {lang === 'es' ? 'Capítulo' : 'Chapter'} {idx + 1}
          </p>
          <p className="film-chapter-title mt-1 text-[28px] font-black leading-tight text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)]">{tr(scene.title, lang)}</p>
        </div>
      )}
      {!ended && !intro && scene.card && (
        <div key={`card-${idx}-${lang}`} className="lesson-card pointer-events-none absolute inset-x-0 top-[22%] z-50 flex justify-center px-6">
          <p className="rounded-2xl bg-slate-950/70 px-5 py-3 text-center text-3xl font-black uppercase tracking-wide text-white shadow-2xl backdrop-blur-sm">{tr(scene.card, lang)}</p>
        </div>
      )}

      {/* Foto de la escena como una polaroid que entra y sale, como en un documental */}
      {!ended && !zoomPhoto && scene.photo && (
        <div
          key={`pol-${idx}`}
          className="lesson-polaroid pointer-events-auto absolute right-3 top-[12%] z-40 w-[44%] max-w-[250px]"
          style={{ animationDelay: scene.card || scene.title ? '2.6s' : '0.8s' }}
          onClick={() => { setZoomPhoto(true); setPlaying(false); }}
          role="button"
          aria-label={tr(UI.photo, lang)}
        >
          <div className="rotate-[2.5deg] rounded-sm bg-[#fbf7ee] p-1.5 pb-6 shadow-[0_18px_40px_rgba(0,0,0,0.55)]">
            <div className="aspect-[4/3] overflow-hidden bg-slate-300">
              <img
                src={scene.photo.thumb}
                alt=""
                className="story-kenburns-1 h-full w-full object-cover"
                onError={(e) => ((e.target as HTMLElement).closest('.lesson-polaroid') as HTMLElement).style.display = 'none'}
              />
            </div>
          </div>
        </div>
      )}

      {/* Foto a pantalla completa */}
      {zoomPhoto && scene.photo && (
        <div className="pointer-events-auto absolute inset-0 z-[60] flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-sm" onClick={() => { setZoomPhoto(false); setPlaying(true); }}>
          <img src={scene.photo.thumb} alt="" className="story-fade-up max-h-[70vh] w-full max-w-3xl rounded-lg object-contain shadow-2xl" />
          {scene.title && <p className="mt-3 text-center text-sm font-bold text-white">{tr(scene.title, lang)}</p>}
          <p className="mt-1 text-center text-[11px] text-slate-400">{scene.photo.author} · {scene.photo.license}</p>
          <a href={scene.photo.pageUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="mt-2 text-xs font-bold text-amber-300 underline">{tr(UI.commons, lang)}</a>
          <button className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white" aria-label={tr(UI.close, lang)} style={{ marginTop: 'env(safe-area-inset-top, 0px)' }}>
            <X size={20} />
          </button>
        </div>
      )}

      {ended && (
        <div className="pointer-events-auto relative mx-auto w-full max-w-xl px-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 10px)' }}>
          {mascot}
          <div className="max-h-[75vh] overflow-y-auto">
          <div className="story-fade-up rounded-2xl border border-white/10 bg-slate-950/90 p-4 shadow-2xl backdrop-blur-md">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">{tr(UI.done, lang)}</p>
            <h3 className="mt-0.5 text-lg font-black text-white">{tr(lesson.title, lang)}</h3>
            {asked > 0 && (
              <div className="relative mt-3 overflow-hidden rounded-xl border border-amber-300/25 bg-amber-400/10 p-3">
                {okCount === asked && <Confetti />}
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">{tr(UI.score, lang)}</p>
                <div className="mt-1 flex items-center gap-3">
                  <span className="text-3xl font-black tabular-nums text-white">{okCount}<span className="text-lg text-slate-400">/{asked}</span></span>
                  <span className="flex gap-0.5 text-xl" aria-hidden>
                    {Array.from({ length: asked }, (_, i) => (
                      <span key={i} className="lesson-star" style={{ animationDelay: `${0.25 + i * 0.18}s`, filter: i < okCount ? 'none' : 'grayscale(1) opacity(0.35)' }}>⭐</span>
                    ))}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-300">{tr(okCount === asked ? UI.perfect : okCount * 2 >= asked ? UI.good : UI.retry, lang)}</p>
              </div>
            )}
            {lesson.summary && (
              <>
                <p className="mt-3 text-xs font-bold text-slate-400">{tr(UI.keys, lang)}</p>
                <ul className="mt-1 space-y-1.5 text-sm text-slate-200">
                  {lesson.summary[lang].map((k, i) => (
                    <li key={i} className="flex gap-2"><span className="text-amber-400">•</span><span>{k}</span></li>
                  ))}
                </ul>
              </>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => { setEnded(false); setIdx(0); setElapsed(0); setPlaying(true); setAnswers({}); }} className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-2 text-xs font-bold text-slate-100">
                <RotateCcw size={14} /> {tr(UI.replay, lang)}
              </button>
              <button onClick={onClose} className="rounded-full border border-white/15 px-3 py-2 text-xs font-bold text-slate-100">{tr(UI.menu, lang)}</button>
              {next && (
                <button onClick={next.open} className="rounded-full bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950">
                  {tr(UI.nextLesson, lang)}: {tr(next.title, lang)}
                </button>
              )}
            </div>
            <details className="mt-4 text-xs text-slate-400">
              <summary className="cursor-pointer font-bold">{tr(UI.sources, lang)}</summary>
              <ul className="mt-1 space-y-0.5">
                {lesson.sources.map((s) => (
                  <li key={s.url}>
                    <a className="underline" href={s.rev ? `${s.url}?oldid=${s.rev}` : s.url} target="_blank" rel="noreferrer">
                      {s.title} ({s.lang})
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-1">CC BY-SA 4.0 · {fmtNum(lesson.scenes.length, lang)} {lang === 'es' ? 'escenas' : 'scenes'}</p>
            </details>
          </div>
          </div>
        </div>
      )}
    </div>
  );
};
