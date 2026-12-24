import type { Text } from '../../../lib/i18n';
import type { LngLat } from './types';

/**
 * Película de una clase: un guion narrado en inglés donde cada plano dura lo que tarda en decirse.
 * Todos los textos van en inglés y en español: el espectador elige el idioma de los subtítulos.
 * El guion está en data/history/films/ y scripts/history/film.py le pone voz, música y tiempos.
 */
/** Cuadro, foto o vídeo de Wikimedia Commons. */
export interface FilmMedia {
  url: string;
  file: string;
  author: string;
  license: string;
  caption: Text;
}

/** Encuadre: centro (0–1) y parte de la altura de la imagen que se ve (1 = entera). */
export type Frame = [x: number, y: number, height: number];
/** Encuadre del mapa: longitud, latitud y zoom. */
export type MapFrame = [lon: number, lat: number, zoom: number];

export interface FilmShot {
  t0: number;
  t1: number;
  lines: (Text & { t0: number; t1: number })[];
  image?: string;
  from?: Frame;
  to?: Frame;
  /** Metraje real, sin su sonido, desde el segundo `start`. Si no carga, se ve `image`. */
  video?: string;
  start?: number;
  map?: {
    year: number;
    from: MapFrame;
    to: MapFrame;
    /** Un camino, o varios que se dibujan a la vez. */
    route?: LngLat[] | LngLat[][];
    /** Borra los caminos de los planos anteriores, que si no se quedan dibujados más tenues. */
    clear?: 1;
    marks?: { at: LngLat; label?: Text }[];
    date?: Text;
  };
  title?: Text;
  subtitle?: Text;
  chapter?: Text;
  /** Las frases entre comillas de este plano salen en grande. */
  quote?: 1;
  /** Corte seco, con golpe de tambor. */
  cut?: 'hit';
  /** Al acabar el plano, la película espera a que se elija. No puntúa: el plano siguiente cuenta qué pasó. */
  ask?: { q: Text; options: { text: Text; echo: Text }[] };
}

export interface Film {
  id: string;
  voice: string;
  duration: number;
  /** Estados que van en color en el mapa (nombre en Cliopatria → color). */
  heroes: Record<string, string>;
  images: Record<string, FilmMedia>;
  videos?: Record<string, FilmMedia>;
  music?: { title: string; author: string; license: string; url: string }[];
  shots: FilmShot[];
}

let films: string[] = [];
/** ¿Tiene película esta clase? */
export const hasFilm = (id: string) => films.includes(id);

/** Lista de clases con película; la escribe scripts/history/film.py. */
export async function loadFilms() {
  try {
    const res = await fetch('/history/films/index.json');
    if (res.ok) films = await res.json();
  } catch {
    // Sin la lista, las clases se abren como siempre.
  }
}

export async function loadFilm(id: string): Promise<Film | null> {
  if (!hasFilm(id)) return null;
  try {
    const res = await fetch(`/history/films/${id}.json`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** Arranque y frenada suaves, casi lineal en medio: movimiento de cámara. */
export const glide = (k: number) => k * k * (3 - 2 * k) * 0.55 + k * 0.45;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Transformación CSS que encuadra `frame` en la pantalla sin dejar nunca un borde vacío. */
export function frameTransform(from: Frame, to: Frame, k: number, img: { w: number; h: number }, view: { w: number; h: number }) {
  // La altura se interpola en proporción, para que el acercamiento se vea a velocidad constante.
  const height = from[2] * (to[2] / from[2]) ** k;
  const scale = Math.max(view.h / (height * img.h), view.w / img.w, view.h / img.h);
  const place = (c: number, size: number, room: number) => clamp(room / 2 - c * size * scale, room - size * scale, 0);
  return `translate3d(${place(mix(from[0], to[0], k), img.w, view.w).toFixed(2)}px, ${place(mix(from[1], to[1], k), img.h, view.h).toFixed(2)}px, 0) scale(${scale.toFixed(5)})`;
}

export const mapFrame = (from: MapFrame, to: MapFrame, k: number): MapFrame => [mix(from[0], to[0], k), mix(from[1], to[1], k), mix(from[2], to[2], k)];

export const clockText = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
