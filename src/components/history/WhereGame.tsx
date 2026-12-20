import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { MapPin, Trophy, X } from 'lucide-react';
import { CATEGORY_META } from './icons';
import { distanceKm, loadProgress, saveProgress } from './quiz';
import type { HistoryPoint } from './types';

const ROUNDS = 10;
const yearLabel = (y: number | null) => (y == null ? '' : y < 0 ? `${-y} a. C.` : String(y));
/** Puntos de una ronda: 1000 si aciertas de lleno, la mitad a unos 550 km. */
const scoreFor = (km: number) => Math.round(1000 * Math.exp(-km / 800));

interface WhereGameProps {
  map: maplibregl.Map;
  pool: HistoryPoint[];
  onExit: () => void;
}

/** Juego «¿Dónde pasó?»: te dan un lugar o hecho y lo marcas en el globo. */
export const WhereGame: React.FC<WhereGameProps> = ({ map, pool, onExit }) => {
  const pick = useCallback(() => {
    // Sobre todo lugares importantes y con fecha; sin repetir.
    const good = pool.filter((p) => p.r <= 3);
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
  const km = useMemo(() => (guess && target ? distanceKm(guess.lat, guess.lon, target.lat, target.lon) : null), [guess, target]);
  const phaseRef = useRef<'guess' | 'reveal'>('guess');
  phaseRef.current = guess ? 'reveal' : 'guess';

  // Capa propia del juego: tu marca, la respuesta y la línea entre ambas.
  useEffect(() => {
    map.addSource('where-game', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'where-line', type: 'line', source: 'where-game', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': '#fbbf24', 'line-width': 2.5, 'line-dasharray': [2, 1.5] } });
    map.addLayer({
      id: 'where-points', type: 'circle', source: 'where-game', filter: ['==', ['geometry-type'], 'Point'],
      paint: { 'circle-radius': 8, 'circle-color': ['get', 'color'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 2.5 },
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

  // Al marcar: sumar puntos, dibujar la respuesta y encuadrar las dos marcas.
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
        { type: 'Feature', geometry: { type: 'LineString', coordinates: [[guess.lon, guess.lat], [target.lon, target.lat]] }, properties: {} },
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

  const card = 'pointer-events-auto mx-3 rounded-3xl border border-white/10 bg-slate-950/90 p-4 text-slate-100 shadow-2xl backdrop-blur-md';
  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 56px)', paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
      {!done && target && (
        <div className={card}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-slate-400">
            <span>¿Dónde pasó? · Ronda {round + 1} de {rounds.length}</span>
            <span className="flex items-center gap-2">
              <span className="text-amber-300">{total} pts</span>
              <button onClick={onExit} aria-label="Salir del juego" className="rounded-full bg-white/10 p-1 text-white">
                <X size={14} />
              </button>
            </span>
          </div>
          <p className="mt-1.5 text-lg font-bold leading-tight">{target.n}</p>
          <p className="text-xs" style={{ color: CATEGORY_META[target.c]?.color }}>
            {CATEGORY_META[target.c]?.label}
            {target.y0 != null ? ` · ${yearLabel(target.y0)}` : ''}
          </p>
          {!guess && <p className="mt-2 flex items-center gap-1 text-sm text-slate-300"><MapPin size={14} /> Toca el globo donde crees que está.</p>}
        </div>
      )}
      {!done && guess && km != null && (
        <div className={card}>
          <p className="text-sm">
            Estabas a <b>{km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString('es-ES')} km</b> · <span className="text-amber-300">+{scoreFor(km)} puntos</span>
          </p>
          <button onClick={next} className="mt-3 w-full rounded-2xl bg-sky-600 py-2.5 text-sm font-bold text-white">
            {round + 1 < rounds.length ? 'Siguiente' : 'Ver resultado'}
          </button>
        </div>
      )}
      {done && (
        <div className={`${card} my-auto text-center`}>
          <Trophy className="mx-auto text-amber-300" size={36} />
          <p className="mt-2 text-2xl font-black">{total.toLocaleString('es-ES')} puntos</p>
          <p className="text-sm text-slate-400">de {(rounds.length * 1000).toLocaleString('es-ES')} posibles · récord {best.toLocaleString('es-ES')}</p>
          <div className="mt-4 flex gap-2">
            <button onClick={again} className="flex-1 rounded-2xl bg-sky-600 py-2.5 text-sm font-bold text-white">Otra partida</button>
            <button onClick={onExit} className="flex-1 rounded-2xl border border-white/15 py-2.5 text-sm text-slate-200">Salir</button>
          </div>
        </div>
      )}
    </div>
  );
};
