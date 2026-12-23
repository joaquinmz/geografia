import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { SATELLITE_ENABLED } from '../../lib/satellite';
import { countryName, useLang, type Lang } from '../../lib/i18n';
import { yearLabel as labelOf } from './lessons/format';
import { CATEGORY_META } from './icons';
import { PointQuiz } from './PointQuiz';
import { COUNTRY_BY_ID, distanceKm } from './quiz';
import type { HistoryDetail, HistoryPoint } from './types';

// «Historia animada» de un lugar, hecha solo con código: el mapa vuela hasta el sitio, una línea
// del tiempo viaja hasta su fecha, el texto aparece frase a frase sobre la foto (con la voz del
// móvil si quieres) y al final hay lugares cercanos para seguir y un quiz.

type SceneId = 'intro' | 'time' | 'text' | 'near' | 'quiz';
interface Scene { id: SceneId; ms: number; index?: number }

const NOW = new Date().getFullYear();

// Escala de la línea del tiempo por tramos: la Antigüedad comprimida y los últimos siglos amplios.
const STOPS: [number, number][] = [[-3000, 0], [0, 0.22], [1000, 0.42], [1500, 0.6], [1800, 0.8], [NOW, 1]];
function timeX(y: number) {
  const v = Math.max(-3000, Math.min(NOW, y));
  for (let i = 1; i < STOPS.length; i++) {
    const [y0, x0] = STOPS[i - 1];
    const [y1, x1] = STOPS[i];
    if (v <= y1) return x0 + ((v - y0) / (y1 - y0)) * (x1 - x0);
  }
  return 1;
}

function countryOf(p: HistoryPoint) {
  const c = p.k ? COUNTRY_BY_ID.get(p.k) : undefined;
  return c && countryName(c.name, c.iso2);
}

