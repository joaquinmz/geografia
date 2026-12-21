import React from 'react';
import { Landmark, MapPin, Play, Users, Maximize2, X } from 'lucide-react';
import { getContinentLabel, getSubregionLabel, iso2ToFlag } from '../lib/geoUtils';
import { Country, SpainSubdivision } from '../types/geo';
import { L, countryName } from '../lib/i18n';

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
  if (!country && !subdivision) return null;

  const isSpainSub = Boolean(subdivision);
  const title = subdivision ? subdivision.name : countryName(country!.name, country!.iso2);
  const subtitle = subdivision
    ? subdivision.kind === 'ccaa'
      ? L('Comunidad / Ciudad Autónoma · España', 'Autonomous community / city · Spain')
      : `${L('Provincia', 'Province')} · ${subdivision.parentName}`
    : `${getContinentLabel(country!.continent)} · ${getSubregionLabel(country!.subregion)}`;
  const flag = iso2ToFlag(subdivision ? 'ES' : country!.iso2);
  const capital = subdivision ? subdivision.capital : country!.capital;
  const populationM = subdivision ? subdivision.populationM : country!.populationM;
  const areaKm2 = subdivision ? subdivision.areaKm2 : country!.areaKm2;
  const codeLabel = subdivision ? L('Código INE', 'INE code') : L('Código ISO', 'ISO code');
  const codeValue = subdivision ? subdivision.ineCode : country!.iso2;

  return (
    <div className="fixed bottom-20 left-3.5 right-16 z-30 mx-auto max-w-sm rounded-3xl border border-white/15 bg-slate-950/90 p-4 shadow-2xl backdrop-blur-md sm:bottom-20 sm:left-5 sm:right-auto sm:mx-0 sm:w-80">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="text-4xl leading-none">{flag}</span>
          <div>
            <h3 className="text-base font-extrabold text-white">{title}</h3>
            <p className="text-xs text-sky-300">{subtitle}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label={L('Cerrar tarjeta', 'Close card')}
          className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-2xl bg-white/[0.05] p-2.5 border border-white/10">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Landmark className="h-3 w-3 text-amber-400" />
            Capital
          </div>
          <div className="mt-0.5 font-bold text-white">{capital}</div>
        </div>
        <div className="rounded-2xl bg-white/[0.05] p-2.5 border border-white/10">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Users className="h-3 w-3 text-sky-400" />
            {L('Población', 'Population')}
          </div>
          <div className="mt-0.5 font-bold text-white">
            {populationM
              ? populationM >= 1
                ? `${populationM.toFixed(2)} M`
                : `${Math.round(populationM * 1000)} ${L('mil', 'k')}`
              : '—'}
          </div>
        </div>
        <div className="rounded-2xl bg-white/[0.05] p-2.5 border border-white/10">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Maximize2 className="h-3 w-3 text-emerald-400" />
            {L('Superficie', 'Area')}
          </div>
          <div className="mt-0.5 font-bold text-white">
            {areaKm2 ? `${areaKm2.toLocaleString('es-ES')} km²` : '—'}
          </div>
        </div>
        <div className="rounded-2xl bg-white/[0.05] p-2.5 border border-white/10">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <MapPin className="h-3 w-3 text-rose-400" />
            {codeLabel}
          </div>
          <div className="mt-0.5 font-mono font-bold text-white">{codeValue}</div>
        </div>
      </div>

      {isSpainSub ? (
        <button
          onClick={() =>
            onPlaySpainPreset(subdivision!.kind === 'ccaa' ? 'es-ccaa' : 'es-provinces')
          }
          className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-rose-500 py-2.5 text-xs font-bold text-slate-950 shadow transition hover:brightness-110 active:scale-[0.98]"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          {subdivision!.kind === 'ccaa'
            ? L('Practicar Comunidades Autónomas', 'Practise the autonomous communities')
            : L('Practicar Provincias de España', 'Practise the provinces of Spain')}
        </button>
      ) : (
        <button
          onClick={() => onPlaySubregion(country!.subregion)}
          className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-500 to-emerald-500 py-2.5 text-xs font-bold text-slate-950 shadow transition hover:brightness-110 active:scale-[0.98]"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          {L('Practicar quiz de', 'Practise quiz:')} {getSubregionLabel(country!.subregion)}
        </button>
      )}
    </div>
  );
};
