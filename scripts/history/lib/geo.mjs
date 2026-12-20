import { createRequire } from 'node:module';
import { feature } from 'topojson-client';

const require = createRequire(import.meta.url);
let land = null;

function loadLand() {
  if (!land) {
    const topo = require('world-atlas/land-50m.json');
    land = feature(topo, topo.objects.land).features.flatMap((f) =>
      f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates,
    );
  }
  return land;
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

export function isOnLand(lat, lon) {
  return loadLand().some((poly) => inRing(lon, lat, poly[0]) && !poly.slice(1).some((h) => inRing(lon, lat, h)));
}

/** Distancia aproximada (km) al punto de tierra más cercano de los vértices; basta como tolerancia de costa. */
export function distanceToLandKm(lat, lon) {
  let best = Infinity;
  for (const poly of loadLand()) {
    for (const [x, y] of poly[0]) {
      const d = haversineKm(lat, lon, y, x);
      if (d < best) best = d;
    }
  }
  return best;
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
