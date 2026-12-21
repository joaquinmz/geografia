import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, X } from 'lucide-react';
import { useLang } from '../../lib/i18n';

export const NOW_YEAR = new Date().getFullYear();
const MIN = -3000;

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

export const eventWindow = (y: number) => (y < 0 ? 400 : y < 1500 ? 100 : y < 1900 ? 25 : 8);

interface Props {
  year: number;
  onChange: (y: number) => void;
  onClose: () => void;
  shown: number;
}

export const TimeTravel: React.FC<Props> = ({ year, onChange, onClose, shown }) => {
  const lang = useLang();
  const es = lang === 'es';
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
      const x = Math.min(1, yearToPos(yearRef.current) + dt / 40000);
      onChange(posToYear(x));
      if (x >= 1) setPlaying(false);
      else raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, onChange]);

  const label = year < 0 ? (es ? `${-year} a. C.` : `${-year} BC`) : String(year);
  return (
    <div
      className="absolute inset-x-0 bottom-0 z-30 px-3"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
    >
      <div className="story-fade-up mx-auto max-w-xl rounded-2xl border border-white/15 bg-surface-raised/95 px-4 pb-3.5 pt-3 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (!playing && year >= NOW_YEAR) onChange(MIN);
              setPlaying((p) => !p);
            }}
            className="rounded-full bg-amber-500 p-2.5 text-slate-950 transition hover:bg-amber-400"
            aria-label={playing ? (es ? 'Pausar línea temporal' : 'Pause timeline') : es ? 'Reproducir línea temporal' : 'Play timeline'}
          >
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <div className="min-w-0 flex-1">
            <p className="font-serif text-2xl font-bold tabular-nums text-amber-300">{label}</p>
            <p className="text-xs text-slate-300 tabular-nums">
              {es ? `${shown} lugares de esta época` : `${shown} places from this era`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-surface-base p-2 text-slate-200 transition hover:bg-surface-subtle"
            aria-label={es ? 'Cerrar máquina del tiempo' : 'Close time machine'}
          >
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
          className="time-range mt-3 w-full"
          aria-label={es ? 'Selector de año' : 'Year selector'}
        />
        <div className="relative mt-1 h-4 text-xs text-slate-400 tabular-nums">
          {[MIN, 0, 1000, 1500, 1800, NOW_YEAR].map((y) => (
            <span
              key={y}
              className="absolute -translate-x-1/2 whitespace-nowrap first:translate-x-0 last:-translate-x-full"
              style={{ left: `${yearToPos(y) * 100}%` }}
            >
              {y < 0 ? (es ? `${-y} a. C.` : `${-y} BC`) : y}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
