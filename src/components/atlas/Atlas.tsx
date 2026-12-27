import React, { useCallback, useMemo, useState } from 'react';
import { COUNTRIES, COUNTRIES_BY_ID } from '../../data/countries';
import { L, countryName, useLang } from '../../lib/i18n';
import type { Country } from '../../types/geo';
import { GlobeView, type GlobePinItem } from '../GlobeView';
import { CountrySheet } from './CountrySheet';

const NO_IDS: string[] = [];
const NO_OUTCOMES = {};
const NO_LABELS: never[] = [];
const noop = () => {};

const isWide = () => window.matchMedia('(min-width: 768px)').matches;

/** Zoom según el tamaño del país, para que quepa entero: Rusia de lejos, Malta de cerca. */
function zoomFor(c: Country) {
  const z = 9.6 - Math.log10(Math.max(c.areaKm2 ?? 1000, 1)) - (isWide() ? 0 : 0.5);
  return Math.min(6.5, Math.max(1.8, z));
}

/** La ficha tapa parte de la pantalla: el país se centra en el hueco que queda libre. */
function offsetForSheet(): [number, number] {
  return isWide() ? [210, 0] : [0, -window.innerHeight * 0.25];
}

/** Atlas 3D: sección propia, sin catálogo ni retos. Se gira el globo y se toca un país para leer su ficha. */
export const Atlas: React.FC = () => {
  const lang = useLang();
  const [selected, setSelected] = useState<Country | null>(null);
  const [camera, setCamera] = useState<{ center: [number, number]; zoom: number; seq: number; offset?: [number, number] }>(
    () => ({ center: [10, 25], zoom: isWide() ? 2 : 1.3, seq: 1 }),
  );

  // Los países diminutos llevan un punto: sin él sería casi imposible acertar con el dedo.
  const pins = useMemo<GlobePinItem[]>(
    () =>
      COUNTRIES.filter((c) => c.isMicrostate).map((c) => ({
        id: c.id,
        label: countryName(c.name, c.iso2),
        coords: c.center,
        outcome: 'pending',
      })),
    [lang],
  );

  const open = useCallback((id: string) => {
    const c = COUNTRIES_BY_ID[id];
    if (!c) return;
    setSelected(c);
    setCamera((prev) => ({ center: c.center, zoom: zoomFor(c), seq: prev.seq + 1, offset: offsetForSheet() }));
  }, []);
  const close = useCallback(() => setSelected(null), []);

  return (
    <div className="absolute inset-0 select-none overflow-hidden">
      <GlobeView
        mode="explore"
        regionScope="world"
        activeCountryIds={NO_IDS}
        activeSubdivisionIds={NO_IDS}
        countryOutcomes={NO_OUTCOMES}
        pinItems={pins}
        revealedTargetCoords={null}
        revealedTargetLabel={null}
        selectedExploreCountry={selected}
        selectedExploreSubdivision={null}
        cameraTarget={camera}
        wrongFlashId={null}
        discoveredLabels={NO_LABELS}
        onCountryClick={open}
        onSubdivisionClick={noop}
        onPinClick={open}
      />
      {selected ? (
        <CountrySheet country={selected} onClose={close} />
      ) : (
        <p className="pointer-events-none absolute bottom-6 left-4 z-20 max-w-[60%] rounded-lg border border-white/10 bg-surface-base/90 px-3 py-2 text-sm text-slate-200">
          {L('Toca un país para conocerlo', 'Tap a country to get to know it')}
        </p>
      )}
    </div>
  );
};
