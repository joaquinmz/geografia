import type { Text } from '../../../lib/i18n';

export type LngLat = [number, number];

export interface LessonArrow {
  path: LngLat[];
  color?: string;
  /** Retraso en ms dentro de la escena (para que no salgan todas a la vez). */
  delay?: number;
  /** Emoji que viaja en la punta (⛵ barco, 🐘 elefantes, ✈️ avión, 🪖 ejército…). */
  icon?: string;
  dashed?: boolean;
  /** Duración del recorrido en ms (por defecto 2600). */
  ms?: number;
}

export interface LessonZone { ids: string[]; color: string; label?: Text }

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
  /** Grupos de países con color propio (Aliados en azul, Eje en rojo…), con leyenda. */
  zones?: LessonZone[];
  markers?: { at: LngLat; label: Text; approx?: boolean; kind?: 'battle' | 'city' | 'star' }[];
  /** Rótulo de cine que ocupa la pantalla al empezar la escena (una fecha, un capítulo…). */
  card?: Text;
  /** Cifra destacada que se anima contando. */
  stat?: { value: number; unit?: Text; label: Text };
  /** Pregunta para pensar: la escena se para hasta que eliges, y luego se explica. */
  ask?: { q: Text; options: Text[]; answer: number; reveal: Text };
  photo?: { thumb: string; author: string; license: string; licenseUrl?: string | null; pageUrl: string };
  /** Fotos y vídeos extra de los artículos (Commons), repartidos por el script al construir: modo documental. */
  media?: LessonMedia[];
}

export interface LessonMedia {
  type: 'image' | 'video';
  /** Imagen (o fotograma del vídeo) a 1280 px. */
  thumb?: string | null;
  /** Vídeo WebM. */
  src?: string;
  author: string;
  license: string;
  pageUrl: string;
  /** Archivo de procedencia: Wikimedia Commons, NASA o Internet Archive. */
  from?: string;
  /** Pie de foto del artículo de Wikipedia, en el idioma de ese artículo. */
  caption?: { es?: string; en?: string };
  /** Vídeo comprobado: es de este tema. Sin esto (o sin estar en videos.ts) el reproductor no lo enseña. */
  checked?: boolean;
}

export interface LessonBook {
  title: string;
  author: string;
  year?: number;
}

export interface Lesson {
  id: string;
  title: Text;
  era: { ago?: [number, number]; year?: [number, number] };
  /** Aspecto del mapa: pizarra (por defecto), pergamino (Antigüedad) o noche (guerras modernas). */
  style?: 'slate' | 'parchment' | 'night';
  scenes: LessonScene[];
  sources: { lang: string; title: string; url: string; rev: number | null }[];
  books?: LessonBook[];
  summary?: { es: string[]; en: string[] };
}
