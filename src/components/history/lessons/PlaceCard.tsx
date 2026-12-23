import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Play, X } from 'lucide-react';
import type { Lang } from '../../../lib/i18n';
import { loadDetail } from '../data';
import type { HistoryDetail } from '../types';
import { BORDERS_CREDITS } from './borders';
import { fmtNum, yearLabel } from './format';
import type { PlaceMatch } from './places';

export type MoreCard =
  | { kind: 'place'; label: string; match: PlaceMatch }
  | { kind: 'polity'; name: string; year: number; km2: number };

const SPAIN_KM2 = 505990;

/** Tamaño que se entiende de un vistazo: comparado con la España actual. */
function sizeText(km2: number, lang: Lang) {
  const digits = 10 ** Math.max(0, Math.floor(Math.log10(km2)) - 1);
  const about = fmtNum(Math.round(km2 / digits) * digits, lang);
  const times = km2 / SPAIN_KM2;
  const n = times >= 3 ? String(Math.round(times)) : times.toFixed(1).replace('.', lang === 'es' ? ',' : '.');
  const pct = Math.max(1, Math.round(times * 100));
  if (lang === 'es')
    return `Ocupaba unos ${about} km², ${times >= 1.05 ? `unas ${n} veces la España de hoy` : `un ${pct} % de la España de hoy`}.`;
  return `It covered about ${about} km², ${times >= 1.05 ? `about ${n} times present-day Spain` : `${pct}% of present-day Spain`}.`;
}

/** Ficha que se abre al tocar un marcador o el nombre de un estado; la clase espera en pausa. */
export const PlaceCard: React.FC<{ card: MoreCard; lang: Lang; onClose: () => void }> = ({ card, lang, onClose }) => {
  const es = lang === 'es';
  const [detail, setDetail] = useState<HistoryDetail | null | undefined>(undefined);
  const [noPhoto, setNoPhoto] = useState(false);
  const goOn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    goOn.current?.focus({ preventScroll: true });
    if (card.kind !== 'place') return;
    let alive = true;
    void loadDetail(card.match.point.id, lang).then((d) => alive && setDetail(d));
    return () => {
      alive = false;
    };
  }, [card, lang]);

  const place = card.kind === 'place' ? card.match : null;
  const title = card.kind === 'place' ? detail?.name ?? card.match.point.n : card.name;
  const kicker =
    card.kind === 'polity'
      ? es
        ? `En ${yearLabel(card.year, lang)}`
        : `In ${yearLabel(card.year, lang)}`
      : place!.same
        ? detail?.date ?? card.label
        : `${es ? 'Cerca de' : 'Near'} ${card.label}`;

  return (
    <div className="pointer-events-auto absolute inset-0 z-[60]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="more-title"
        onClick={(e) => e.stopPropagation()}
        className="more-card absolute inset-x-0 bottom-0 mx-auto max-h-[78%] max-w-lg overflow-y-auto rounded-t-2xl border-t border-white/15 bg-surface-raised text-slate-100 sm:bottom-4 sm:rounded-2xl sm:border"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {detail?.photo && !noPhoto && (
          <figure>
            <img src={detail.photo.thumb} alt={detail.name} className="h-52 w-full object-cover" onError={() => setNoPhoto(true)} />
            <figcaption className="px-4 pt-2 text-xs text-slate-400">
              {es ? 'Foto' : 'Photo'}: {detail.photo.author} ·{' '}
              <a className="underline" href={detail.photo.pageUrl} target="_blank" rel="noreferrer">
                {detail.photo.license}
              </a>
            </figcaption>
          </figure>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label={es ? 'Cerrar ficha' : 'Close card'}
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-surface-raised text-slate-200"
        >
          <X size={18} />
        </button>
        <div className="p-4">
          <p className="pr-12 text-sm text-amber-300 tabular-nums">{kicker}</p>
          <h2 id="more-title" className="pr-12 font-serif text-2xl font-semibold leading-tight">
            {title}
          </h2>
          {card.kind === 'polity' ? (
            <>
              <p className="mt-2 text-base leading-relaxed text-slate-200">{sizeText(card.km2, lang)}</p>
              <p className="mt-2 text-xs text-slate-400">
                {es ? 'Cálculo aproximado con las fronteras reconstruidas por' : 'Rough estimate from the borders reconstructed by'}{' '}
                <a className="underline" href={BORDERS_CREDITS} target="_blank" rel="noreferrer">
                  Cliopatria
                </a>
                .
              </p>
            </>
          ) : detail === undefined ? (
            <p className="mt-2 text-sm text-slate-400">{es ? 'Cargando…' : 'Loading…'}</p>
          ) : detail ? (
            <>
              <p lang={detail.lang ?? 'es'} className="mt-2 text-base leading-relaxed text-slate-200">
                {detail.summary}
              </p>
              <a
                href={detail.wikipedia}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-sm text-slate-300 underline"
              >
                Wikipedia <ExternalLink size={14} />
              </a>
              {detail.quote && <span className="ml-2 text-xs text-slate-400">CC BY-SA 4.0</span>}
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-400">
              {es ? 'No se ha podido cargar la ficha.' : 'The card could not be loaded.'}
            </p>
          )}
          <button
            ref={goOn}
            type="button"
            onClick={onClose}
            className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-amber-600 font-semibold text-white hover:bg-amber-500"
          >
            <Play size={16} /> {es ? 'Seguir con la clase' : 'Back to the lesson'}
          </button>
        </div>
      </div>
    </div>
  );
};