function sentencesOf(text: string) {
  return text.split(/(?<=[.!?…])\s+(?=[A-ZÁÉÍÓÚÑ¿¡«"])/).filter((s) => s.trim().length > 0).slice(0, 5);
}

function speak(text: string, on: boolean, lang: Lang) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  if (!on || !text) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === 'es' ? 'es-ES' : 'en-GB';
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith(lang));
  if (voice) u.voice = voice;
  u.rate = 1.02;
  window.speechSynthesis.speak(u);
}

interface StoryPlayerProps {
  map: maplibregl.Map;
  point: HistoryPoint;
  detail: HistoryDetail;
  points: HistoryPoint[];
  onClose: () => void;
  onOpen: (p: HistoryPoint) => void;
}

export const StoryPlayer: React.FC<StoryPlayerProps> = ({ map, point, detail, points, onClose, onOpen }) => {
  const lang = useLang();
  const es = lang === 'es';
  const yearLabel = (y: number) => labelOf(y, lang);
  // Sin artículo en inglés el texto sigue en español, y la voz con él.
  const textLang: Lang = es || detail.lang === 'en' ? lang : 'es';
  const meta = CATEGORY_META[point.c];
  const sentences = useMemo(() => sentencesOf(detail.summary), [detail.summary]);
  const near = useMemo(
    () =>
      points
        .filter((p) => p.id !== point.id)
        .map((p) => ({ p, d: distanceKm(point.lat, point.lon, p.lat, p.lon) }))
        .filter((x) => x.d < 400)
        .sort((a, b) => a.d - b.d)
        .slice(0, 3),
    [points, point],
  );
  // Otros lugares importantes de la misma época (para situarse en el tiempo).
  const sameEra = useMemo(() => {
    if (point.y0 == null) return [];
    const y = point.y0;
    const window_ = y < 0 ? 300 : y < 1500 ? 80 : 25;
    return points
      .filter((p) => p.id !== point.id && p.r <= 2 && p.y0 != null && Math.abs(p.y0 - y) <= window_)
      .sort((a, b) => Math.abs(a.y0! - y) - Math.abs(b.y0! - y))
      .slice(0, 3);
  }, [points, point]);

  const scenes = useMemo<Scene[]>(() => {
    const s: Scene[] = [{ id: 'intro', ms: 6000 }];
    if (point.y0 != null) s.push({ id: 'time', ms: 7000 });
    sentences.forEach((t, i) => s.push({ id: 'text', ms: Math.max(4500, t.length * 65), index: i }));
    if (near.length) s.push({ id: 'near', ms: 8000 });
    s.push({ id: 'quiz', ms: 0 });
    return s;
  }, [point, sentences, near]);

  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [sound, setSound] = useState(() => localStorage.getItem('historia-voz') !== 'no');
  const [elapsed, setElapsed] = useState(0);
  const scene = scenes[Math.min(idx, scenes.length - 1)];

  // Reloj de la escena: avanza solo, se para con pausa y en el quiz.
  const last = useRef(performance.now());
  useEffect(() => {
    let raf = 0;
    last.current = performance.now();
    const tick = (t: number) => {
      const dt = t - last.current;
      last.current = t;
      if (playing && scene.ms > 0) {
        setElapsed((e) => {
          const n = e + dt;
          if (n >= scene.ms) {
            setIdx((i) => Math.min(i + 1, scenes.length - 1));
            return 0;
          }
          return n;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, scene, scenes.length]);

  const go = useCallback((d: number) => {
    setElapsed(0);
    setIdx((i) => Math.max(0, Math.min(scenes.length - 1, i + d)));
  }, [scenes.length]);

  // Lo que hace el mapa y la voz en cada escena.
  const markers = useRef<maplibregl.Marker[]>([]);
  // Refs para que cambiar la voz o volver a pintar no repita el vuelo del mapa.
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;
  useEffect(() => {
    const sound = soundRef.current;
    markers.current.forEach((m) => m.remove());
    markers.current = [];
    const sea = point.t === 'naval' || point.t === 'barco';
    if (scene.id === 'intro') {
      map.flyTo({ center: [point.lon, point.lat], zoom: 2.4, duration: 2200, essential: true });
      const t = setTimeout(() => map.flyTo({ center: [point.lon, point.lat], zoom: sea ? 5 : SATELLITE_ENABLED ? 15 : 6, duration: 3500, essential: true }), 2300);
      const country = countryOf(point);
      speak(`${detail.name}${country ? `, ${country}` : ''}${detail.date ? `. ${detail.date}` : ''}.`, sound, textLang);
      return () => clearTimeout(t);
    }
    if (scene.id === 'time' && point.y0 != null) speak(point.y0 < NOW - 1 ? (es ? `Hace ${(NOW - point.y0).toLocaleString('es-ES')} años.` : `${(NOW - point.y0).toLocaleString('en-US')} years ago.`) : '', sound, lang);
    if (scene.id === 'text') speak(sentences[scene.index ?? 0], sound, textLang);
    if (scene.id === 'near') {
      const b = new maplibregl.LngLatBounds([point.lon, point.lat], [point.lon, point.lat]);
      for (const { p } of near) {
        b.extend([p.lon, p.lat]);
        const el = document.createElement('button');
        el.className = 'story-near-marker';
        el.textContent = p.n;
        el.onclick = () => onOpenRef.current(p);
        markers.current.push(new maplibregl.Marker({ element: el }).setLngLat([p.lon, p.lat]).addTo(map));
      }
      map.fitBounds(b, { padding: { top: 140, bottom: 300, left: 60, right: 60 }, maxZoom: 9, duration: 1800 });
      speak(es ? 'Cerca de aquí puedes visitar otros lugares.' : 'There are more places to visit nearby.', sound, lang);
    }
    if (scene.id === 'quiz') speak(es ? '¿Te acuerdas?' : 'Do you remember?', sound, lang);
  }, [scene, map, point, detail, sentences, near]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => () => {
    markers.current.forEach((m) => m.remove());
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  const toggleSound = () => {
    setSound((s) => {
      localStorage.setItem('historia-voz', s ? 'no' : 'si');
      if (s && 'speechSynthesis' in window) window.speechSynthesis.cancel();
      return !s;
    });
  };

  const progress = (i: number) => (i < idx ? 1 : i > idx ? 0 : scene.ms ? Math.min(1, elapsed / scene.ms) : 1);
  const timeP = scene.id === 'time' ? Math.min(1, elapsed / 2500) : 0;
  const shownYear = point.y0 != null ? Math.round(NOW + (point.y0 - NOW) * (1 - Math.pow(1 - timeP, 3))) : NOW;

  return (
    <div className="absolute inset-0 z-40 flex flex-col text-white" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 56px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      {/* Barras de progreso y controles, como las historias de las redes sociales */}
      <div className="relative z-10 bg-gradient-to-b from-black/70 to-transparent px-3 pb-6 pt-2">
        <div className="flex gap-1">
          {scenes.map((s, i) => (
            <div key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
              <div className="h-full bg-white" style={{ width: `${progress(i) * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ background: meta?.color }}>
            {es ? meta?.label : meta?.labelEn}
          </span>
          <span className="flex-1 truncate font-serif text-sm font-bold">{detail.name}</span>
          <button onClick={toggleSound} aria-label={sound ? (es ? 'Silenciar voz' : 'Mute voice') : es ? 'Activar voz' : 'Enable voice'} className="rounded-full bg-white/10 p-1.5">
            {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? (es ? 'Pausa' : 'Pause') : es ? 'Reanudar' : 'Resume'} className="rounded-full bg-white/10 p-1.5">
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button onClick={onClose} aria-label={es ? 'Cerrar historia' : 'Close story'} className="rounded-full bg-white/10 p-1.5">
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Zonas laterales para pasar de escena tocando, como en las historias */}
      <div className="relative flex-1">
        {scene.id !== 'quiz' && scene.id !== 'near' && (
          <>
            <button aria-label={es ? 'Anterior' : 'Previous'} onClick={() => go(-1)} className="absolute inset-y-0 left-0 w-1/4" />
            <button aria-label={es ? 'Siguiente' : 'Next'} onClick={() => go(1)} className="absolute inset-y-0 right-0 w-1/4" />
          </>
        )}
      </div>

      <div className="relative z-10 bg-gradient-to-t from-black/85 via-black/60 to-transparent px-4 pb-5 pt-10">
        {scene.id === 'intro' && (
          <div key="intro" className="story-fade-up">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-300">{countryOf(point) ?? ''}</p>
            <h2 className="font-serif text-3xl font-bold leading-tight drop-shadow">{detail.name}</h2>
            {detail.date && <p className="mt-1 text-lg text-amber-300">{detail.date}</p>}
          </div>
        )}

        {scene.id === 'time' && point.y0 != null && (
          <div key="time" className="story-fade-up">
            <p className="font-serif text-5xl font-bold tabular-nums text-amber-300">{yearLabel(shownYear)}</p>
            <p className="text-sm text-slate-200">
              {point.y0 < NOW - 1
                ? es
                  ? `Hace ${(NOW - point.y0).toLocaleString('es-ES')} años`
                  : `${(NOW - point.y0).toLocaleString('en-US')} years ago`
                : es
                  ? 'Este mismo año'
                  : 'This very year'}
            </p>
            <div className="relative mt-4 h-11">
              <div className="absolute inset-x-0 top-3 h-1 rounded-full bg-white/25" />
              {[-3000, 0, 1000, 1500, 1800, NOW].map((y) => (
                <span key={y} className="absolute top-6 -translate-x-1/2 text-xs text-slate-400 tabular-nums" style={{ left: `${timeX(y) * 100}%` }}>
                  {y === NOW ? (es ? 'hoy' : 'today') : yearLabel(y || 1)}
                </span>
              ))}
              <span className="absolute top-1.5 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white shadow-lg" style={{ left: `${timeX(shownYear) * 100}%`, background: meta?.color }} />
            </div>
            {sameEra.length > 0 && timeP >= 1 && (
              <div className="story-fade-up mt-3">
                <p className="text-xs uppercase tracking-wide text-slate-400">{es ? 'En la misma época' : 'In the same era'}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {sameEra.map((p) => (
                    <button key={p.id} onClick={() => onOpen(p)} className="rounded-full bg-white/10 px-2.5 py-1 text-xs active:bg-white/20">
                      {p.n} · {yearLabel(p.y0!)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {scene.id === 'text' && (
          <div key={`text-${scene.index}`}>
            {detail.photo && (
              <div className="mb-3 h-44 overflow-hidden rounded-2xl shadow-2xl">
                <img src={detail.photo.thumb} alt="" className={`story-kenburns-${(scene.index ?? 0) % 2} h-full w-full object-cover`} />
              </div>
            )}
            <p className="story-fade-up text-[17px] font-medium leading-snug drop-shadow">{sentences[scene.index ?? 0]}</p>
            {detail.photo && <p className="mt-2 truncate text-xs text-slate-400">{es ? 'Foto' : 'Photo'}: {detail.photo.author} · {detail.photo.license} · Wikimedia Commons</p>}
          </div>
        )}

        {scene.id === 'near' && (
          <div key="near" className="story-fade-up">
            <p className="font-serif text-lg font-bold">{es ? 'Cerca de aquí' : 'Nearby places'}</p>
            <div className="mt-2 space-y-1.5">
              {near.map(({ p, d }) => (
                <button key={p.id} onClick={() => onOpen(p)} className="flex w-full items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-left transition hover:bg-white/15">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_META[p.c]?.color }} />
                  <span className="flex-1 text-sm">{p.n}</span>
                  <span className="text-xs text-slate-300 tabular-nums">{Math.round(d)} km</span>
                </button>
              ))}
            </div>
            <button onClick={() => go(1)} className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl border border-white/20 py-2 text-sm font-semibold">
              {es ? 'Ir a la pregunta' : 'Go to quiz'} <ChevronRight size={16} />
            </button>
          </div>
        )}

        {scene.id === 'quiz' && (
          <div key="quiz" className="story-fade-up space-y-3">
            <PointQuiz point={point} compact />
            <div className="flex gap-2">
              <button onClick={() => { setElapsed(0); setIdx(0); }} className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-white/20 py-2.5 text-sm font-semibold">
                <ChevronLeft size={16} /> {es ? 'Ver otra vez' : 'Watch again'}
              </button>
              <button onClick={onClose} className="flex-1 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-slate-950">
                {es ? 'Volver al mapa' : 'Back to map'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
