/**
 * Fronteras históricas para el mapa de las clases → public/history/borders/<año>.json
 *
 *   node scripts/history/borders.mjs <ruta a cliopatria.geojson>   (sin red)
 *   node scripts/history/borders.mjs names                         (pide a Wikidata los nombres en español que falten)
 *
 * Fuente: Cliopatria (Seshat Global History Databank), CC BY 4.0, 3400 a. C. – 2024 d. C.
 * https://github.com/Seshat-Global-History-Databank/cliopatria (descomprimir cliopatria.geojson.zip).
 * Cambios respecto al original: solo estados (no las agrupaciones, que van entre paréntesis), contornos
 * simplificados a unos 5 km, sin islas diminutas, y repartidos por épocas para bajar solo lo que usa cada clase.
 * Además se corrige una errata (ver fix).
 * Los nombres en español salen de data/history/polity-names.json (etiquetas de Wikidata).
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { getJson } from './lib/http.mjs';

const TOL = 0.08; // grados
const MIN_AREA = 0.03; // grados cuadrados
const OUT = 'public/history/borders';
const NAMES = 'data/history/polity-names.json';

/** Nombres puestos a mano: Cliopatria enlaza estos con el artículo de una época o de un pueblo («Era de la Libertad» para Suecia). */
const ES = {
  'Lower Egypt': 'Bajo Egipto',
  'Upper Egypt': 'Alto Egipto',
  'Early Dynastic Period of Egypt': 'Egipto',
  'Greek Dark Ages': 'Grecia',
  'Greek City-States': 'Ciudades griegas',
  'Greek Colonies': 'Colonias griegas',
  'Athenian Coalition': 'Atenas y aliados',
  'Macedonian Empire': 'Imperio macedonio',
  'Scythia': 'Escitia',
  'Mayan City-States': 'Ciudades mayas',
  'Later Mayan City-States': 'Ciudades mayas',
  'Goths': 'Godos',
  'Visigoths': 'Visigodos',
  'Ostrogoths': 'Ostrogodos',
  'Norse': 'Nórdicos',
  'Magyars': 'Magiares',
  'Tibetans': 'Tibetanos',
  'Poles': 'Polacos',
  'Palestinians': 'Palestinos',
  'Breton Kingdoms': 'Bretones',
  'Oghuz Turks': 'Turcos oguz',
  'Yenisei Kyrgyz': 'Kirguises del Yeniséi',
  'Scandinavian minor kingdoms': 'Reinos escandinavos',
  'Asuka Japan': 'Japón',
  'Nara Japan': 'Japón',
  'Heian Japan': 'Japón',
  'Warring States Japan': 'Japón',
  'Tibet': 'Tíbet',
  'Cambodia': 'Camboya',
  'Kingdom of Sweden': 'Reino de Suecia',
  'French Colony of Guiana': 'Guayana Francesa',
  'Free City of Bremen': 'Bremen',
  'Republic of Venezuela': 'Venezuela',
  'Guayaquil Junta': 'Guayaquil',
  'Federated Republic of Mexico': 'México',
  'Second Federal Republic of Mexico': 'México',
  'French Africa': 'África francesa',
  'German Africa': 'África alemana',
  'Italian Africa': 'África italiana',
  'Armenia': 'Armenia',
  'Kingdom of Hejaz and Nejd': 'Reino de Hiyaz y Néyed',
  'Anti-Kuomintang Coalition': 'Coalición anti-Kuomintang',
  'Second Republic of Austria': 'Austria',
};

/**
 * Errata del original: entre 331 y 324 a. C. el imperio de Alejandro Magno sale como «Ptolemaic Kingdom»
 * (de Egipto a la India), cuando los ptolomeos no reinaron hasta el 305 a. C. Aparte solo figura la Macedonia europea.
 */
function fix(p) {
  if (p.Name !== 'Ptolemaic Kingdom' || p.ToYear > -324) return p;
  return { ...p, Name: 'Macedonian Empire', Wikipedia: 'Macedonia (ancient kingdom)', Wikidata: 'Q83958' };
}

/** Área con signo de un anillo, en grados cuadrados. */
export const ringArea = (r) => {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
  return a / 2;
};

/** Douglas-Peucker sobre un anillo cerrado; se parte en dos por el punto más alejado del primero. */
export function simplifyRing(ring, tol) {
  const n = ring.length - 1;
  if (n < 4) return ring;
  const keep = new Uint8Array(n + 1);
  let far = 0;
  let best = -1;
  for (let i = 1; i < n; i++) {
    const d = (ring[i][0] - ring[0][0]) ** 2 + (ring[i][1] - ring[0][1]) ** 2;
    if (d > best) [best, far] = [d, i];
  }
  keep[0] = keep[far] = keep[n] = 1;
  const stack = [[0, far], [far, n]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = ring[a];
    const dx = ring[b][0] - ax;
    const dy = ring[b][1] - ay;
    const len = dx * dx + dy * dy;
    let max = tol * tol;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const k = len ? Math.max(0, Math.min(1, ((ring[i][0] - ax) * dx + (ring[i][1] - ay) * dy) / len)) : 0;
      const d = (ring[i][0] - ax - k * dx) ** 2 + (ring[i][1] - ay - k * dy) ** 2;
      if (d > max) [max, at] = [d, i];
    }
    if (at > 0) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return ring.filter((_, i) => keep[i]);
}

