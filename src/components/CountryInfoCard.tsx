import React from 'react';
import { Landmark, MapPin, Play, Users, Maximize2, X } from 'lucide-react';
import { getContinentLabel, getSubregionLabel } from '../lib/geoUtils';
import { Country, SpainSubdivision } from '../types/geo';
import { L, countryName, useLang } from '../lib/i18n';
import { FlagIcon } from './FlagIcon';

interface CountryInfoCardProps {
  country: Country | null;
  subdivision: SpainSubdivision | null;
  onClose: () => void;
  onPlaySubregion: (subregionId: string) => void;
  onPlaySpainPreset: (presetId: 'es-ccaa' | 'es-provinces') => void;
}

export const CountryInfoCard: React.FC<CountryInfoCardProps> = ({
  country,
  subdivision,
  onClose,
  onPlaySubregion,
  onPlaySpainPreset,
}) => {
  const lang = useLang();
  if (!country && !subdivision) return null;

  const isSpainSub = Boolean(subdivision);
  const title = subdivision ? subdivision.name : countryName(country!.name, country!.iso2);
  const subtitle = subdivision
    ? subdivision.kind === 'ccaa'
      ? L('Comunidad / Ciudad Autónoma · España', 'Autonomous community / city · Spain')
      : `${L('Provincia', 'Province')} · ${subdivision.parentName}`
    : `${getContinentLabel(country!.continent)} · ${getSubregionLabel(country!.subregion)}`;
  const flagIso = subdivision ? 'ES' : country!.iso2;
  const capital = subdivision ? subdivision.capital : country!.capital;
  const populationM = subdivision ? subdivision.populationM : country!.populationM;
  const areaKm2 = subdivision ? subdivision.areaKm2 : country!.areaKm2;
  const codeLabel = subdivision ? L('Código INE', 'INE code') : L('Código ISO', 'ISO code');
  const codeValue = subdivision ? subdivision.ineCode : country!.iso2;
  const locale = lang === 'es' ? 'es-ES' : 'en-US';

  return (
    <aside
      aria-label={title}
      className="fixed bottom-20 left-3.5 right-16 z-30 mx-auto max-w-sm rounded-2xl border border-white/15 bg-surface-raised/95 p-4 shadow-2xl backdrop-blur-md sm:bottom-20 sm:left-5 sm:right-auto sm:mx-0 sm:w-80"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <FlagIcon iso2={flagIso} size="lg" />
          <div className="min-w-0">
            <h3 className="font-serif text-base font-bold text-white">{title}</h3>
            <p className="text-xs text-sky-300">{subtitle}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label={L('Cerrar ficha', 'Close card')}
          className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2 text-xs tabular-nums">
        <div className="rounded-xl border border-white/10 bg-surface-base/65 p-2.5">
          <div className="flex items-center gap-1 text-xs font-medium text-slate-400">
            <Landmark className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            Capital
          </div>
          <div className="mt-0.5 font-semibold text-white">{capital}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-surface-base/65 p-2.5">
          <div className="flex items-center gap-1 text-xs font-medium text-slate-400">
            <Users className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            {L('Población', 'Population')}
          </div>
          <div className="mt-0.5 font-semibold text-white">
            {populationM
              ? populationM >= 1
                ? `${populationM.toFixed(2)} M`
                : `${Math.round(populationM * 1000)} ${L('mil', 'k')}`
              : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-surface-base/65 p-2.5">
          <div className="flex items-center gap-1 text-xs font-medium text-slate-400">
            <Maximize2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            {L('Superficie', 'Area')}
          </div>
          <div className="mt-0.5 font-semibold text-white">
            {areaKm2 ? `${areaKm2.toLocaleString(locale)} km²` : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-surface-base/65 p-2.5">
          <div className="flex items-center gap-1 text-xs font-medium text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
            {codeLabel}
          </div>
          <div className="mt-0.5 font-mono font-semibold text-white">{codeValue}</div>
        </div>
      </div>

      {isSpainSub ? (
        <button
          onClick={() =>
            onPlaySpainPreset(subdivision!.kind === 'ccaa' ? 'es-ccaa' : 'es-provinces')
          }
          className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          {subdivision!.kind === 'ccaa'
            ? L('Practicar comunidades autónomas', 'Practise autonomous communities')
            : L('Practicar provincias de España', 'Practise provinces of Spain')}
        </button>
      ) : (
        <button
          onClick={() => onPlaySubregion(country!.subregion)}
          className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-2.5 text-xs font-semibold text-white transition hover:bg-sky-500"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          {L('Practicar', 'Practise')} {getSubregionLabel(country!.subregion)}
        </button>
      )}
    </aside>
  );
};
