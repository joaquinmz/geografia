import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { MapPin, X } from 'lucide-react';
import { useLang } from '../../lib/i18n';
import { CATEGORY_META } from './icons';
import { distanceKm, loadProgress, saveProgress } from './quiz';
import type { HistoryPoint } from './types';
import { Mascot } from './lessons/Mascot';
import { loadFavoriteMascot } from './lessons/progress';

const ROUNDS = 10;
const scoreFor = (km: number) => Math.round(1000 * Math.exp(-km / 800));

interface WhereGameProps {
  map: maplibregl.Map;
  pool: HistoryPoint[];
  onExit: () => void;
}

/** Juego «¿Dónde pasó?»: te dan un lugar o hecho y lo marcas en el globo. */
export const WhereGame: React.FC<WhereGameProps> = ({ map, pool, onExit }) => {
  const lang = useLang();
  const es = lang === 'es';
  const locale = es ? 'es-ES' : 'en-US';
  const mascot = useMemo(() => loadFavoriteMascot('guacamayo'), []);

  const yearLabel = (y: number | null) =>
    y == null ? '' : y < 0 ? (es ? `${-y} a. C.` : `${-y} BC`) : String(y);

  const pick = useCallback(() => {
    const good = pool.filter((p) => p.r <= 2);
    const out: HistoryPoint[] = [];
    while (out.length < ROUNDS && out.length < good.length) {
      const p = good[Math.floor(Math.random() * good.length)];
      if (!out.includes(p)) out.push(p);
    }
    return out;
  }, [pool]);

  const [rounds, setRounds] = useState<HistoryPoint[]>(pick);
  const [round, setRound] = useState(0);
  const [guess, setGuess] = useState<{ lat: number; lon: number } | null>(null);
  const [total, setTotal] = useState(0);
  const [best, setBest] = useState(() => loadProgress().bestWhere);
  const target = rounds[round];
  const done = round >= rounds.length;
  const km = useMemo(
    () => (guess && target ? distanceKm(guess.lat, guess.lon, target.lat, target.lon) : null),
    [guess, target],
  );
  const phaseRef = useRef<'guess' | 'reveal'>('guess');
  phaseRef.current = guess ? 'reveal' : 'guess';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onExit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onExit]);

  useEffect(() => {
    map.addSource('where-game', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({
      id: 'where-line',
      type: 'line',
      source: 'where-game',
      filter: ['==', ['geometry-type'], 'LineString'],
      paint: { 'line-color': '#fbbf24', 'line-width': 2.5, 'line-dasharray': [2, 1.5] },
    });
    map.addLayer({
      id: 'where-points',
      type: 'circle',
      source: 'where-game',
      filter: ['==', ['geometry-type'], 'Point'],
      paint: {
        'circle-radius': 8,
        'circle-color': ['get', 'color'],
        'circle-stroke-color': '#fff',
        'circle-stroke-width': 2.5,
      },
    });
    const onClick = (e: maplibregl.MapMouseEvent) => {
      if (phaseRef.current === 'guess') setGuess({ lat: e.lngLat.lat, lon: e.lngLat.lng });
    };
    map.on('click', onClick);
    map.getCanvas().style.cursor = 'crosshair';
    map.easeTo({ zoom: 1.4, duration: 800 });
    return () => {
      map.off('click', onClick);
      map.getCanvas().style.cursor = '';
      if (map.getLayer('where-points')) map.removeLayer('where-points');
      if (map.getLayer('where-line')) map.removeLayer('where-line');
      if (map.getSource('where-game')) map.removeSource('where-game');
    };
  }, [map]);

  useEffect(() => {
    const src = map.getSource('where-game') as maplibregl.GeoJSONSource | undefined;
    if (!src) return;
    if (!guess || !target) {
      src.setData({ type: 'FeatureCollection', features: [] });
      return;
    }
    const color = CATEGORY_META[target.c]?.color ?? '#f43f5e';
    src.setData({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: [[guess.lon, guess.lat], [target.lon, target.lat]] },
          properties: {},
        },
        { type: 'Feature', geometry: { type: 'Point', coordinates: [guess.lon, guess.lat] }, properties: { color: '#ffffff' } },
        { type: 'Feature', geometry: { type: 'Point', coordinates: [target.lon, target.lat] }, properties: { color } },
      ],
    });
    const b = new maplibregl.LngLatBounds([guess.lon, guess.lat], [guess.lon, guess.lat]).extend([target.lon, target.lat]);
    map.fitBounds(b, { padding: { top: 180, bottom: 220, left: 50, right: 50 }, maxZoom: 6, duration: 900 });
    setTotal((t) => t + scoreFor(distanceKm(guess.lat, guess.lon, target.lat, target.lon)));
  }, [guess, target, map]);

  useEffect(() => {
    if (!done) return;
    if (total > best) {
      setBest(total);
      saveProgress((p) => ({ ...p, bestWhere: total }));
    }
  }, [done, total, best]);

  const next = () => {
    setGuess(null);
    setRound((r) => r + 1);
    map.easeTo({ zoom: 1.4, duration: 700 });
  };
  const again = () => {
    setRounds(pick());
    setRound(0);
    setTotal(0);
    setGuess(null);
  };

  const card =
    'pointer-events-auto mx-auto w-full max-w-md rounded-2xl border border-white/15 bg-surface-raised/95 p-4 text-slate-100 shadow-2xl backdrop-blur-md';
  return (
    <div
      className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between px-3"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 56px)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 14px)',
      }}
    >
      {!done && target && (
        <div className={card}>
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-400 tabular-nums">
            <span>
              {es ? `¿Dónde ocurrió? · Ronda ${round + 1}/${rounds.length}` : `Where did it happen? · Round ${round + 1}/${rounds.length}`}
            </span>
            <span className="flex items-center gap-2">
              <span className="text-amber-300">{total.toLocaleString(locale)} pts</span>
              <button
                onClick={onExit}
                aria-label={es ? 'Salir del juego' : 'Exit game'}
                className="rounded-lg bg-white/10 p-1 text-white transition hover:bg-white/20"
              >
                <X size={14} />
              </button>
            </span>
          </div>
          <p className="mt-1.5 font-serif text-xl font-bold leading-tight text-white">{target.n}</p>
          <p className="mt-0.5 text-xs font-medium" style={{ color: CATEGORY_META[target.c]?.color }}>
            {es ? CATEGORY_META[target.c]?.label : CATEGORY_META[target.c]?.labelEn}
            {target.y0 != null ? ` · ${yearLabel(target.y0)}` : ''}
          </p>
          {!guess && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-300">
              <MapPin size={14} className="text-amber-300" aria-hidden="true" />
              {es ? 'Toca el globo donde crees que ocurrió.' : 'Tap the globe where you think it happened.'}
            </p>
          )}
        </div>
      )}

      {!done && guess && km != null && (
        <div className={card}>
          <p className="text-sm tabular-nums">
            {es ? 'Estabas a ' : 'You were '}
            <b>{km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString(locale)} km</b>
            {es ? ' · ' : ' away · '}
            <span className="font-semibold text-amber-300">
              +{scoreFor(km)} {es ? 'puntos' : 'points'}
            </span>
          </p>
          <button
            onClick={next}
            className="mt-3 w-full rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
          >
            {round + 1 < rounds.length ? (es ? 'Siguiente' : 'Next') : es ? 'Ver resultado' : 'See result'}
          </button>
        </div>
      )}

      {done && (
        <div className={`${card} my-auto text-center`}>
          <div className="flex justify-center">
            <Mascot
              species={mascot}
              state={total >= rounds.length * 700 ? 'streak' : total >= rounds.length * 450 ? 'cheer' : 'encourage'}
              size={92}
            />
          </div>
          <p className="mt-1 font-serif text-2xl font-bold tabular-nums text-white">
            {total.toLocaleString(locale)} {es ? 'puntos' : 'points'}
          </p>
          <p className="mt-1 text-xs text-slate-300 tabular-nums">
            {es
              ? `de ${(rounds.length * 1000).toLocaleString(locale)} posibles · mejor marca ${best.toLocaleString(locale)}`
              : `out of ${(rounds.length * 1000).toLocaleString(locale)} · best ${best.toLocaleString(locale)}`}
          </p>
          <div className="mt-4 flex gap-2">
            <button
              onClick={again}
              className="flex-1 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
            >
              {es ? 'Otra partida' : 'Play again'}
            </button>
            <button
              onClick={onExit}
              className="flex-1 rounded-xl border border-white/15 bg-surface-base py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-surface-subtle"
            >
              {es ? 'Salir' : 'Exit'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
