export type ContinentId = 'europa' | 'asia' | 'africa' | 'america' | 'oceania';

export type SubregionId =
  | 'europa-occidental'
  | 'europa-norte'
  | 'europa-sur'
  | 'europa-oriental'
  | 'asia-este'
  | 'asia-sureste'
  | 'asia-sur'
  | 'asia-central'
  | 'medio-oriente'
  | 'africa-norte'
  | 'africa-occidental'
  | 'africa-oriental'
  | 'africa-central'
  | 'africa-sur'
  | 'america-norte'
  | 'america-central-caribe'
  | 'america-sur'
  | 'oceania';

export type QuizMode = 'countries' | 'capitals' | 'cities' | 'explore';
export type PlayableQuizMode = 'countries' | 'capitals' | 'cities';
export type RegionScope = 'world' | 'spain-ccaa' | 'spain-provinces';

export interface Country {
  /** ISO 3166-1 numeric string padded to 3 digits, matching world-atlas */
  id: string;
  iso2: string;
  name: string;
  capital: string;
  capitalCoords: [number, number]; // [lng, lat]
  center: [number, number]; // [lng, lat]
  continent: ContinentId;
  subregion: SubregionId;
  isMicrostate?: boolean;
  populationM?: number;
  areaKm2?: number;
}

export interface SpainSubdivision {
  /** Prefixed id: 'es-ca-01' for CCAA or 'es-pr-01' for Provinces */
  id: string;
  /** Raw INE 2-digit code matching es-atlas */
  ineCode: string;
  kind: 'ccaa' | 'province';
  name: string;
  capital: string;
  capitalCoords: [number, number];
  center: [number, number];
  parentName: string; // 'España' for CCAA, or Comunidad Autónoma name for Province
  zone: 'norte' | 'centro' | 'sur-islas';
  needsPin?: boolean;
  populationM?: number;
  areaKm2?: number;
}

export interface City {
  id: string;
  name: string;
  countryId: string;
  countryName: string;
  iso2: string;
  coords: [number, number]; // [lng, lat]
  continent: ContinentId;
  subregion: SubregionId;
  isCapital?: boolean;
  populationM?: number;
}

export interface RegionPreset {
  id: string;
  name: string;
  shortName: string;
  description: string;
  group: 'mundo' | 'espana' | ContinentId;
  scope?: RegionScope;
  spainZone?: 'norte' | 'centro' | 'sur-islas';
  continent?: ContinentId;
  subregion?: SubregionId;
  camera: {
    center: [number, number];
    zoom: number;
  };
  accent: string;
}

export type ItemOutcome = 'pending' | 'first' | 'second' | 'third' | 'failed';

export interface QuizScoreRecord {
  id: string;
  regionId: string;
  mode: PlayableQuizMode;
  scorePercent: number;
  durationMs: number;
  totalItems: number;
  firstTryCount: number;
  mistakesCount: number;
  createdAt: string;
  synced?: boolean;
}

export interface CustomQuiz {
  id: string;
  title: string;
  mode: PlayableQuizMode;
  countryIds: string[];
  createdAt: string;
}
