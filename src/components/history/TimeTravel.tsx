import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, X } from 'lucide-react';
import { useLang } from '../../lib/i18n';

// «Viaje en el tiempo»: una barra para elegir un año. El mapa muestra los monumentos que ya existían
// y los hechos de esa época. Con ▶ el tiempo avanza solo, de las pirámides a hoy.

export const NOW_YEAR = new Date().getFullYear();
const MIN = -3000;

// Escala por tramos: la Antigüedad comprimida, los últimos siglos con más detalle.
const STOPS: [number, number][] = [[MIN, 0], [0, 0.25], [1000, 0.45], [1500, 0.62], [1800, 0.8], [NOW_YEAR, 1]];
export function yearToPos(y: number) {
  for (let i = 1; i < STOPS.length; i++) {
    const [y0, x0] = STOPS[i - 1];
    const [y1, x1] = STOPS[i];
    if (y <= y1) return x0 + ((y - y0) / (y1 - y0)) * (x1 - x0);
  }
  return 1;
}
export function posToYear(x: number) {
  for (let i = 1; i < STOPS.length; i++) {
    const [y0, x0] = STOPS[i - 1];
    const [y1, x1] = STOPS[i];
    if (x <= x1) return Math.round(y0 + ((x - x0) / (x1 - x0)) * (y1 - y0));
  }
  return NOW_YEAR;
}

/** Ventana de «misma época» para los hechos (batallas, hitos): más ancha en la Antigüedad. */
export const eventWindow = (y: number) => (y < 0 ? 400 : y < 1500 ? 100 : y < 1900 ? 25 : 8);

interface Props {
  year: number;
  onChange: (y: number) => void;
  onClose: () => void;
  shown: number;
}

export const TimeTravel: React.FC<Props> = ({ year, onChange, onClose, shown }) => {
  const lang = useLang();
  const [playing, setPlaying] = useState(false);
  const yearRef = useRef(year);
  yearRef.current = year;

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const step = (t: number) => {
      const dt = t - last;
      last = t;
      // Toda la historia en unos 40 segundos.
      const x = Math.min(1, yearToPos(yearRef.current) + dt / 40000);
      onChange(posToYear(x));
      if (x >= 1) setPlaying(false);
      else raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, onChange]);

  const label = year < 0 ? (lang === 'es' ? `${-year} a. C.` : `${-year} BC`) : String(year);
  return (
    <div className="absolute inset-x-0 bottom-0 z-30 px-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 10px)' }}>
      <div className="story-fade-up mx-auto max-w-xl rounded-2xl border border-white/10 bg-slate-950/85 px-4 pb-3 pt-2 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (!playing && year >= NOW_YEAR) onChange(MIN);
              setPlaying((p) => !p);
            }}
            className="rounded-full bg-amber-400 p-2.5 text-slate-950"
            aria-label={playing ? 'Pausa' : 'Play'}
          >
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-2xl font-black tabular-nums text-amber-300">{label}</p>
            <p className="text-[11px] text-slate-400">
              {lang === 'es' ? `${shown} lugares de esta época` : `${shown} places from this era`}
            </p>
          </div>
          <button onClick={onClose} className="rounded-full border border-white/15 p-2 text-slate-200" aria-label={lang === 'es' ? 'Cerrar' : 'Close'}>
            <X size={16} />
          </button>
        </div>
        <input
          type="range"
          min={0}
          max={1000}
          value={Math.round(yearToPos(year) * 1000)}
          onChange={(e) => {
            setPlaying(false);
            onChange(posToYear(Number(e.target.value) / 1000));
          }}
          className="time-range mt-2 w-full"
          aria-label={lang === 'es' ? 'Año' : 'Year'}
        />
        <div className="relative h-3 text-[9px] text-slate-500">
          {[MIN, 0, 1000, 1500, 1800, NOW_YEAR].map((y) => (
            <span key={y} className="absolute -translate-x-1/2 whitespace-nowrap first:translate-x-0 last:-translate-x-full" style={{ left: `${yearToPos(y) * 100}%` }}>
              {y < 0 ? (lang === 'es' ? `${-y} a. C.` : `${-y} BC`) : y}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
