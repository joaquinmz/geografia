// País de un punto a partir de sus coordenadas (fronteras de world-atlas, sin red).
// Devuelve el id numérico ISO 3166 que usa también src/data/countries.ts.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { feature } from 'topojson-client';
import { ROOT } from './config.mjs';
import { haversineKm } from './geo.mjs';

const require = createRequire(import.meta.url);
let shapes = null;
let names = null;

function load() {
  if (!shapes) {
    const topo = require('world-atlas/countries-50m.json');
    shapes = feature(topo, topo.objects.countries).features
      .filter((f) => f.id)
      .map((f) => {
        const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
        // Caja envolvente para descartar rápido.
        let [x0, y0, x1, y1] = [180, 90, -180, -90];
        for (const p of polys) for (const [x, y] of p[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        return { id: f.id, polys, box: [x0, y0, x1, y1] };
      });
  }
  return shapes;
}

function inRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** id del país que contiene el punto, o el más cercano a menos de maxKm (costas, islas pequeñas, mar cercano). */
export function countryOf(lat, lon, maxKm = 60) {
  for (const s of load()) {
    const [x0, y0, x1, y1] = s.box;
    if (lon < x0 || lon > x1 || lat < y0 || lat > y1) continue;
    if (s.polys.some((p) => inRing(lon, lat, p[0]) && !p.slice(1).some((h) => inRing(lon, lat, h)))) return s.id;
  }
  let best = null;
  let bestD = maxKm;
  for (const s of load()) {
    const [x0, y0, x1, y1] = s.box;
    if (lon < x0 - 2 || lon > x1 + 2 || lat < y0 - 2 || lat > y1 + 2) continue;
    for (const p of s.polys) for (const [x, y] of p[0]) {
      const d = haversineKm(lat, lon, y, x);
      if (d < bestD) { bestD = d; best = s.id; }
    }
  }
  return best;
}

/** Nombres en español de src/data/countries.ts (id → nombre). */
export function countryNames() {
  if (!names) {
    const src = readFileSync(join(ROOT, 'src/data/countries.ts'), 'utf8');
    names = Object.fromEntries([...src.matchAll(/id: '(\d+)', iso2: '\w+', name: '([^']+)'/g)].map((m) => [m[1], m[2]]));
  }
  return names;
}
