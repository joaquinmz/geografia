import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { getCountriesGeoJSON, getGraticuleGeoJSON } from '../../lib/geoUtils';
import { SATELLITE_ATTRIBUTION, SATELLITE_ENABLED, satelliteSource } from '../../lib/satellite';
import { CATEGORY_META, ICON_PIXEL_RATIO, iconKey, renderIcon } from './icons';
import { loadDetail, loadIndex } from './data';
import { LayerPanel } from './LayerPanel';
import { PointSheet } from './PointSheet';
import { StoryPlayer } from './StoryPlayer';
import { WhereGame } from './WhereGame';
import { saveProgress } from './quiz';
import { Gamepad2, GraduationCap, Hourglass, Loader2, PlayCircle, X } from 'lucide-react';
import { PhotoPins } from './PhotoPins';
import { TimeTravel, eventWindow } from './TimeTravel';
import { LessonsMenu } from './lessons/LessonsMenu';
import { LessonPlayer } from './lessons/LessonPlayer';
import { COURSES, lessonPlace } from './lessons/curriculum';
import { lessonCover, loadDone, loadLesson, loadReady, markDone } from './lessons/data';
import type { Lesson } from './lessons/types';
import { tr, useLang } from '../../lib/i18n';
import type { HistoryDetail, HistoryPoint } from './types';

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

