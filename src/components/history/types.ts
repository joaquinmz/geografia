export interface HistoryPoint {
  id: string;
  c: string; // categoría
  t: string; // tipo (icono)
  r: 1 | 2 | 3 | 4; // importancia: decide desde qué zoom se ve
  n: string;
  lat: number;
  lon: number;
  y0: number | null;
  y1: number | null;
  k: string | null; // país (id numérico de src/data/countries.ts)
  p?: string; // miniatura de 120 px (solo los más importantes)
}

export interface HistoryDetail {
  name: string;
  date: string | null;
  summary: string;
  /** Idioma del texto (solo si no es español). */
  lang?: 'en';
  quote: boolean; // true = inicio del artículo de Wikipedia citado tal cual
  photo: { thumb: string; author: string; license: string; licenseUrl: string | null; pageUrl: string } | null;
  wikipedia: string;
  further: { kind: 'libro' | 'documental' | 'película'; title: string; author?: string; year?: number; url: string } | null;
  sources: { kind: 'wikidata' | 'wikipedia'; id?: string; url: string; rev?: number; fetched: string }[];
}
