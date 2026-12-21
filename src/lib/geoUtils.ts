import { getLang } from './i18n';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Feature, Geometry, LineString, Point, Position } from 'geojson';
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

// ==================== SANEAMIENTO GEOMÉTRICO (RFC 7946 + ANTIMERIDIANO ±180°) ====================
// Corrige dos causas clásicas de artefactos sobre el océano en MapLibre Globe:
// 1) Polígonos que cruzan ±180° (Rusia, Fiyi) sin partir → generaban bandas cruzando el mar.
// 2) Anillos con sentido horario invertido (world-atlas / es-atlas siguen convención D3 en vez de RFC 7946).

type Pt = [number, number];

function signedRingArea(ring: Pt[]): number {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return area / 2;
}

function cleanAndWindRing(raw: Position[], isExterior: boolean): Pt[] | null {
  if (!raw || raw.length < 3) return null;
  const pts: Pt[] = [];
  for (let i = 0; i < raw.length; i++) {
    const lng = Math.max(-179.999, Math.min(179.999, raw[i][0]));
    const lat = Math.max(-84.5, Math.min(84.5, raw[i][1]));
    const prev = pts[pts.length - 1];
    if (!prev || Math.abs(lng - prev[0]) > 1e-7 || Math.abs(lat - prev[1]) > 1e-7) {
      pts.push([lng, lat]);
    }
  }
  if (pts.length < 3) return null;
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (Math.abs(first[0] - last[0]) > 1e-7 || Math.abs(first[1] - last[1]) > 1e-7) {
    pts.push([first[0], first[1]]);
  } else {
    pts[pts.length - 1] = [first[0], first[1]];
  }
  if (pts.length < 4) return null;

  const area = signedRingArea(pts);
  if (Math.abs(area) < 1e-9) return null;

  // RFC 7946: exterior = antihorario (area > 0), hueco interior = horario (area < 0)
  if ((isExterior && area < 0) || (!isExterior && area > 0)) {
    pts.reverse();
  }
  return pts;
}

function hasAntimeridianJump(ring: Position[]): boolean {
  for (let i = 1; i < ring.length; i++) {
    if (Math.abs(ring[i][0] - ring[i - 1][0]) > 180) {
      return true;
    }
  }
  return false;
}

function clipRingByMeridian180(unwrapped: Pt[], keepEast: boolean): Pt[] {
  const out: Pt[] = [];
  const inside = (p: Pt) => (keepEast ? p[0] <= 180 : p[0] >= 180);
  const intersect = (a: Pt, b: Pt): Pt => {
    const dx = b[0] - a[0];
    const t = Math.abs(dx) < 1e-12 ? 0 : (180 - a[0]) / dx;
    return [180, a[1] + (b[1] - a[1]) * t];
  };

  // Ignorar el último punto si cierra con el primero para recorrer aristas una vez
  const len =
    unwrapped.length > 1 &&
    unwrapped[0][0] === unwrapped[unwrapped.length - 1][0] &&
    unwrapped[0][1] === unwrapped[unwrapped.length - 1][1]
      ? unwrapped.length - 1
      : unwrapped.length;

  for (let i = 0; i < len; i++) {
    const a = unwrapped[i];
    const b = unwrapped[(i + 1) % len];
    const aIn = inside(a);
    const bIn = inside(b);

    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      out.push(intersect(a, b));
    } else if (!aIn && bIn) {
      out.push(intersect(a, b));
      out.push(b);
    }
  }
  return out;
}

function sanitizePolygon(poly: Position[][]): Pt[][][] {
  if (!poly || poly.length === 0) return [];
  const exterior = poly[0];
  const holes = poly.slice(1);

  if (!hasAntimeridianJump(exterior)) {
    const cleanedExt = cleanAndWindRing(exterior, true);
    if (!cleanedExt) return [];
    const cleanedHoles = holes
      .map((h) => cleanAndWindRing(h, false))
      .filter((h): h is Pt[] => h !== null);
    return [[cleanedExt, ...cleanedHoles]];
  }

  // Desenvolver coordenadas cruzando 180°: longitudes negativas pasan a [180, 360)
  const unwrapped: Pt[] = exterior.map(([lng, lat]) => [lng < 0 ? lng + 360 : lng, lat]);

  const eastRaw = clipRingByMeridian180(unwrapped, true);
  const westRaw = clipRingByMeridian180(unwrapped, false).map<Pt>(([lng, lat]) => [
    lng - 360,
    lat,
  ]);

  const eastRing = cleanAndWindRing(eastRaw, true);
  const westRing = cleanAndWindRing(westRaw, true);

  const eastHoles: Pt[][] = [];
  const westHoles: Pt[][] = [];
  for (const h of holes) {
    const cleaned = cleanAndWindRing(h, false);
    if (!cleaned) continue;
    const avgLng = cleaned.reduce((acc, p) => acc + p[0], 0) / cleaned.length;
    if (avgLng >= 0) eastHoles.push(cleaned);
    else westHoles.push(cleaned);
  }

  const result: Pt[][][] = [];
  if (eastRing) result.push([eastRing, ...eastHoles]);
  if (westRing) result.push([westRing, ...westHoles]);
  return result;
}

