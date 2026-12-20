// Elige qué candidatos entran en el mapa: reparto por país y categoría, sin red.
import { countryOf } from '../lib/countries.mjs';
import { haversineKm } from '../lib/geo.mjs';
import { CLASSES, EXTRA_CLASSES } from './classes.mjs';

// Reparto: como mucho PER_COUNTRY lugares por país y PER_CAT por categoría dentro de un país.
export const PER_COUNTRY = 60;
export const PER_CAT = 18;
const SEA_MAX = 60;
const UNESCO_BONUS = 25;

export function select(cands, curatedQids) {
  const byClass = Object.fromEntries([...EXTRA_CLASSES, ...CLASSES].map((c) => [c.q, c]));
  const pool = [];
  for (const k of cands) {
    if (curatedQids.has(k.qid)) continue;
    const cls = k.cls ? byClass[k.cls] : null;
    // Los de la consulta "thin" (países con pocos lugares) ya vienen con umbral bajo.
    if (cls && !k.thin && k.sl < cls.min && !k.unesco) continue;
    const meta = cls ?? { cat: 'monumentos', type: 'monumento' };
    const country = countryOf(k.lat, k.lon);
    if (!country && !meta.sea) continue;
    pool.push({ ...k, cat: meta.cat, type: meta.type, sea: Boolean(meta.sea), country: country ?? 'mar', score: k.sl + (k.unesco ? UNESCO_BONUS : 0) });
  }
  const groups = new Map();
  for (const p of pool) (groups.get(p.country) ?? groups.set(p.country, []).get(p.country)).push(p);
  const out = [];
  for (const [country, list] of groups) {
    list.sort((a, b) => b.score - a.score || a.qid.localeCompare(b.qid));
    const cap = country === 'mar' ? SEA_MAX : PER_COUNTRY;
    const perCat = {};
    const chosen = [];
    for (const p of list) {
      if (chosen.length >= cap) break;
      if ((perCat[p.cat] ?? 0) >= PER_CAT) continue;
      // Mismo sitio que otro ya elegido (p. ej. un castillo y su conjunto Unesco): nos quedamos con el primero.
      if (chosen.some((q) => haversineKm(p.lat, p.lon, q.lat, q.lon) < 0.3)) continue;
      perCat[p.cat] = (perCat[p.cat] ?? 0) + 1;
      chosen.push(p);
    }
    // Rango por posición dentro del país: los 2 primeros se ven desde lejos.
    chosen.forEach((p, i) => out.push({
      qid: p.qid, cat: p.cat, type: p.type, rank: i < 2 ? 2 : i < 10 ? 3 : 4,
      country: p.country === 'mar' ? null : p.country, ...(p.sea && { sea: true }), ...(p.unesco && { unesco: true }),
    }));
  }
  return out.sort((a, b) => a.qid.localeCompare(b.qid, 'en', { numeric: true }));
}

