import React from 'react';
import { BookOpen, ExternalLink, Film, Play, X } from 'lucide-react';
import { PointQuiz } from './PointQuiz';
import { CATEGORY_META } from './icons';
import type { HistoryDetail, HistoryPoint } from './types';

interface PointSheetProps {
  point: HistoryPoint;
  detail: HistoryDetail | null | undefined; // undefined = cargando
  onClose: () => void;
  onPlayStory: () => void;
}

/** Ficha de un punto: panel inferior en móvil, lateral en pantallas anchas. */
export const PointSheet: React.FC<PointSheetProps> = ({ point, detail, onClose, onPlayStory }) => {
  const meta = CATEGORY_META[point.c];
  return (
    <div
      className="absolute inset-x-0 bottom-0 z-30 max-h-[70%] overflow-y-auto rounded-t-3xl border-t border-white/10 bg-slate-950/95 text-slate-100 shadow-2xl backdrop-blur-md md:inset-x-auto md:bottom-4 md:left-4 md:w-96 md:rounded-3xl md:border"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {detail?.photo && (
        <figure className="relative">
          <img src={detail.photo.thumb} alt={detail.name} loading="lazy" className="h-48 w-full object-cover md:rounded-t-3xl" />
          <figcaption className="absolute inset-x-0 bottom-0 bg-black/55 px-3 py-1 text-[10px] text-slate-200">
            Foto: {detail.photo.author} ·{' '}
            <a href={detail.photo.licenseUrl ?? detail.photo.pageUrl} target="_blank" rel="noreferrer" className="underline">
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
        aria-label="Cerrar ficha"
        className="absolute right-3 top-3 rounded-full bg-black/60 p-1.5 text-white"
      >
        <X size={16} />
      </button>
      <div className="space-y-3 p-4">
        <div>
          <span
            className="inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white"
            style={{ background: meta?.color }}
          >
            {meta?.label}
          </span>
          <h2 className="mt-1.5 text-lg font-bold leading-tight">{detail?.name ?? point.n}</h2>
          {detail?.date && <p className="text-xs text-slate-400">{detail.date}</p>}
        </div>
        {detail === undefined && <p className="text-sm text-slate-400">Cargando…</p>}
        {detail === null && <p className="text-sm text-slate-400">No se ha podido cargar la ficha.</p>}
        {detail && (
          <>
            {detail.quote ? (
              <blockquote className="border-l-2 border-sky-500/60 pl-3 text-sm leading-relaxed text-slate-200">
                {detail.summary}
                <footer className="mt-1 text-[10px] text-slate-500">
                  Wikipedia en español ·{' '}
                  <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noreferrer" className="underline">
                    CC BY-SA 4.0
                  </a>
                </footer>
              </blockquote>
            ) : (
              <p className="text-sm leading-relaxed text-slate-200">{detail.summary}</p>
            )}
            <button
              onClick={onPlayStory}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 px-3 py-2.5 text-sm font-bold text-white shadow-lg active:scale-[0.99]"
            >
              <Play size={16} fill="currentColor" /> Ver la historia animada
            </button>
            <PointQuiz key={point.id} point={point} />
            <div className="flex flex-wrap gap-2">
              <a
                href={detail.wikipedia}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 rounded-full bg-sky-600 px-3 py-1.5 text-xs font-bold text-white"
              >
                <ExternalLink size={13} /> Wikipedia
              </a>
              {detail.further && (
                <a
                  href={detail.further.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-xs text-slate-200"
                >
                  {detail.further.kind !== 'libro' ? <Film size={13} /> : <BookOpen size={13} />}
                  {detail.further.title}
                  {detail.further.author ? `, ${detail.further.author}` : ''}
                </a>
              )}
            </div>
            <details className="text-[11px] text-slate-500">
              <summary className="cursor-pointer">Fuentes</summary>
              <ul className="mt-1 space-y-0.5">
                {detail.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer" className="underline">
                      {s.kind === 'wikidata' ? `Wikidata ${s.id}` : 'Wikipedia'}
                    </a>{' '}
                    · consultado el {s.fetched}
                  </li>
                ))}
              </ul>
              <p className="mt-1">
                {detail.quote
                  ? 'El texto es el inicio del artículo de Wikipedia, citado tal cual.'
                  : 'El texto lo ha redactado una IA a partir de estas fuentes y se ha comprobado contra ellas.'}
              </p>
            </details>
          </>
        )}
      </div>
    </div>
  );
};