function sanitizeGeometry(geometry: Geometry): Geometry | null {
  if (geometry.type === 'Polygon') {
    const polys = sanitizePolygon(geometry.coordinates);
    if (polys.length === 0) return null;
    if (polys.length === 1) return { type: 'Polygon', coordinates: polys[0] };
    return { type: 'MultiPolygon', coordinates: polys };
  }
  if (geometry.type === 'MultiPolygon') {
    const allPolys: Pt[][][] = [];
    for (const poly of geometry.coordinates) {
      allPolys.push(...sanitizePolygon(poly));
    }
    if (allPolys.length === 0) return null;
    return { type: 'MultiPolygon', coordinates: allPolys };
  }
  return geometry;
}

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

  const enrichedFeatures: Feature<Geometry>[] = [];

  fc.features.forEach((f, idx) => {
    const rawId = f.id ? String(f.id).padStart(3, '0') : '';
    if (rawId === '010') return; // Omitir Antártida

    const cleanGeom = sanitizeGeometry(f.geometry);
    if (!cleanGeom) return;

    const rawName = f.properties?.name || '';
    let countryId = rawId;
    if (rawName === 'Kosovo') {
      countryId = 'XKX';
    }
    const country = COUNTRIES_BY_ID[countryId];
    enrichedFeatures.push({
      type: 'Feature',
      id: idx + 1,
      geometry: cleanGeom,
      properties: {
        countryId: country ? country.id : `TERR_${idx}`,
        isSovereign: Boolean(country),
        name: country ? country.name : rawName,
        capital: country ? country.capital : '',
        continent: country ? country.continent : '',
        subregion: country ? country.subregion : '',
        atlasColor: country ? getAtlasColor(country.id) : '#334155',
      },
    });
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

  const enriched: Feature<Geometry>[] = [];
  fc.features.forEach((f, idx) => {
    const ine = String(f.id ?? '').padStart(2, '0');
    const sub = SPAIN_CCAA_BY_INE[ine];
    if (!sub) return;
    const cleanGeom = sanitizeGeometry(f.geometry);
    if (!cleanGeom) return;
    enriched.push({
      type: 'Feature',
      id: idx + 1,
      geometry: cleanGeom,
      properties: {
        subdivisionId: sub.id,
        name: sub.name,
        capital: sub.capital,
        atlasColor: getAtlasColor(sub.id),
      },
    });
  });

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

  const enriched: Feature<Geometry>[] = [];
  fc.features.forEach((f, idx) => {
    const ine = String(f.id ?? '').padStart(2, '0');
    const sub = SPAIN_PROVINCES_BY_INE[ine];
    if (!sub) return;
    const cleanGeom = sanitizeGeometry(f.geometry);
    if (!cleanGeom) return;
    enriched.push({
      type: 'Feature',
      id: idx + 1,
      geometry: cleanGeom,
      properties: {
        subdivisionId: sub.id,
        name: sub.name,
        capital: sub.capital,
        atlasColor: getAtlasColor(sub.id),
      },
    });
  });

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

  for (let lng = -150; lng <= 180; lng += 30) {
    const safeLng = lng === 180 ? 179.9 : lng;
    const coords: [number, number][] = [];
    for (let lat = -78; lat <= 78; lat += 4) {
      coords.push([safeLng, lat]);
    }
    features.push({
      type: 'Feature',
      properties: { kind: lng === 0 ? 'prime' : 'grid' },
      geometry: { type: 'LineString', coordinates: coords },
    });
  }

  for (let lat = -60; lat <= 60; lat += 30) {
    const coords: [number, number][] = [];
    for (let lng = -179.5; lng <= 179.5; lng += 4) {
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
  if (getLang() === 'en') return ({ europa: 'Europe', asia: 'Asia', africa: 'Africa', america: 'Americas', oceania: 'Oceania' } as Record<string, string>)[continent] ?? 'World';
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
  if (getLang() === 'en') {
    const en: Record<string, string> = {
      'europa-occidental': 'Western Europe', 'europa-norte': 'Northern Europe', 'europa-sur': 'Southern Europe', 'europa-oriental': 'Eastern Europe',
      'asia-este': 'East Asia', 'asia-sureste': 'Southeast Asia', 'asia-sur': 'South Asia', 'asia-central': 'Central Asia', 'medio-oriente': 'Middle East',
      'africa-norte': 'North Africa', 'africa-occidental': 'West Africa', 'africa-oriental': 'East Africa', 'africa-central': 'Central Africa', 'africa-sur': 'Southern Africa',
      'america-norte': 'North America', 'america-central-caribe': 'Central America and Caribbean', 'america-sur': 'South America', oceania: 'Oceania',
    };
    return en[subregion] || map[subregion] || subregion;
  }
  return map[subregion] || subregion;
}
