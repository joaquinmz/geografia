import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Feature, Geometry, LineString, Point } from 'geojson';
import worldAtlasRaw from 'world-atlas/countries-50m.json';
import spainCCAARaw from 'es-atlas/es/autonomous_regions.json';
import spainProvincesRaw from 'es-atlas/es/provinces.json';
import { COUNTRIES, COUNTRIES_BY_ID } from '../data/countries';
import { CITIES } from '../data/cities';
import {
  SPAIN_CCAA,
  SPAIN_CCAA_BY_INE,
  SPAIN_CITIES,
  SPAIN_PROVINCES,
  SPAIN_PROVINCES_BY_INE,
} from '../data/spain';
import { City, Country, ItemOutcome, RegionPreset, SpainSubdivision } from '../types/geo';

// Paleta estilo atlas StudyGe (armoniosa, viva y con buen contraste sobre el océano)
const ATLAS_PALETTE = [
  '#4ade80', // emerald-400
  '#38bdf8', // sky-400
  '#fbbf24', // amber-400
  '#f472b6', // pink-400
  '#a78bfa', // violet-400
  '#34d399', // emerald-400 alt
  '#fb923c', // orange-400
  '#2dd4bf', // teal-400
  '#facc15', // yellow-400
  '#60a5fa', // blue-400
  '#c084fc', // purple-400
  '#a3e635', // lime-400
];

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function getAtlasColor(id: string): string {
  return ATLAS_PALETTE[hashString(id) % ATLAS_PALETTE.length];
}

export const EMPTY_GEOJSON: FeatureCollection<Geometry> = {
  type: 'FeatureCollection',
  features: [],
};

let cachedCountriesGeoJSON: FeatureCollection<Geometry> | null = null;

export function getCountriesGeoJSON(): FeatureCollection<Geometry> {
  if (cachedCountriesGeoJSON) return cachedCountriesGeoJSON;

  const topology = worldAtlasRaw as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;

  const fc = feature(topology, topology.objects.countries) as FeatureCollection<
    Geometry,
    { name?: string }
  >;

  const enrichedFeatures: Feature<Geometry>[] = fc.features
    .filter((f) => {
      const rawId = f.id ? String(f.id).padStart(3, '0') : '';
      return rawId !== '010';
    })
    .map((f, idx) => {
      const rawName = f.properties?.name || '';
      let countryId = f.id ? String(f.id).padStart(3, '0') : '';
      if (rawName === 'Kosovo') {
        countryId = 'XKX';
      }
      const country = COUNTRIES_BY_ID[countryId];
      return {
        type: 'Feature',
        id: idx + 1,
        geometry: f.geometry,
        properties: {
          countryId: country ? country.id : `TERR_${idx}`,
          isSovereign: Boolean(country),
          name: country ? country.name : rawName,
          capital: country ? country.capital : '',
          continent: country ? country.continent : '',
          subregion: country ? country.subregion : '',
          atlasColor: country ? getAtlasColor(country.id) : '#334155',
        },
      };
    });

  cachedCountriesGeoJSON = {
    type: 'FeatureCollection',
    features: enrichedFeatures,
  };
  return cachedCountriesGeoJSON;
}

let cachedSpainCCAAGeoJSON: FeatureCollection<Geometry> | null = null;

export function getSpainCCAAGeoJSON(): FeatureCollection<Geometry> {
  if (cachedSpainCCAAGeoJSON) return cachedSpainCCAAGeoJSON;

  const topology = spainCCAARaw as unknown as Topology<{
    autonomous_regions: GeometryCollection<{ name?: string }>;
  }>;

  const fc = feature(topology, topology.objects.autonomous_regions) as FeatureCollection<
    Geometry,
    { name?: string }
  >;

  const enriched: Feature<Geometry>[] = fc.features
    .map((f, idx) => {
      const ine = String(f.id ?? '').padStart(2, '0');
      const sub = SPAIN_CCAA_BY_INE[ine];
      if (!sub) return null;
      return {
        type: 'Feature' as const,
        id: idx + 1,
        geometry: f.geometry,
        properties: {
          subdivisionId: sub.id,
          name: sub.name,
          capital: sub.capital,
          atlasColor: getAtlasColor(sub.id),
        },
      };
    })
    .filter((f): f is NonNullable<typeof f> => f !== null);

  cachedSpainCCAAGeoJSON = {
    type: 'FeatureCollection',
    features: enriched,
  };
  return cachedSpainCCAAGeoJSON;
}

let cachedSpainProvincesGeoJSON: FeatureCollection<Geometry> | null = null;

export function getSpainProvincesGeoJSON(): FeatureCollection<Geometry> {
  if (cachedSpainProvincesGeoJSON) return cachedSpainProvincesGeoJSON;

  const topology = spainProvincesRaw as unknown as Topology<{
    provinces: GeometryCollection<{ name?: string }>;
  }>;

  const fc = feature(topology, topology.objects.provinces) as FeatureCollection<
    Geometry,
    { name?: string }
  >;

  const enriched: Feature<Geometry>[] = fc.features
    .map((f, idx) => {
      const ine = String(f.id ?? '').padStart(2, '0');
      const sub = SPAIN_PROVINCES_BY_INE[ine];
      if (!sub) return null;
      return {
        type: 'Feature' as const,
        id: idx + 1,
        geometry: f.geometry,
        properties: {
          subdivisionId: sub.id,
          name: sub.name,
          capital: sub.capital,
          atlasColor: getAtlasColor(sub.id),
        },
      };
    })
    .filter((f): f is NonNullable<typeof f> => f !== null);

  cachedSpainProvincesGeoJSON = {
    type: 'FeatureCollection',
    features: enriched,
  };
  return cachedSpainProvincesGeoJSON;
}

