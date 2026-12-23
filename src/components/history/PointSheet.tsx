import React, { useEffect } from 'react';
import { BookOpen, ExternalLink, Film, Play, X } from 'lucide-react';
import { PointQuiz } from './PointQuiz';
import { CATEGORY_META } from './icons';
import type { HistoryDetail, HistoryPoint } from './types';
import { useLang } from '../../lib/i18n';

interface PointSheetProps {
  point: HistoryPoint;
  detail: HistoryDetail | null | undefined; // undefined = cargando
  onClose: () => void;
  onPlayStory: () => void;
}

/** Ficha de un punto: panel inferior en móvil, lateral en pantallas anchas. */
export const PointSheet: React.FC<PointSheetProps> = ({ point, detail, onClose, onPlayStory }) => {
  const meta = CATEGORY_META[point.c];
  const lang = useLang();
  const es = lang === 'es';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="point-sheet-title"
      className="absolute inset-x-0 bottom-0 z-30 max-h-[72%] overflow-y-auto rounded-t-2xl border-t border-white/15 bg-surface-raised/95 text-slate-100 shadow-2xl backdrop-blur-md md:inset-x-auto md:bottom-4 md:left-4 md:w-96 md:rounded-2xl md:border"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {detail?.photo && (
        <figure className="relative">
          <img
            src={detail.photo.thumb}
            alt={detail.name}
            loading="lazy"
            className="h-48 w-full object-cover md:rounded-t-2xl"
          />
          <figcaption className="absolute inset-x-0 bottom-0 bg-slate-950/75 px-3 py-1 text-xs text-slate-200">
            {es ? 'Foto' : 'Photo'}: {detail.photo.author} ·{' '}
            <a
              href={detail.photo.licenseUrl ?? detail.photo.pageUrl}
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              {detail.photo.license}
            </a>{' '}
            ·{' '}
            <a href={detail.photo.pageUrl} target="_blank" rel="noreferrer" className="underline">
              Wikimedia Commons
            </a>
          </figcaption>
        </figure>
      )}
      <button
        onClick={onClose}
        aria-label={es ? 'Cerrar ficha' : 'Close'}
        className="absolute right-3 top-3 rounded-full bg-slate-950/80 p-1.5 text-white transition hover:bg-slate-900"
      >
        <X size={16} />
      </button>
      <div className="space-y-3 p-4">
        <div>
          <span
            className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
            style={{ background: meta?.color }}
          >
            {es ? meta?.label : meta?.labelEn}
          </span>
          <h2 id="point-sheet-title" className="mt-1.5 font-serif text-xl font-bold leading-tight">
            {detail?.name ?? point.n}
          </h2>
          {detail?.date && <p className="mt-0.5 text-xs text-slate-400 tabular-nums">{detail.date}</p>}
        </div>
        {detail === undefined && (
          <p className="text-sm text-slate-400">{es ? 'Cargando…' : 'Loading…'}</p>
        )}
        {detail === null && (
          <p className="text-sm text-slate-400">
            {es ? 'No se ha podido cargar la ficha.' : 'Could not load this place.'}
          </p>
        )}
        {detail && (
          <>
            {detail.quote ? (
              <blockquote className="border-l-2 border-amber-400/60 pl-3 text-sm leading-relaxed text-slate-200">
                {detail.summary}
                <footer className="mt-1 text-xs text-slate-400">
                  {es ? 'Wikipedia en español' : detail.lang === 'en' ? 'English Wikipedia' : 'Spanish Wikipedia (text in Spanish)'} ·{' '}
                  <a
                    href="https://creativecommons.org/licenses/by-sa/4.0/deed.es"
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    CC BY-SA 4.0
                  </a>
                </footer>
              </blockquote>
            ) : (
              <p className="text-sm leading-relaxed text-slate-200">{detail.summary}</p>
            )}
            <button
              onClick={onPlayStory}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-3 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
            >
              <Play size={16} fill="currentColor" aria-hidden="true" />{' '}
              {es ? 'Ver historia animada' : 'Watch animated story'}
            </button>
            <PointQuiz key={point.id} point={point} />
            <div className="flex flex-wrap gap-2">
              <a
                href={detail.wikipedia}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 rounded-full border border-white/15 bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/15"
              >
                <ExternalLink size={13} aria-hidden="true" /> Wikipedia
              </a>
              {detail.further && (
                <a
                  href={detail.further.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-xs text-slate-200 transition hover:bg-white/10"
                >
                  {detail.further.kind !== 'libro' ? (
                    <Film size={13} aria-hidden="true" />
                  ) : (
                    <BookOpen size={13} aria-hidden="true" />
                  )}
                  {detail.further.title}
                  {detail.further.author ? `, ${detail.further.author}` : ''}
                </a>
              )}
            </div>
            <details className="text-xs text-slate-400">
              <summary className="cursor-pointer font-medium text-slate-300">
                {es ? 'Fuentes' : 'Sources'}
              </summary>
              <ul className="mt-1 space-y-0.5">
                {detail.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer" className="underline">
                      {s.kind === 'wikidata' ? `Wikidata ${s.id}` : 'Wikipedia'}
                    </a>{' '}
                    · {es ? 'consultado el' : 'retrieved'} {s.fetched}
                  </li>
                ))}
              </ul>
              <p className="mt-1">
                {detail.quote
                  ? es
                    ? 'El texto es el inicio del artículo de Wikipedia, citado tal cual.'
                    : 'The text is the opening of the Wikipedia article, quoted as is.'
                  : es
                  ? 'Resumen elaborado a partir de estas fuentes y contrastado con ellas.'
                  : 'Summary prepared from and checked against these sources.'}
              </p>
            </details>
          </>
        )}
      </div>
    </div>
  );
};
