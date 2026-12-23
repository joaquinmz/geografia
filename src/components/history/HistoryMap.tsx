import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  Atom,
  BookOpen,
  Compass,
  Flame,
  Gamepad2,
  Globe2,
  GraduationCap,
  Hourglass,
  Landmark,
  Loader2,
  Map as MapIcon,
  Play,
  Star,
  Swords,
  Zap,
} from 'lucide-react';
import { getCountriesGeoJSON, getGraticuleGeoJSON } from '../../lib/geoUtils';
import { SATELLITE_ATTRIBUTION, SATELLITE_ENABLED, satelliteSource } from '../../lib/satellite';
import { CATEGORY_META, ICON_PIXEL_RATIO, iconKey, renderIcon } from './icons';
import { loadDetail, loadIndex } from './data';
import { LayerPanel } from './LayerPanel';
import { PointSheet } from './PointSheet';
import { StoryPlayer } from './StoryPlayer';
import { WhereGame } from './WhereGame';
import { saveProgress } from './quiz';
import { PhotoPins } from './PhotoPins';
import { TimeTravel, eventWindow } from './TimeTravel';
import { LessonsMenu } from './lessons/LessonsMenu';
import { LessonPlayer } from './lessons/LessonPlayer';
import { COURSES, lessonPlace } from './lessons/curriculum';
import { lessonCover, loadDone, loadLesson, loadReady, markDone } from './lessons/data';
import { loadFilm, loadFilms, type Film } from './lessons/film';
import { FilmPlayer } from './lessons/FilmPlayer';
import type { Lesson } from './lessons/types';
import { tr, useLang } from '../../lib/i18n';
import type { HistoryDetail, HistoryPoint } from './types';
import { MascotCoach } from './lessons/MascotCoach';
import type { MascotSpecies } from './lessons/Mascot';
import {
  loadFavoriteMascot,
  loadHistoryProgress,
  recordLessonResult,
  saveFavoriteMascot,
  type HistoryProgress,
} from './lessons/progress';
import { pickHubGreeting } from './lessons/mascotVoice';

// Zoom mínimo según la importancia: lejos, pocos puntos; cerca, todos.
const RANK_MINZOOM: Record<number, number> = { 1: 0, 2: 3, 3: 5, 4: 7 };
const POINT_LAYERS = [1, 2, 3, 4].map((r) => `history-points-r${r}`);
const STORAGE_KEY = 'historia-capas';

function loadActive(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (Array.isArray(saved)) return saved.filter((c) => c in CATEGORY_META);
  } catch {
    /* sin preferencias guardadas */
  }
  return Object.keys(CATEGORY_META);
}

const categoryFilter = (active: string[]): maplibregl.ExpressionSpecification => [
  'in',
  ['get', 'c'],
  ['literal', active],
];

// Lo que dura (monumentos, obras) se ve desde que existe; los hechos, solo en su época.
const LASTING = ['monumentos', 'ingenieria'];
const timeFilter = (year: number | null): maplibregl.ExpressionSpecification =>
  year == null
    ? ['literal', true]
    : [
        'all',
        ['has', 'y0'],
        ['<=', ['get', 'y0'], year],
        ['any', ['in', ['get', 'c'], ['literal', LASTING]], ['>=', ['get', 'y0'], year - eventWindow(year)]],
      ];
const inTime = (p: HistoryPoint, year: number | null) =>
  year == null || (p.y0 != null && p.y0 <= year && (LASTING.includes(p.c) || p.y0 >= year - eventWindow(year)));

const COURSE_ICONS: Record<string, React.ReactNode> = {
  espana: <Landmark size={16} aria-hidden="true" />,
  guerras: <Swords size={16} aria-hidden="true" />,
  regiones: <Compass size={16} aria-hidden="true" />,
  mundo: <Globe2 size={16} aria-hidden="true" />,
  ciencia: <Atom size={16} aria-hidden="true" />,
  atlas: <BookOpen size={16} aria-hidden="true" />,
};

