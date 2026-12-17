import React from 'react';
import { Landmark, MapPin, Play, Users, Maximize2, X } from 'lucide-react';
import { getContinentLabel, getSubregionLabel, iso2ToFlag } from '../lib/geoUtils';
import { Country } from '../types/geo';

interface CountryInfoCardProps {
  country: Country | null;
  onClose: () => void;
  onPlaySubregion: (subregionId: string) => void;
}

export const CountryInfoCard: React.FC<CountryInfoCardProps> = ({
  country,
  onClose,
  onPlaySubregion,
}) => {
  if (!country) return null;

  return (
    <div className="fixed bottom-5 left-3.5 right-16 z-30 mx-auto max-w-sm rounded-3xl border border-white/15 bg-slate-950/90 p-4 shadow-2xl backdrop-blur-md sm:left-5 sm:right-auto sm:mx-0 sm:w-80">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="text-4xl leading-none">{iso2ToFlag(country.iso2)}</span>
          <div>
            <h3 className="text-base font-extrabold text-white">{country.name}</h3>
            <p className="text-xs text-sky-300">
              {getContinentLabel(country.continent)} · {getSubregionLabel(country.subregion)}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Cerrar tarjeta"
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
          <div className="mt-0.5 font-bold text-white">{country.capital}</div>
        </div>
        <div className="rounded-2xl bg-white/[0.05] p-2.5 border border-white/10">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Users className="h-3 w-3 text-sky-400" />
            Población
          </div>
          <div className="mt-0.5 font-bold text-white">
            {country.populationM
              ? country.populationM >= 1
                ? `${country.populationM.toFixed(1)} M`
                : `${Math.round(country.populationM * 1000)} mil`
              : '—'}
          </div>
        </div>
        <div className="rounded-2xl bg-white/[0.05] p-2.5 border border-white/10">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Maximize2 className="h-3 w-3 text-emerald-400" />
            Superficie
          </div>
          <div className="mt-0.5 font-bold text-white">
            {country.areaKm2 ? `${country.areaKm2.toLocaleString('es-ES')} km²` : '—'}
          </div>
        </div>
        <div className="rounded-2xl bg-white/[0.05] p-2.5 border border-white/10">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <MapPin className="h-3 w-3 text-rose-400" />
            Código ISO
          </div>
          <div className="mt-0.5 font-mono font-bold text-white">{country.iso2}</div>
        </div>
      </div>

      <button
        onClick={() => onPlaySubregion(country.subregion)}
        className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-500 to-emerald-500 py-2.5 text-xs font-bold text-slate-950 shadow transition hover:brightness-110 active:scale-[0.98]"
      >
        <Play className="h-3.5 w-3.5 fill-current" />
        Practicar quiz de {getSubregionLabel(country.subregion)}
      </button>
    </div>
  );
};
