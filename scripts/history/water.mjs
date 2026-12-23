// Ríos y lagos para el mapa de las clases: Natural Earth 1:50m (dominio público).
// Se ejecuta una vez y deja un GeoJSON pequeño, sin propiedades y con 2 decimales (~1 km).
// Uso: node scripts/history/water.mjs
import { writeFileSync } from 'node:fs';

const BASE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
const get = async (name) => {
  const res = await fetch(`${BASE}${name}.geojson`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return (await res.json()).features;
};

const round = (n) => Math.round(n * 100) / 100;
/** Redondea y quita los puntos que quedan repetidos. */
const slim = (line) => {
  const out = [];
  for (const [x, y] of line) {
    const p = [round(x), round(y)];
    const last = out[out.length - 1];
    if (!last || last[0] !== p[0] || last[1] !== p[1]) out.push(p);
  }
  return out;
};

/** Lado mayor del rectángulo que ocupa, en grados. */
const size = (g) => {
  const pts = g.coordinates.flat(g.type === 'Polygon' ? 1 : 2);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
};

const rivers = (await get('ne_50m_rivers_lake_centerlines'))
  // También los tramos que cruzan embalses («Lake Centerline»): sin ellos el Nilo saldría cortado en Asuán.
  .filter((f) => f.geometry)
  .map((f) => {
    const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
    return {
      type: 'Feature',
      // r: importancia (1 = los mayores, como el Nilo o el Danubio)
      properties: { t: 'river', r: f.properties.scalerank },
      geometry: { type: 'MultiLineString', coordinates: lines.map(slim).filter((l) => l.length > 1) },
    };
  });

// Sin embalses: en una clase de historia antigua serían un anacronismo.
// Natural Earth cuenta como lagos naturales estos tres, que se llenaron en el siglo XX.
const MODERN = new Set(['Tharthar', 'Milh', 'Sarygamysh', 'Lake Tharthar', 'Lake Milh', 'Sarygamysh Lake']);
const lakes = (await get('ne_50m_lakes'))
  // Solo los que se distinguen en un móvil: más de medio grado de lado.
  .filter((f) => f.geometry && f.properties.featurecla !== 'Reservoir' && !MODERN.has(f.properties.name_en))
  .filter((f) => size(f.geometry) > 0.5 || f.properties.name_en === 'Dead Sea')
  .map((f) => {
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    return {
      type: 'Feature',
      properties: { t: 'lake', r: f.properties.scalerank },
      geometry: {
        type: 'MultiPolygon',
        coordinates: polys.map((p) => p.map(slim).filter((l) => l.length > 3)).filter((p) => p.length),
      },
    };
  });

const text = JSON.stringify({ type: 'FeatureCollection', features: [...rivers, ...lakes] });
writeFileSync('public/history/water.json', text);
console.log(`${rivers.length} ríos, ${lakes.length} lagos, ${(text.length / 1024).toFixed(0)} KB`);