const round = (r) => {
  const out = [];
  for (const [x, y] of r) {
    const p = [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
    const q = out[out.length - 1];
    if (!q || q[0] !== p[0] || q[1] !== p[1]) out.push(p);
  }
  return out;
};

/** Simplifica una geometría y descarta islas y huecos minúsculos (la mayor siempre se queda). */
export function shrink(geometry) {
  const polys = geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates];
  const areas = polys.map((p) => Math.abs(ringArea(p[0])));
  const top = Math.max(...areas);
  const out = [];
  polys.forEach((p, i) => {
    if (areas[i] < MIN_AREA && areas[i] < top) return;
    const rings = p
      .filter((r, j) => j === 0 || Math.abs(ringArea(r)) >= MIN_AREA)
      .map((r) => round(simplifyRing(r, TOL)));
    // Tan pequeña que al simplificar se queda en nada: si es lo único del estado, se deja como estaba.
    if (rings[0].length < 4 && areas[i] === top) rings[0] = round(p[0]);
    if (rings[0].length < 4) return;
    out.push(rings.filter((r) => r.length >= 4));
  });
  return out;
}

/** Año en que empieza el archivo que cubre un año: por siglos, y cada 20 años desde 1500 (hay muchos más cambios). */
export const chunkOf = (y) => (y < 1500 ? Math.floor(y / 100) * 100 : Math.floor(y / 20) * 20);
const nextChunk = (c) => c + (c < 1500 ? 100 : 20);

const loadNames = () => (existsSync(NAMES) ? JSON.parse(readFileSync(NAMES, 'utf8')) : {});
const saveNames = (names) => writeFileSync(NAMES, JSON.stringify(names, null, 1) + '\n');

/** Título de la Wikipedia en español y, si no hay artículo, etiqueta de Wikidata. */
async function fetchNames() {
  const names = loadNames();
  const todo = Object.keys(names).filter((q) => !('es' in names[q]));
  for (let i = 0; i < todo.length; i += 50) {
    const ids = todo.slice(i, i + 50);
    const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|sitelinks&languages=es&sitefilter=eswiki&ids=${ids.join('|')}`;
    const { entities = {} } = await getJson(url);
    for (const q of ids) {
      const e = entities[q];
      const es = e?.sitelinks?.eswiki?.title ?? e?.labels?.es?.value ?? null;
      names[q].es = es && es.replace(/ \([^)]*\)$/, '');
    }
    saveNames(names);
  }
  console.log(`${todo.length} pedidos; sin nombre en español: ${Object.values(names).filter((n) => !n.es).length}`);
}

function build(file) {
  if (!file || !existsSync(file)) throw new Error('Falta la ruta a cliopatria.geojson');
  const names = loadNames();
  const { features } = JSON.parse(readFileSync(file, 'utf8'));
  const chunks = new Map();
  for (const { properties, geometry } of features) {
    const p = fix(properties);
    if (p.Type !== 'POLITY' || p.Name.startsWith('(')) continue;
    if (p.Wikidata) names[p.Wikidata] ??= { en: p.Name };
    const g = shrink(geometry);
    if (!g.length) continue;
    const row = { n: p.Name, w: p.Wikipedia || undefined, es: ES[p.Name] ?? (names[p.Wikidata]?.es || undefined), a: p.FromYear, b: p.ToYear, k: Math.round(p.Area), g };
    for (let c = chunkOf(p.FromYear); c <= p.ToYear; c = nextChunk(c)) {
      if (!chunks.has(c)) chunks.set(c, []);
      chunks.get(c).push(row);
    }
  }
  saveNames(names);
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  let total = 0;
  let max = 0;
  for (const [c, rows] of [...chunks].sort((a, b) => a[0] - b[0])) {
    // Los trozos que no cambian (islas, colonias lejanas) se guardan una sola vez: g son índices de `polys`.
    const index = new Map();
    const polys = [];
    const slim = rows.map((r) => ({
      ...r,
      g: r.g.map((poly) => {
        const key = JSON.stringify(poly);
        if (!index.has(key)) {
          index.set(key, polys.length);
          polys.push(poly);
        }
        return index.get(key);
      }),
    }));
    const text = JSON.stringify({ polys, rows: slim });
    max = Math.max(max, text.length);
    total += text.length;
    writeFileSync(`${OUT}/${c}.json`, text);
  }
  console.log(`${chunks.size} archivos, ${Math.round(total / 1024)} KB; el mayor, ${Math.round(max / 1024)} KB`);
}

if (process.argv[1]?.endsWith('borders.mjs')) {
  if (process.argv[2] === 'names') await fetchNames();
  else build(process.argv[2]);
}
