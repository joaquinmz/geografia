import { loadIndex } from '../data';
import type { HistoryPoint } from '../types';
import type { LngLat } from './types';

/** Lugar del mapa de Historia que corresponde a un marcador de la clase. */
export interface PlaceMatch {
  point: HistoryPoint;
  /** El nombre coincide; si no, es solo un sitio importante de al lado. */
  same: boolean;
}

const plain = (s: string | null | undefined) =>
  (s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .trim();

/** Sin fecha conocida, estos casi siempre son de los dos últimos siglos. */
const RECENT = /^(museo|universidad|estación|estadio|aeropuerto|centro histórico|galería)/i;

const km = (a: LngLat, b: LngLat) => {
  const k = Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180);
  return 111 * Math.hypot((a[0] - b[0]) * k, a[1] - b[1]);
};

/** `a` contiene `b` como palabras enteras («Roma» no es «Museo Romano»). */
const has = (a: string, b: string) => b.length > 2 && ` ${a} `.includes(` ${b} `);

/**
 * Busca por nombre a menos de 40 km y, si no hay, el sitio más importante a menos de 15 km.
 * Nada posterior a la escena: en la Roma de Augusto no pinta nada un museo de 1889.
 */
export async function matchPlace(label: string, at: LngLat, year?: number): Promise<PlaceMatch | null> {
  const name = plain(label);
  const near = (await loadIndex())
    .filter((p) => Math.abs(p.lat - at[1]) < 0.4 && p.n && (year == null || (p.y0 == null ? !RECENT.test(p.n) : p.y0 <= year)))
    .map((p) => ({ p, d: km(at, [p.lon, p.lat]) }))
    .filter((x) => x.d < 40)
    .sort((a, b) => a.p.r - b.p.r || a.d - b.d);
  const same =
    near.find(({ p }) => plain(p.n) === name) ??
    near.find(({ p }) => has(plain(p.n), name) || has(name, plain(p.n)));
  if (same) return { point: same.p, same: true };
  const other = near.find((x) => x.d < 15 && x.p.r <= 3);
  return other ? { point: other.p, same: false } : null;
}