let cachedGraticule: FeatureCollection<LineString> | null = null;

export function getGraticuleGeoJSON(): FeatureCollection<LineString> {
  if (cachedGraticule) return cachedGraticule;
  const features: Feature<LineString>[] = [];

  for (let lng = -180; lng < 180; lng += 30) {
    const coords: [number, number][] = [];
    for (let lat = -80; lat <= 80; lat += 4) {
      coords.push([lng, lat]);
    }
    features.push({
      type: 'Feature',
      properties: { kind: lng === 0 ? 'prime' : 'grid' },
      geometry: { type: 'LineString', coordinates: coords },
    });
  }

  for (let lat = -60; lat <= 60; lat += 30) {
    const coords: [number, number][] = [];
    for (let lng = -180; lng <= 180; lng += 4) {
      coords.push([lng, lat]);
    }
    features.push({
      type: 'Feature',
      properties: { kind: lat === 0 ? 'equator' : 'grid' },
      geometry: { type: 'LineString', coordinates: coords },
    });
  }

  cachedGraticule = { type: 'FeatureCollection', features };
  return cachedGraticule;
}

export function getSpainSubdivisionsForRegion(region: RegionPreset): SpainSubdivision[] {
  if (region.scope === 'spain-ccaa') {
    return SPAIN_CCAA;
  }
  if (region.scope === 'spain-provinces') {
    if (region.spainZone) {
      return SPAIN_PROVINCES.filter((p) => p.zone === region.spainZone);
    }
    return SPAIN_PROVINCES;
  }
  return [];
}

export function getCountriesForRegion(
  region: RegionPreset,
  customCountryIds?: string[]
): Country[] {
  if (customCountryIds && customCountryIds.length > 0) {
    const set = new Set(customCountryIds);
    return COUNTRIES.filter((c) => set.has(c.id));
  }
  if (region.scope === 'spain-ccaa' || region.scope === 'spain-provinces') {
    return COUNTRIES.filter((c) => c.id === '724');
  }
  if (region.id === 'world') return COUNTRIES;
  if (region.subregion) {
    return COUNTRIES.filter((c) => c.subregion === region.subregion);
  }
  if (region.continent) {
    return COUNTRIES.filter((c) => c.continent === region.continent);
  }
  return COUNTRIES;
}

export function getCitiesForRegion(
  region: RegionPreset,
  customCountryIds?: string[]
): City[] {
  if (customCountryIds && customCountryIds.length > 0) {
    const set = new Set(customCountryIds);
    const matching = CITIES.filter((c) => set.has(c.countryId));
    if (matching.length > 0) return matching;
    return COUNTRIES.filter((c) => set.has(c.id)).map((c) => ({
      id: `cap-${c.id}`,
      name: c.capital,
      countryId: c.id,
      countryName: c.name,
      iso2: c.iso2,
      coords: c.capitalCoords,
      continent: c.continent,
      subregion: c.subregion,
      isCapital: true,
    }));
  }
  if (region.scope === 'spain-ccaa' || region.scope === 'spain-provinces') {
    return SPAIN_CITIES;
  }
  if (region.id === 'world') return CITIES;
  if (region.subregion) {
    return CITIES.filter((c) => c.subregion === region.subregion);
  }
  if (region.continent) {
    return CITIES.filter((c) => c.continent === region.continent);
  }
  return CITIES;
}

export function buildPinGeoJSON(
  items: { id: string; label: string; coords: [number, number]; outcome: ItemOutcome; isTargetPulse?: boolean }[]
): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: items.map((item, idx) => ({
      type: 'Feature',
      id: idx + 1,
      geometry: {
        type: 'Point',
        coordinates: item.coords,
      },
      properties: {
        itemId: item.id,
        label: item.label,
        outcome: item.outcome,
        isTargetPulse: item.isTargetPulse ? 1 : 0,
      },
    })),
  };
}

export function iso2ToFlag(iso2: string): string {
  if (!iso2 || iso2.length !== 2) return '🌍';
  const upper = iso2.toUpperCase();
  const cp1 = 0x1f1e6 + upper.charCodeAt(0) - 65;
  const cp2 = 0x1f1e6 + upper.charCodeAt(1) - 65;
  return String.fromCodePoint(cp1, cp2);
}

export function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const OUTCOME_COLORS: Record<ItemOutcome, string> = {
  pending: '#6ee7b7',
  first: '#22c55e',
  second: '#facc15',
  third: '#fb923c',
  failed: '#ef4444',
};

export function getContinentLabel(continent: string): string {
  switch (continent) {
    case 'europa':
      return 'Europa';
    case 'asia':
      return 'Asia';
    case 'africa':
      return 'África';
    case 'america':
      return 'América';
    case 'oceania':
      return 'Oceanía';
    default:
      return 'Mundo';
  }
}

export function getSubregionLabel(subregion: string): string {
  const map: Record<string, string> = {
    'europa-occidental': 'Europa Occidental',
    'europa-norte': 'Europa del Norte',
    'europa-sur': 'Europa del Sur',
    'europa-oriental': 'Europa Oriental',
    'asia-este': 'Asia del Este',
    'asia-sureste': 'Sudeste Asiático',
    'asia-sur': 'Asia del Sur',
    'asia-central': 'Asia Central',
    'medio-oriente': 'Medio Oriente',
    'africa-norte': 'Norte de África',
    'africa-occidental': 'África Occidental',
    'africa-oriental': 'África Oriental',
    'africa-central': 'África Central',
    'africa-sur': 'África del Sur',
    'america-norte': 'América del Norte',
    'america-central-caribe': 'Centroamérica y Caribe',
    'america-sur': 'América del Sur',
    oceania: 'Oceanía',
  };
  return map[subregion] || subregion;
}