/** Mapa de la sección Historia: mismo globo que Geografía, con puntos por capas y satélite al máximo zoom. */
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
  // Clases: temario abierto, clase en curso, clases disponibles y terminadas.
  const [menu, setMenu] = useState(false);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [ready, setReady] = useState<string[]>([]);
  const [done, setDone] = useState<string[]>(loadDone);
  const [hideNext, setHideNext] = useState(false);
  const openLesson = useCallback(async (id: string) => {
    const l = await loadLesson(id);
    if (!l) return;
    setSelected(null);
    setPanelOpen(false);
    setMenu(false);
    setLesson(l);
  }, []);
  useEffect(() => {
    loadReady().then(setReady);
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
        // Halo de atmósfera alrededor del globo (se apaga al acercarse).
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
          // El satélite aparece con fundido entre z12 y z15; antes no se descarga ninguna tesela.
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
          // Una capa por importancia: así cada una tiene su zoom mínimo y las más importantes se dibujan encima.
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
    // Solo en desarrollo: acceso al mapa para las pruebas automáticas.
    if (import.meta.env.DEV) (window as unknown as { __historyMap?: maplibregl.Map }).__historyMap = map;

    map.on('load', () => setMapReady(true));
    map.on('zoomend', () => setZoom(map.getZoom()));
    map.on('click', POINT_LAYERS, (e) => {
      if (gameRef.current || lessonRef.current) return;
      const id = e.features?.[0]?.properties?.id as string | undefined;
      const p = id ? pointsByIdRef.current.get(id) : undefined;
      if (p) setSelected(p);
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

  // Globo vivo: si nadie lo toca durante unos segundos y está lejos, gira despacio.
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
      else if (now - idleSince > 6000) {
        const c = map.getCenter();
        map.setCenter([c.lng + dt * 0.0015, c.lat]);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      events.forEach((ev) => map.off(ev, touch));
    };
  }, [mapReady]);

  // Pasar los puntos al mapa (y dibujar solo los iconos que se usan).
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
  const timeShown = useMemo(() => (timeYear == null ? 0 : points.filter((p) => active.includes(p.c) && inTime(p, timeYear)).length), [points, active, timeYear]);

  // Durante el juego se ocultan los puntos (si no, se vería la respuesta).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    for (const l of POINT_LAYERS) map.setLayoutProperty(l, 'visibility', game ? 'none' : 'visible');
  }, [game, mapReady]);

  const activePoints = useMemo(() => points.filter((p) => active.includes(p.c)), [points, active]);

  // Ficha del punto elegido.
  useEffect(() => {
    if (!selected) return;
    setDetail(undefined);
    saveProgress((p) => (p.seen.includes(selected.id) ? p : { ...p, seen: [...p.seen, selected.id] }));
    let cancelled = false;
    loadDetail(selected.id).then((d) => !cancelled && setDetail(d));
    // Centrar el punto en la parte visible, por encima de la ficha (en la historia animada ya vuela ella).
    if (!storyRef.current) mapRef.current?.easeTo({
      center: [selected.lon, selected.lat],
      padding: { top: 0, left: 0, right: 0, bottom: window.innerWidth < 768 ? window.innerHeight * 0.55 : 0 },
      duration: 600,
    });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  const toggleCategory = useCallback(
    (cat: string) => setActive((a) => (a.includes(cat) ? a.filter((c) => c !== cat) : [...a, cat])),
    [],
  );

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="globe-canvas-wrapper" />
      {!game && !story && !lesson && !menu && <LayerPanel
        open={panelOpen}
        onToggleOpen={() => setPanelOpen((o) => !o)}
        active={active}
        counts={counts}
        onToggle={toggleCategory}
      />}
      {mapReady && loadingPoints && (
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
      {mapReady && !loadingPoints && points.length === 0 && (
        <div
          className="pointer-events-none absolute inset-x-0 flex justify-center px-4"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 100px)' }}
        >
          <p className="rounded-full border border-white/15 bg-surface-base/90 px-3.5 py-1.5 text-xs text-slate-300 backdrop-blur-md">
            {lang === 'es' ? 'No se encontraron lugares históricos' : 'No historical places found'}
          </p>
        </div>
      )}
      {!game && !story && !lesson && !menu && (
        <div className="absolute left-3 z-20 flex flex-col items-start gap-2" style={{ top: 'calc(env(safe-area-inset-top, 0px) + 52px)' }}>
          <button
            onClick={() => { setSelected(null); setPanelOpen(false); setTimeYear(null); setMenu(true); }}
            className="flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400 px-3 py-2 text-xs font-black text-slate-950 shadow-lg"
          >
            <GraduationCap size={15} /> {lang === 'es' ? 'Clases' : 'Lessons'}
          </button>
          <button
            onClick={() => { setSelected(null); setPanelOpen(false); setTimeYear(null); setGame(true); }}
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/80 px-3 py-2 text-xs font-bold text-slate-100 shadow-lg backdrop-blur-md"
          >
            <Gamepad2 size={14} /> {lang === 'es' ? 'Jugar' : 'Play'}
          </button>
          <button
            onClick={() => { setSelected(null); setPanelOpen(false); setTimeYear((y) => (y == null ? -500 : null)); }}
            aria-pressed={timeYear != null}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold shadow-lg backdrop-blur-md ${timeYear != null ? 'border-amber-300 bg-amber-400/20 text-amber-200' : 'border-white/15 bg-slate-950/80 text-slate-100'}`}
          >
            <Hourglass size={14} /> {lang === 'es' ? 'Época' : 'Era'}
          </button>
        </div>
      )}
      {timeYear != null && !game && !story && !lesson && !menu && !selected && (
        <TimeTravel year={timeYear} onChange={setTimeYear} onClose={() => setTimeYear(null)} shown={timeShown} />
      )}
      {mapReady && mapRef.current && !game && !story && !lesson && !menu && (
        <PhotoPins map={mapRef.current} points={points} visible={pinVisible} onSelect={setSelected} />
      )}
      {/* Tarjeta «Sigue aprendiendo»: la próxima clase lista que aún no has visto. */}
      {!game && !story && !lesson && !menu && !selected && !panelOpen && timeYear == null && !hideNext && (() => {
        const all = COURSES.flatMap((c) => c.units.flatMap((u) => u.lessons.map((l) => ({ l, c }))));
        const pick = all.find(({ l }) => ready.includes(l.id) && !done.includes(l.id));
        if (!pick) return null;
        const cover = lessonCover(pick.l.id);
        return (
          <div className="story-fade-up absolute inset-x-3 z-20 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-amber-300/30 bg-slate-950/90 p-2.5 shadow-2xl backdrop-blur-md" style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)' }}>
            <button onClick={() => openLesson(pick.l.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-amber-700 to-slate-800">
                {cover && <img src={cover} alt="" className="h-full w-full object-cover" onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')} />}
                <PlayCircle size={22} className="absolute inset-0 m-auto text-white drop-shadow" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[10px] font-bold uppercase tracking-widest text-amber-300">{lang === 'es' ? 'Sigue aprendiendo' : 'Keep learning'} · {tr(pick.c.title, lang)}</p>
                <p className="truncate text-sm font-bold text-white">{tr(pick.l.title, lang)}</p>
                <p className="truncate text-xs text-slate-400">{tr(pick.l.region, lang)}</p>
              </div>
            </button>
            <button onClick={() => setHideNext(true)} className="shrink-0 rounded-full p-1.5 text-slate-400" aria-label={lang === 'es' ? 'Ocultar' : 'Hide'}>
              <X size={16} />
            </button>
          </div>
        );
      })()}
      {menu && <LessonsMenu ready={ready} done={done} onOpen={openLesson} onClose={() => setMenu(false)} />}
      {lesson && mapRef.current && (() => {
        const nxt = lessonPlace(lesson.id)?.next;
        return (
          <LessonPlayer
            key={lesson.id}
            map={mapRef.current}
            lesson={lesson}
            onClose={() => { setLesson(null); setMenu(true); }}
            onDone={() => setDone(markDone(lesson.id))}
            next={nxt && ready.includes(nxt.id) ? { title: nxt.title, open: () => openLesson(nxt.id) } : undefined}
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
      {game && mapRef.current && <WhereGame map={mapRef.current} pool={activePoints.length ? activePoints : points} onExit={() => setGame(false)} />}
      {SATELLITE_ENABLED && !selected && !game && !menu && zoom >= 11 && (
        <p
          className="pointer-events-none absolute bottom-0 right-0 max-w-[80%] bg-slate-950/60 px-2 py-0.5 text-[10px] text-slate-300"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 2px)' }}
        >
          {SATELLITE_ATTRIBUTION}
        </p>
      )}
    </div>
  );
};

export default HistoryMap;