/** Mapa de la sección Historia: hub protagonista de Clases sobre el globo 3D vivo con miles de lugares. */
const HistoryMap: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const countries = useMemo(() => getCountriesGeoJSON(), []);
  const graticule = useMemo(() => getGraticuleGeoJSON(), []);

  const [points, setPoints] = useState<HistoryPoint[]>([]);
  const [loadingPoints, setLoadingPoints] = useState(true);
  const [active, setActive] = useState<string[]>(loadActive);
  const [panelOpen, setPanelOpen] = useState(false);
  const [selected, setSelected] = useState<HistoryPoint | null>(null);
  const [detail, setDetail] = useState<HistoryDetail | null | undefined>(undefined);
  const [mapReady, setMapReady] = useState(false);
  const [story, setStory] = useState(false);
  const [game, setGame] = useState(false);
  const [zoom, setZoom] = useState(1.6);
  const lang = useLang();
  const [timeYear, setTimeYear] = useState<number | null>(null);

  // Clases: hub grande abierto al entrar, temario completo, clase en curso, progreso y mascota.
  const [lessonsHubOpen, setLessonsHubOpen] = useState(true);
  const [menu, setMenu] = useState(false);
  const [menuCourseId, setMenuCourseId] = useState<string | undefined>(undefined);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [film, setFilm] = useState<Film | null>(null);
  const [ready, setReady] = useState<string[]>([]);
  const [done, setDone] = useState<string[]>(loadDone);
  const [progress, setProgress] = useState<HistoryProgress>(loadHistoryProgress);
  const [mascot, setMascot] = useState<MascotSpecies>(() => loadFavoriteMascot('guacamayo'));

  const handleChangeMascot = useCallback((next: MascotSpecies) => {
    saveFavoriteMascot(next);
    setMascot(next);
  }, []);

  const openLesson = useCallback(async (id: string) => {
    const [l, f] = await Promise.all([loadLesson(id), loadFilm(id)]);
    if (!l) return;
    setFilm(f);
    setSelected(null);
    setPanelOpen(false);
    setMenu(false);
    setLessonsHubOpen(false);
    setLesson(l);
  }, []);

  const openMenuForCourse = useCallback((courseId?: string) => {
    setSelected(null);
    setPanelOpen(false);
    setTimeYear(null);
    setMenuCourseId(courseId);
    setMenu(true);
  }, []);

  useEffect(() => {
    void Promise.all([loadReady(), loadFilms()]).then(([r]) => setReady(r));
  }, []);

  const pointsById = useMemo(() => new Map(points.map((p) => [p.id, p])), [points]);
  const pointsByIdRef = useRef(pointsById);
  const gameRef = useRef(game);
  gameRef.current = game;
  const storyRef = useRef(story);
  storyRef.current = story;
  const lessonRef = useRef(false);
  pointsByIdRef.current = pointsById;
  lessonRef.current = lesson != null || menu;

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of points) c[p.c] = (c[p.c] ?? 0) + 1;
    return c;
  }, [points]);

  useEffect(() => {
    let cancelled = false;
    setLoadingPoints(true);
    loadIndex()
      .then((list) => {
        if (!cancelled) setPoints(list);
      })
      .finally(() => {
        if (!cancelled) setLoadingPoints(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      attributionControl: false,
      center: [10, 40],
      zoom: 1.6,
      minZoom: 0.7,
      maxZoom: SATELLITE_ENABLED ? 18 : 12,
      dragRotate: false,
      style: {
        version: 8,
        projection: { type: 'globe' },
        sky: {
          'sky-color': '#0b1d3a',
          'horizon-color': '#7dd3fc',
          'fog-color': '#0b4b83',
          'sky-horizon-blend': 0.6,
          'horizon-fog-blend': 0.6,
          'fog-ground-blend': 0.9,
          'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 8, 0],
        },
        sources: {
          graticule: { type: 'geojson', data: graticule },
          countries: { type: 'geojson', data: countries, tolerance: 0.1, buffer: 128, maxzoom: 12 },
          points: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
          ...(SATELLITE_ENABLED ? { satellite: satelliteSource } : {}),
        },
        layers: [
          { id: 'ocean', type: 'background', paint: { 'background-color': '#0b4b83' } },
          {
            id: 'graticule',
            type: 'line',
            source: 'graticule',
            paint: { 'line-color': 'rgba(186, 230, 253, 0.13)', 'line-width': 0.7 },
          },
          {
            id: 'countries-fill',
            type: 'fill',
            source: 'countries',
            paint: { 'fill-color': ['get', 'atlasColor'], 'fill-opacity': 1 },
          },
          ...(SATELLITE_ENABLED
            ? [
                {
                  id: 'satellite',
                  type: 'raster' as const,
                  source: 'satellite',
                  minzoom: 11,
                  paint: {
                    'raster-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0, 15, 1] as maplibregl.ExpressionSpecification,
                  },
                },
              ]
            : []),
          {
            id: 'countries-border',
            type: 'line',
            source: 'countries',
            paint: {
              'line-color': '#07223e',
              'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.65, 4, 1.25, 7, 1.8],
              'line-opacity': ['interpolate', ['linear'], ['zoom'], 11, 0.85, 14, 0.15],
            },
          },
          ...[4, 3, 2, 1].map((r) => ({
            id: `history-points-r${r}`,
            type: 'symbol' as const,
            source: 'points',
            minzoom: RANK_MINZOOM[r],
            filter: ['all', ['==', ['get', 'r'], r], categoryFilter(loadActive())] as maplibregl.FilterSpecification,
            layout: {
              'icon-image': ['get', 'icon'] as maplibregl.ExpressionSpecification,
              'icon-size': ['interpolate', ['linear'], ['zoom'], 1, r === 1 ? 0.75 : 0.6, 8, 0.9, 15, 1.1] as maplibregl.ExpressionSpecification,
              'icon-allow-overlap': r === 1,
              'icon-padding': 1,
            },
          })),
        ],
      },
    });
    mapRef.current = map;
    if (import.meta.env.DEV) (window as unknown as { __historyMap?: maplibregl.Map }).__historyMap = map;

    map.on('load', () => setMapReady(true));
    map.on('zoomend', () => setZoom(map.getZoom()));
    map.on('click', POINT_LAYERS, (e) => {
      if (gameRef.current || lessonRef.current) return;
      const id = e.features?.[0]?.properties?.id as string | undefined;
      const p = id ? pointsByIdRef.current.get(id) : undefined;
      if (p) {
        setLessonsHubOpen(false);
        setSelected(p);
      }
    });
    for (const layer of POINT_LAYERS) {
      map.on('mouseenter', layer, () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', layer, () => (map.getCanvas().style.cursor = ''));
    }

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [countries, graticule]);

  // Globo vivo: gira despacio cuando no hay interacción directa.
  const busyRef = useRef(false);
  busyRef.current = selected != null || panelOpen || timeYear != null;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let last = performance.now();
    let idleSince = performance.now();
    let frame = 0;
    const touch = () => (idleSince = performance.now());
    const events = ['mousedown', 'touchstart', 'wheel', 'dragstart', 'zoomstart'] as const;
    events.forEach((ev) => map.on(ev, touch));
    const step = (now: number) => {
      const dt = Math.min(now - last, 100);
      last = now;
      const busy =
        busyRef.current || gameRef.current || storyRef.current || lessonRef.current || map.isMoving() || map.getZoom() > 3;
      if (busy) idleSince = now;
      else if (now - idleSince > 3500) {
        const c = map.getCenter();
        map.setCenter([c.lng + dt * 0.0016, c.lat]);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      events.forEach((ev) => map.off(ev, touch));
    };
  }, [mapReady]);

  // Pasar los puntos al mapa.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    for (const p of points) {
      const key = iconKey(p.c, p.t);
      if (!map.hasImage(key)) map.addImage(key, renderIcon(p.c, key.split(':')[1]), { pixelRatio: ICON_PIXEL_RATIO });
    }
    (map.getSource('points') as maplibregl.GeoJSONSource).setData({
      type: 'FeatureCollection',
      features: points.map((p) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
        properties: { id: p.id, c: p.c, r: p.r, icon: iconKey(p.c, p.t), ...(p.y0 != null ? { y0: p.y0 } : {}) },
      })),
    });
  }, [points, mapReady]);

  // Capas encendidas/apagadas.
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(active));
    const map = mapRef.current;
    if (!map || !mapReady) return;
    [1, 2, 3, 4].forEach((r) =>
      map.setFilter(`history-points-r${r}`, ['all', ['==', ['get', 'r'], r], categoryFilter(active), timeFilter(timeYear)]),
    );
  }, [active, mapReady, timeYear]);

  const pinVisible = useCallback((p: HistoryPoint) => active.includes(p.c) && inTime(p, timeYear), [active, timeYear]);
  const timeShown = useMemo(
    () => (timeYear == null ? 0 : points.filter((p) => active.includes(p.c) && inTime(p, timeYear)).length),
    [points, active, timeYear],
  );

  // Durante el juego se ocultan los puntos.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    for (const l of POINT_LAYERS) map.setLayoutProperty(l, 'visibility', game ? 'none' : 'visible');
  }, [game, mapReady]);

  const activePoints = useMemo(() => points.filter((p) => active.includes(p.c)), [points, active]);

  // Ficha del punto elegido.
  useEffect(() => {
    if (!selected) return;
    saveProgress((p) => (p.seen.includes(selected.id) ? p : { ...p, seen: [...p.seen, selected.id] }));
    if (!storyRef.current)
      mapRef.current?.easeTo({
        center: [selected.lon, selected.lat],
        padding: { top: 0, left: 0, right: 0, bottom: window.innerWidth < 768 ? window.innerHeight * 0.55 : 0 },
        duration: 600,
      });
  }, [selected]);
  useEffect(() => {
    if (!selected) return;
    setDetail(undefined);
    let cancelled = false;
    void loadDetail(selected.id, lang).then((d) => !cancelled && setDetail(d));
    return () => {
      cancelled = true;
    };
  }, [selected, lang]);

  const toggleCategory = useCallback(
    (cat: string) => setActive((a) => (a.includes(cat) ? a.filter((c) => c !== cat) : [...a, cat])),
    [],
  );

  const recommended = useMemo(() => {
    const all = COURSES.flatMap((c) => c.units.flatMap((u) => u.lessons.map((l) => ({ l, c, u }))));
    return (
      all.find(({ l }) => ready.includes(l.id) && !done.includes(l.id)) ??
      all.find(({ l }) => ready.includes(l.id)) ??
      null
    );
  }, [ready, done]);

  const totalUniqueReady = ready.length;
  const totalStars = Object.values(progress.stars).reduce((a, b) => a + b, 0);
  const showChrome = !game && !story && !lesson && !menu;

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="globe-canvas-wrapper" />

      {showChrome && !lessonsHubOpen && (
        <LayerPanel
          open={panelOpen}
          onToggleOpen={() => setPanelOpen((o) => !o)}
          active={active}
          counts={counts}
          onToggle={toggleCategory}
        />
      )}

      {mapReady && loadingPoints && !lessonsHubOpen && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute inset-x-0 flex justify-center px-4"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 100px)' }}
        >
          <p className="flex items-center gap-2 rounded-full border border-white/15 bg-surface-base/90 px-3.5 py-1.5 text-xs text-slate-200 backdrop-blur-md">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" aria-hidden="true" />
            {lang === 'es' ? 'Cargando lugares históricos…' : 'Loading historical places…'}
          </p>
        </div>
      )}

      {mapReady && !loadingPoints && points.length === 0 && !lessonsHubOpen && (
        <div
          className="pointer-events-none absolute inset-x-0 flex justify-center px-4"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 100px)' }}
        >
          <p className="rounded-full border border-white/15 bg-surface-base/90 px-3.5 py-1.5 text-xs text-slate-300 backdrop-blur-md">
            {lang === 'es' ? 'No se encontraron lugares históricos' : 'No historical places found'}
          </p>
        </div>
      )}

      {/* Controles laterales cuando el usuario explora el mapa libre */}
      {showChrome && !lessonsHubOpen && (
        <div
          className="absolute left-3 z-20 flex flex-col items-start gap-2"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 52px)' }}
        >
          <button
            onClick={() => setLessonsHubOpen(true)}
            className="flex items-center gap-2 rounded-2xl border border-amber-300/50 bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-xl transition hover:bg-amber-400"
          >
            <GraduationCap size={18} aria-hidden="true" />
            <span>{lang === 'es' ? 'Clases de Historia' : 'History Lessons'}</span>
            {totalUniqueReady > 0 && (
              <span className="rounded-full bg-slate-950/15 px-2 py-0.5 text-xs tabular-nums">
                {totalUniqueReady}
              </span>
            )}
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setSelected(null);
                setPanelOpen(false);
                setTimeYear(null);
                setGame(true);
              }}
              className="flex items-center gap-1.5 rounded-full border border-white/15 bg-surface-base/90 px-3.5 py-2 text-xs font-semibold text-slate-100 shadow-lg backdrop-blur-md transition hover:bg-surface-raised"
            >
              <Gamepad2 size={14} aria-hidden="true" /> {lang === 'es' ? 'Jugar' : 'Play'}
            </button>
            <button
              onClick={() => {
                setSelected(null);
                setPanelOpen(false);
                setTimeYear((y) => (y == null ? -500 : null));
              }}
              aria-pressed={timeYear != null}
              className={`flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition ${
                timeYear != null
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-white/15 bg-surface-base/90 text-slate-100 hover:bg-surface-raised'
              }`}
            >
              <Hourglass size={14} aria-hidden="true" /> {lang === 'es' ? 'Época' : 'Era'}
            </button>
          </div>
        </div>
      )}

      {/* HUB PROTAGONISTA DE CLASES AL ENTRAR EN HISTORIA */}
      {showChrome && lessonsHubOpen && !selected && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex max-h-[88vh] flex-col justify-end p-3 sm:p-5"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 14px)' }}
        >
          <section
            aria-label={lang === 'es' ? 'Clases de Historia' : 'History Lessons'}
            className="story-fade-up pointer-events-auto mx-auto flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-surface-raised/96 shadow-2xl backdrop-blur-md"
          >
            {/* Cabecera del hub */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
                  <GraduationCap size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-serif text-xl font-bold leading-tight text-white">
                    {lang === 'es' ? 'Clases de Historia' : 'History Lessons'}
                  </h2>
                  <p className="text-xs text-slate-400 tabular-nums">
                    {totalUniqueReady} {lang === 'es' ? 'clases documentales interactivas' : 'interactive documentary lessons'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-200 tabular-nums">
                  <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  {progress.streakDays}
                </span>
                <span className="hidden items-center gap-1 rounded-full border border-sky-400/30 bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-200 tabular-nums sm:inline-flex">
                  <Zap className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  {progress.xp} XP
                </span>
                <span className="hidden items-center gap-1 rounded-full border border-white/15 bg-surface-base px-2.5 py-1 text-xs font-semibold text-slate-200 tabular-nums sm:inline-flex">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {totalStars}
                </span>
                <button
                  onClick={() => setLessonsHubOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-surface-base px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-white/30 hover:text-white"
                >
                  <MapIcon size={14} aria-hidden="true" />
                  <span>{lang === 'es' ? 'Ver mapa' : 'Map'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-4 overflow-y-auto p-4 sm:p-5">
              {/* Mascota viva interactiva */}
              <MascotCoach
                species={mascot}
                onChangeSpecies={handleChangeMascot}
                state={progress.streakDays >= 2 ? 'streak' : 'wave'}
                size={84}
                message={pickHubGreeting(
                  mascot,
                  done.length,
                  progress.streakDays,
                  recommended ? tr(recommended.l.title, lang) : null,
                  lang,
                )}
              />

              {/* Gran tarjeta destacada: tu próxima clase */}
              {recommended && (
                <div className="group relative overflow-hidden rounded-2xl border border-amber-400/35 bg-surface-base shadow-xl">
                  <div className="relative h-44 w-full sm:h-52">
                    {lessonCover(recommended.l.id) && (
                      <img
                        src={lessonCover(recommended.l.id)}
                        alt=""
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/20" />
                    <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                          {lang === 'es' ? 'Siguiente clase recomendada' : 'Recommended next lesson'} ·{' '}
                          {tr(recommended.c.title, lang)}
                        </p>
                        <h3 className="mt-1 font-serif text-2xl font-bold leading-tight text-white">
                          {tr(recommended.l.title, lang)}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-300">
                          {tr(recommended.u.title, lang)} · {tr(recommended.l.region, lang)}
                        </p>
                      </div>
                      <button
                        onClick={() => openLesson(recommended.l.id)}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-amber-400"
                      >
                        <Play size={17} fill="currentColor" aria-hidden="true" />
                        <span>{lang === 'es' ? 'Empezar clase' : 'Start lesson'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Acceso directo a los 4 cursos */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {lang === 'es' ? 'Cursos completos' : 'Full courses'}
                  </p>
                  <button
                    onClick={() => openMenuForCourse()}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:text-amber-200"
                  >
                    <BookOpen size={13} aria-hidden="true" />
                    {lang === 'es' ? `Ver las ${totalUniqueReady} clases →` : `Browse all ${totalUniqueReady} lessons →`}
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {COURSES.map((c) => {
                    const list = c.units.flatMap((u) => u.lessons);
                    const cReady = list.filter((l) => ready.includes(l.id)).length;
                    const cDone = list.filter((l) => done.includes(l.id)).length;
                    const pct = cReady ? Math.round((cDone / cReady) * 100) : 0;
                    return (
                      <button
                        key={c.id}
                        onClick={() => openMenuForCourse(c.id)}
                        className="flex flex-col gap-2 rounded-xl border border-white/12 bg-surface-base/75 p-3.5 text-left transition hover:border-amber-400/50 hover:bg-surface-subtle/75"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-sm font-bold text-white">
                            <span className="text-amber-300">{COURSE_ICONS[c.id]}</span>
                            {tr(c.title, lang)}
                          </span>
                          <span className="text-xs font-semibold text-slate-300 tabular-nums">
                            {cDone}/{cReady}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-amber-400 transition-[width] duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accesos secundarios del globo de Historia */}
              <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                <button
                  onClick={() => openMenuForCourse()}
                  className="flex-1 rounded-xl bg-amber-500/15 border border-amber-400/35 px-4 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
                >
                  {lang === 'es' ? 'Abrir temario completo' : 'Open full course catalogue'}
                </button>
                <button
                  onClick={() => {
                    setLessonsHubOpen(false);
                    setGame(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-surface-base px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-surface-subtle"
                >
                  <Gamepad2 size={14} aria-hidden="true" />
                  {lang === 'es' ? '¿Dónde ocurrió?' : 'Where did it happen?'}
                </button>
                <button
                  onClick={() => {
                    setLessonsHubOpen(false);
                    setTimeYear(-500);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-surface-base px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-surface-subtle"
                >
                  <Hourglass size={14} aria-hidden="true" />
                  {lang === 'es' ? 'Máquina del tiempo' : 'Time machine'}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {timeYear != null && showChrome && !selected && !lessonsHubOpen && (
        <TimeTravel year={timeYear} onChange={setTimeYear} onClose={() => setTimeYear(null)} shown={timeShown} />
      )}

      {mapReady && mapRef.current && showChrome && !lessonsHubOpen && (
        <PhotoPins map={mapRef.current} points={points} visible={pinVisible} onSelect={setSelected} />
      )}

      {menu && (
        <LessonsMenu
          ready={ready}
          done={done}
          initialCourseId={menuCourseId}
          progress={progress}
          mascot={mascot}
          onChangeMascot={handleChangeMascot}
          onOpen={openLesson}
          onClose={() => setMenu(false)}
        />
      )}

      {lesson && mapRef.current && (() => {
        const nxt = lessonPlace(lesson.id)?.next;
        const nextLesson = nxt && ready.includes(nxt.id) ? { id: nxt.id, title: nxt.title, open: () => openLesson(nxt.id) } : undefined;
        if (film?.id === lesson.id)
          return (
            <FilmPlayer
              key={lesson.id}
              map={mapRef.current}
              film={film}
              lesson={lesson}
              onClose={() => {
                setLesson(null);
                setMenu(true);
              }}
              onDone={() => {
                setDone(markDone(lesson.id));
                setProgress(recordLessonResult(lesson.id, 0, 0).progress);
              }}
              next={nextLesson}
            />
          );
        return (
          <LessonPlayer
            key={lesson.id}
            map={mapRef.current}
            lesson={lesson}
            mascot={mascot}
            onChangeMascot={handleChangeMascot}
            onClose={() => {
              setLesson(null);
              setMenu(true);
            }}
            onDone={(right, totalAsked) => {
              setDone(markDone(lesson.id));
              const res = recordLessonResult(lesson.id, right, totalAsked);
              setProgress(res.progress);
              return res;
            }}
            next={nextLesson}
          />
        );
      })()}

      {selected && !story && !game && !lesson && (
        <PointSheet point={selected} detail={detail} onClose={() => setSelected(null)} onPlayStory={() => setStory(true)} />
      )}

      {story && selected && detail && mapRef.current && (
        <StoryPlayer
          key={selected.id}
          map={mapRef.current}
          point={selected}
          detail={detail}
          points={activePoints}
          onClose={() => setStory(false)}
          onOpen={(p) => setSelected(p)}
        />
      )}

      {game && mapRef.current && (
        <WhereGame map={mapRef.current} pool={activePoints.length ? activePoints : points} onExit={() => setGame(false)} />
      )}

      {SATELLITE_ENABLED && !selected && !game && !menu && !lessonsHubOpen && zoom >= 11 && (
        <p
          className="pointer-events-none absolute bottom-0 right-0 max-w-[80%] bg-slate-950/70 px-2 py-0.5 text-xs text-slate-300"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 2px)' }}
        >
          {SATELLITE_ATTRIBUTION}
        </p>
      )}
    </div>
  );
};

export default HistoryMap;
