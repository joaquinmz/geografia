import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Loader2, X } from 'lucide-react';
import { getContinentLabel, getSubregionLabel } from '../../lib/geoUtils';
import { L, countryName, tr, useLang } from '../../lib/i18n';
import type { Country } from '../../types/geo';
import { FlagIcon } from '../FlagIcon';
import { loadAtlasCountry, type AtlasCountry, type AtlasLanguage } from './data';

function statusLabel(status: AtlasLanguage['status']) {
  if (status === 'official') return L('oficial', 'official');
  if (status === 'regional') return L('oficial en parte del país', 'official in some areas');
  return null;
}

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="border-t border-white/10 pt-4">
    <h3 className="font-serif text-base font-bold text-white">{title}</h3>
    <div className="mt-1.5 text-sm leading-relaxed text-slate-300">{children}</div>
  </section>
);

/** Ficha de un país: panel inferior en móvil, lateral en pantallas anchas. */
export const CountrySheet: React.FC<{ country: Country; onClose: () => void }> = ({ country, onClose }) => {
  const lang = useLang();
  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  const panelRef = useRef<HTMLDivElement | null>(null);
  // undefined = cargando, null = no se pudo cargar
  const [data, setData] = useState<AtlasCountry | null | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setData(undefined);
    panelRef.current?.scrollTo({ top: 0 });
    loadAtlasCountry(country.iso2).then(
      (d) => alive && setData(d),
      () => alive && setData(null),
    );
    return () => {
      alive = false;
    };
  }, [country.iso2, attempt]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const pop = country.populationM;
  const facts: [string, string][] = [
    [L('Capital', 'Capital'), country.capital],
    [
      L('Población', 'Population'),
      !pop
        ? '—'
        : pop >= 1
          ? `${pop.toLocaleString(locale, { maximumFractionDigits: 1 })} M`
          : Math.round(pop * 1e6).toLocaleString(locale),
    ],
    [L('Superficie', 'Area'), country.areaKm2 ? `${country.areaKm2.toLocaleString(locale)} km²` : '—'],
  ];

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="atlas-sheet-title"
      className="absolute inset-x-0 bottom-0 z-30 max-h-[58%] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-white/15 bg-surface-raised/95 text-slate-100 shadow-2xl backdrop-blur-md md:inset-x-auto md:bottom-4 md:left-4 md:max-h-[calc(100%-5rem)] md:w-[26rem] md:rounded-2xl md:border"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-white/10 bg-surface-raised px-4 py-3">
        <FlagIcon iso2={country.iso2} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 id="atlas-sheet-title" className="font-serif text-xl font-bold leading-tight text-white">
            {countryName(country.name, country.iso2)}
          </h2>
          <p className="text-xs text-sky-300">
            {getContinentLabel(country.continent)} · {getSubregionLabel(country.subregion)}
          </p>
        </div>
        <button
          onClick={onClose}
          aria-label={L('Cerrar ficha', 'Close card')}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      <div className="space-y-4 p-4">
        <dl className="grid grid-cols-3 gap-3 text-sm tabular-nums">
          {facts.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-slate-400">{label}</dt>
              <dd className="mt-0.5 break-words font-semibold text-white">{value}</dd>
            </div>
          ))}
        </dl>

        {data === undefined && (
          <p role="status" className="flex items-center gap-2 text-sm text-slate-300">
            <Loader2 className="h-4 w-4 animate-spin text-sky-400" aria-hidden="true" />
            {L('Cargando ficha…', 'Loading…')}
          </p>
        )}

        {data === null && (
          <div className="text-sm text-slate-300">
            <p>{L('No se ha podido cargar la ficha. Comprueba la conexión.', 'The card could not be loaded. Check your connection.')}</p>
            <button
              onClick={() => setAttempt((n) => n + 1)}
              className="mt-2 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-sky-500"
            >
              {L('Volver a intentar', 'Try again')}
            </button>
          </div>
        )}

        {data && (
          <>
            <Section title={L('Idiomas', 'Languages')}>
              <ul className="flex flex-wrap gap-1.5">
                {data.languages.map((l) => {
                  const detail = [statusLabel(l.status), l.share != null ? `${l.share.toLocaleString(locale)} %` : null]
                    .filter(Boolean)
                    .join(' · ');
                  return (
                    <li
                      key={l.name.en}
                      className={`rounded-lg border px-2.5 py-1 text-sm ${
                        l.status === 'spoken' ? 'border-white/10 bg-surface-base/60' : 'border-sky-400/35 bg-sky-500/10'
                      }`}
                    >
                      <span className="font-semibold text-white">{tr(l.name, lang)}</span>
                      {detail && <span className="ml-1.5 text-xs tabular-nums text-slate-300">{detail}</span>}
                    </li>
                  );
                })}
              </ul>
              {data.languagesNote && <p className="mt-2">{tr(data.languagesNote, lang)}</p>}
            </Section>

            <Section title={L('Situación actual', 'The country today')}>
              <p>{tr(data.now, lang)}</p>
            </Section>

            <Section title={L('Breve historia', 'Brief history')}>
              <p>{tr(data.history, lang)}</p>
            </Section>

            <Section title={L('Un hito histórico', 'A historic milestone')}>
              <div className="flex gap-3">
                <span className="shrink-0 pt-px font-serif text-lg font-bold leading-snug text-amber-300 tabular-nums">
                  {tr(data.milestone.year, lang)}
                </span>
                <div>
                  <p className="font-semibold leading-snug text-white">{tr(data.milestone.title, lang)}</p>
                  <p className="mt-1">{tr(data.milestone.text, lang)}</p>
                </div>
              </div>
            </Section>

            <footer className="border-t border-white/10 pt-3 text-xs leading-relaxed text-slate-400">
              {L('Texto de', 'Written in')}{' '}
              {new Date(`${data.updated}-15`).toLocaleDateString(locale, { month: 'long', year: 'numeric' })}.{' '}
              {L(
                'Resumen propio a partir de Wikipedia y The World Factbook; los porcentajes son aproximados.',
                'Our own summary, based on Wikipedia and The World Factbook; percentages are approximate.',
              )}{' '}
              <a
                href={(lang === 'es' && data.wikipedia.es) || data.wikipedia.en}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-sky-300 underline"
              >
                {L('Leer más en Wikipedia', 'Read more on Wikipedia')}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </footer>
          </>
        )}
      </div>
    </div>
  );
};
