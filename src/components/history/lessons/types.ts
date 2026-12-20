import type { Text } from '../../../lib/i18n';

export type LngLat = [number, number];

export interface LessonArrow {
  path: LngLat[];
  color?: string;
  /** Retraso en ms dentro de la escena (para que no salgan todas a la vez). */
  delay?: number;
}

export interface LessonScene {
  title?: Text;
  camera: { center: LngLat; zoom: number; bearing?: number; pitch?: number; duration?: number };
  /** Fecha de la escena: años antes del presente (prehistoria) o año (negativo = a. C.). */
  ago?: number;
  year?: number;
  text: Text;
  /** Países resaltados (countryId de geoUtils: código ISO numérico). */
  highlight?: string[];
  arrows?: LessonArrow[];
  /** Borra las flechas de escenas anteriores. */
  clear?: boolean;
  markers?: { at: LngLat; label: Text; approx?: boolean }[];
  photo?: { thumb: string; author: string; license: string; licenseUrl?: string | null; pageUrl: string };
}

export interface Lesson {
  id: string;
  title: Text;
  era: { ago?: [number, number]; year?: [number, number] };
  scenes: LessonScene[];
  sources: { lang: string; title: string; url: string; rev: number | null }[];
  summary?: { es: string[]; en: string[] };
}
