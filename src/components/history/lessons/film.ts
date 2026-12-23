import type { LngLat } from './types';

/**
 * Película de una clase: un guion narrado donde cada plano dura lo que tarda en decirse.
 * El guion está en data/history/films/ y scripts/history/film.py le pone voz, música y tiempos.
 */
export interface FilmImage {
  url: string;
  file: string;
  author: string;
  license: string;
  caption: string;
}

/** Encuadre: centro (0–1) y parte de la altura de la imagen que se ve (1 = entera). */
export type Frame = [x: number, y: number, height: number];
/** Encuadre del mapa: longitud, latitud y zoom. */
export type MapFrame = [lon: number, lat: number, zoom: number];

export interface FilmShot {
  t0: number;
  t1: number;
  lines: { t0: number; t1: number; text: string }[];
  image?: string;
  from?: Frame;
  to?: Frame;
  map?: {
    year: number;
    from: MapFrame;
    to: MapFrame;
    route?: LngLat[];
    marks?: { at: LngLat; label: string }[];
    date?: string;
  };
  title?: string;
  subtitle?: string;
  chapter?: string;
  /** Las frases entre «» de este plano salen en grande. */
  quote?: 1;
  /** Corte seco, con golpe de tambor. */
  cut?: 'hit';
  /** Al acabar el plano, la película espera a que se elija. No puntúa: el plano siguiente cuenta qué pasó. */
  ask?: { q: string; options: string[] };
}

export interface Film {
  id: string;
  voice: string;
  duration: number;
  images: Record<string, FilmImage>;
  shots: FilmShot[];
}

/** Clases que ya tienen película (por ahora solo en español). */
const FILMS = ['13-alejandro'];

export async function loadFilm(id: string): Promise<Film | null> {
  if (!FILMS.includes(id)) return null;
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
