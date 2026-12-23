import maplibregl from 'maplibre-gl';
import type { Lang } from '../../../lib/i18n';
import type { Lesson, LessonScene, LngLat } from './types';

/**
 * Fronteras de la época en el mapa de las clases. Datos: Cliopatria (Seshat), CC BY 4.0, preparados por
 * scripts/history/borders.mjs en archivos por épocas. El estado del que habla la escena va en color y,
 * si ya salía en la escena anterior, crece o encoge paso a paso hasta el año nuevo; los vecinos, solo contorno.
 * Son una reconstrucción: si un archivo falta o no carga, el mapa se queda sin ellas.
 */
export const BORDERS_CREDITS = 'https://github.com/Seshat-Global-History-Databank/cliopatria';

type Poly = LngLat[][];
interface Row {
  n: string;
  w?: string;
  es?: string;
  a: number;
  b: number;
  k: number;
  polys: Poly[];
  box: [number, number, number, number];
}
interface Hero extends Row {
  color: string;
}
export interface Stage {
  /** Contornos sucesivos de los protagonistas; el último es el del año de la escena. */
  steps: Hero[][];
  rest: Row[];
}

const COLORS = ['#f59e0b', '#d9624a', '#5fa777', '#a184c9', '#3fa39a', '#c97b9f'];
const MAX_HEROES = 4;
/** Zoom al que dejan de verse. */
const MAX_ZOOM = 6.8;
/** De aquí en adelante las fronteras del mapa de base ya sirven. */
const LAST_YEAR = 1991;

// Igual que en scripts/history/borders.mjs.
const chunkOf = (y: number) => (y < 1500 ? Math.floor(y / 100) * 100 : Math.floor(y / 20) * 20);
const nextChunk = (c: number) => c + (c < 1500 ? 100 : 20);

const cache = new Map<number, Promise<Row[]>>();
function loadChunk(c: number): Promise<Row[]> {
  let p = cache.get(c);
  if (!p) {
    p = fetch(`/history/borders/${c}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<{ polys: Poly[]; rows: (Omit<Row, 'polys' | 'box'> & { g: number[] })[] }>;
      })
      .then(({ polys, rows }) =>
        rows.map(({ g, ...r }) => {
          const mine = g.map((i) => polys[i]);
          const box: Row['box'] = [180, 90, -180, -90];
          for (const poly of mine)
            for (const [x, y] of poly[0]) {
              if (x < box[0]) box[0] = x;
              if (y < box[1]) box[1] = y;
              if (x > box[2]) box[2] = x;
              if (y > box[3]) box[3] = y;
            }
          return { ...r, polys: mine, box };
        }),
      )
      .catch(() => {
        cache.delete(c);
        return [];
      });
    cache.set(c, p);
  }
  return p;
}

/** Estados de un año. Si uno viene en dos trozos (dos filas con el mismo nombre), se juntan. */
function at(rows: Row[], y: number) {
  const out = new Map<string, Row>();
  for (const r of rows) {
    if (y < r.a || y > r.b) continue;
    const o = out.get(r.n);
    out.set(
      r.n,
      o
        ? {
            ...o,
            k: o.k + r.k,
            polys: [...o.polys, ...r.polys],
            box: [Math.min(o.box[0], r.box[0]), Math.min(o.box[1], r.box[1]), Math.max(o.box[2], r.box[2]), Math.max(o.box[3], r.box[3])],
          }
        : r,
    );
  }
  return [...out.values()];
}

const says = (text: string, name: string) => {
  const i = name.length > 3 ? text.indexOf(name) : -1;
  return i >= 0 && !/[\p{L}]/u.test(text[i - 1] ?? ' ') && !/[\p{L}]/u.test(text[i + name.length] ?? ' ');
};

/** Primeras palabras que por sí solas no dicen de qué estado se habla. */
const VAGUE = /^(northern|southern|eastern|western|second|former|united|middle|republic|kingdom|empire|principality|sultanate|central|people|federal)$/i;

const STATE = / (Empire|Kingdom|Dynasty|Caliphate|Republic|Sultanate|Khanate|Khaganate)$/;

/** Cuánto nombra una escena a un estado: 2, por su nombre; 1, por el país o el gentilicio («France», «Achaemenid»). */
function mentions(r: Row, s: LessonScene) {
  // «First French Empire»: en los textos es «French Empire».
  const base = r.n.replace(/^(First|Second|Third|Fourth) /, '');
  const names = [base, r.w?.replace(/ \(.*\)$/, '')];
  if (names.some((n) => n && says(s.text.en, n)) || (r.es && says(s.text.es, r.es))) return 2;
  const place = r.n.split(' of ')[1];
  if (place && place !== 'America' && says(s.text.en, place)) return 1;
  const first = base.split(' ')[0];
  return first.length > 5 && STATE.test(base) && !VAGUE.test(first) && says(s.text.en, first) ? 1 : 0;
}

/**
 * Protagonistas, por orden: el tema de la clase, los que presenta la primera escena, los que salen en varias
 * escenas y los que nombra esta. Los tres primeros grupos siguen en color aunque la escena no los nombre.
 */
function heroesOf(lesson: Lesson, idx: number, rows: Row[]): Row[] {
  const topics = new Set(lesson.sources.filter((x) => x.lang === 'en').map((x) => x.title.toLowerCase()));
  const score = (r: Row) => {
    if (r.w && topics.has(r.w.toLowerCase())) return 5;
    if (mentions(r, lesson.scenes[0]) === 2) return 4;
    if (lesson.scenes.filter((s) => mentions(r, s)).length >= 3) return 3;
    return mentions(r, lesson.scenes[idx]);
  };
  return rows
    .map((r) => ({ r, p: score(r) }))
    .filter((x) => x.p)
    .sort((a, b) => b.p - a.p || b.r.k - a.r.k)
    .slice(0, MAX_HEROES)
    .map((x) => x.r);
}

/** Cada estado conserva su color en toda la clase, aunque cambien los que lo acompañan. */
const colorBook = new WeakMap<Lesson, Map<string, string>>();
function colorsFor(lesson: Lesson, heroes: Row[]) {
  const book = colorBook.get(lesson) ?? new Map<string, string>();
  colorBook.set(lesson, book);
  const used = new Set(heroes.map((h) => book.get(h.n)));
  const out = new Map<string, string>();
  for (const { n } of heroes) {
    let c = book.get(n);
    if (!c) {
      // Primero uno que nadie tenga en la clase; si se acaban, uno libre en esta escena.
      const taken = new Set(book.values());
      c = COLORS.find((x) => !taken.has(x)) ?? COLORS.find((x) => !used.has(x)) ?? COLORS[0];
      book.set(n, c);
      used.add(c);
    }
    out.set(n, c);
  }
  return out;
}

/** Prepara lo que se dibuja en una escena, o null si no toca (prehistoria, hoy, o ya hay países en color). */
export async function stageFor(lesson: Lesson, idx: number): Promise<Stage | null> {
  const s = lesson.scenes[idx];
  const year = s.year;
  if (year == null || year > LAST_YEAR || s.zones?.length || s.highlight?.length) return null;
  const now = at(await loadChunk(chunkOf(year)), year);
  if (!now.length) return null;
  const heroes = heroesOf(lesson, idx, now);
  const color = colorsFor(lesson, heroes);
  const paint = (rows: Row[]): Hero[] =>
    rows.filter((r) => color.has(r.n)).map((r) => ({ ...r, color: color.get(r.n)! }));

  const steps: Hero[][] = [];
  const before = lesson.scenes[idx - 1]?.year;
  if (heroes.length && before != null && before < year) {
    const chunks: number[] = [];
    for (let c = chunkOf(before); c <= chunkOf(year); c = nextChunk(c)) chunks.push(c);
    if (chunks.length <= 5) {
      const all = [...new Map((await Promise.all(chunks.map(loadChunk))).flat().map((r) => [`${r.n}|${r.a}`, r])).values()];
      const years = [...new Set(all.filter((r) => color.has(r.n) && r.a > before && r.a < year).map((r) => r.a))].sort((a, b) => a - b);
      const every = Math.max(1, Math.ceil(years.length / 10));
      for (const y of [before, ...years.filter((_, i) => i % every === 0)]) steps.push(paint(at(all, y)));
    }
  }
  steps.push(paint(now));
  return { steps, rest: now.filter((r) => !color.has(r.n)) };
}

/** Fronteras de un año con los estados que se pidan en color (`{ nombre en Cliopatria: color }`). */
export async function bordersOf(year: number, colors: Record<string, string>) {
  const now = at(await loadChunk(chunkOf(year)), year);
  return {
    heroes: now.filter((r) => colors[r.n]).map((r): Hero => ({ ...r, color: colors[r.n] })),
    rest: now.filter((r) => !colors[r.n]),
  };
}

const features = (rows: (Row & { color?: string })[]): GeoJSON.FeatureCollection => ({
  type: 'FeatureCollection',
  features: rows.map((r) => ({
    type: 'Feature',
    properties: { color: r.color ?? '' },
    geometry: { type: 'MultiPolygon', coordinates: r.polys },
  })),
});

const EMPTY = features([]);

export function addBorders(map: maplibregl.Map, line: string) {
  const top = map.getLayer('countries-border') ? 'countries-border' : undefined;
  const below = map.getLayer('lesson-relief') ? 'lesson-relief' : top;
  map.addSource('lesson-heroes', { type: 'geojson', data: EMPTY });
  map.addSource('lesson-neighbours', { type: 'geojson', data: EMPTY });
  // Se retiran al acercarse: de cerca la costa simplificada no encaja con la del mapa.
  const far = (o: number): maplibregl.ExpressionSpecification => ['interpolate', ['linear'], ['zoom'], 5.8, o, MAX_ZOOM, 0];
  const today = map.getLayer('countries-border') ? map.getPaintProperty('countries-border', 'line-opacity') : undefined;
  map.addLayer(
    { id: 'lesson-heroes-fill', type: 'fill', source: 'lesson-heroes', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': far(0.62), 'fill-antialias': false } },
    below,
  );
  map.addLayer(
    { id: 'lesson-neighbours-line', type: 'line', source: 'lesson-neighbours', paint: { 'line-color': line, 'line-width': 1.1, 'line-opacity': far(0.55) } },
    top,
  );
  map.addLayer(
    { id: 'lesson-heroes-line', type: 'line', source: 'lesson-heroes', layout: { 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 2, 'line-opacity': far(1) } },
    top,
  );
  const set = (id: string, rows: Row[]) =>
    (map.getSource(id) as maplibregl.GeoJSONSource | undefined)?.setData(rows.length ? features(rows) : EMPTY);
  return {
    heroes: (rows: Hero[]) => set('lesson-heroes', rows),
    /** Con fronteras de la época, las de hoy casi desaparecen para no confundir. */
    neighbours: (rows: Row[], old: boolean) => {
      set('lesson-neighbours', rows);
      if (map.getLayer('countries-border')) map.setPaintProperty('countries-border', 'line-opacity', old ? 0.1 : today);
    },
    remove: () => {
      if (map.getLayer('countries-border')) map.setPaintProperty('countries-border', 'line-opacity', today);
      for (const l of ['lesson-heroes-fill', 'lesson-neighbours-line', 'lesson-heroes-line']) if (map.getLayer(l)) map.removeLayer(l);
      for (const s of ['lesson-heroes', 'lesson-neighbours']) if (map.getSource(s)) map.removeSource(s);
    },
  };
}

const inside = (r: Row, x: number, y: number) => {
  if (x < r.box[0] || x > r.box[2] || y < r.box[1] || y > r.box[3]) return false;
  let hit = false;
  for (const poly of r.polys)
    for (const ring of poly)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
      }
  return hit;
};

const CELL = 24;

/**
 * Rótulos: se tantea la parte libre de la pantalla con una rejilla y cada nombre va al punto de su estado
 * que queda más lejos del borde. `top`: dónde acaba lo que hay escrito arriba.
 * Los vecinos solo se rotulan si el nombre cabe y no pisa nada.
 */
export function labelBorders(map: maplibregl.Map, stage: Stage, taken: LngLat[], top: number, lang: Lang, onPick: (name: string, km2: number) => void): maplibregl.Marker[] {
  if (map.getZoom() > 6.2) return [];
  const { clientWidth: w, clientHeight: h } = map.getContainer();
  const heroes = stage.steps[stage.steps.length - 1];
  const rows: (Row & { color?: string })[] = [...heroes, ...stage.rest];
  const cols = Math.floor((w - 32) / CELL);
  const lines = Math.floor((h * 0.68 - top) / CELL);
  const owner: number[][] = [];
  const px = (c: number, l: number): [number, number] => [16 + CELL * (c + 0.5), top + CELL * (l + 0.5)];
  for (let l = 0; l < lines; l++) {
    owner.push([]);
    for (let c = 0; c < cols; c++) {
      const p = px(c, l);
      const g = map.unproject(p);
      const back = map.project(g);
      // Fuera del globo la vuelta no coincide.
      const off = Math.hypot(back.x - p[0], back.y - p[1]) > 2;
      owner[l].push(off ? -1 : rows.findIndex((r) => inside(r, ((g.lng + 540) % 360) - 180, g.lat)));
    }
  }
  // Rectángulos ocupados: marcadores de la escena (el nombre va a la derecha del punto).
  const boxes = taken.map((m) => {
    const p = map.project(m);
    return [p.x - 14, p.y - 16, p.x + 150, p.y + 16];
  });
  const out: maplibregl.Marker[] = [];
  let few = 5;
  rows.forEach((r, i) => {
    const hero = i < heroes.length;
    const name = lang === 'es' ? r.es : r.n;
    if (!name || (!hero && !few)) return;
    const words = name.length > 14 && name.includes(' ') ? Math.max(...name.split(' ').map((x) => x.length), name.length / 2) : name.length;
    const width = words * (hero ? 11 : 8);
    let best: { s: number; x: number; y: number } | null = null;
    for (let l = 0; l < lines; l++)
      for (let c = 0; c < cols; c++) {
        if (owner[l][c] !== i) continue;
        let left = c;
        let right = c;
        while (owner[l][left - 1] === i) left--;
        while (owner[l][right + 1] === i) right++;
        let up = l;
        let down = l;
        while (owner[up - 1]?.[c] === i) up--;
        while (owner[down + 1]?.[c] === i) down++;
        const [x, y] = px(c, l);
        const room = Math.min(c - left, right - c) * CELL + CELL / 2;
        if (!hero && (room * 2 < width || right - left < 2)) continue;
        const box = [x - width / 2, y - 18, x + width / 2, y + 18];
        if (box[0] < 6 || box[2] > w - 6) continue;
        if (boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
        const s = Math.min(room, width) + Math.min(l - up, down - l) * CELL;
        if (!best || s > best.s) best = { s, x, y };
      }
    if (!best) return;
    if (!hero) few--;
    boxes.push([best.x - width / 2, best.y - 18, best.x + width / 2, best.y + 18]);
    const el = document.createElement('div');
    // El toque lo reparte el reproductor (hay una capa encima); con teclado funciona solo.
    const inner = document.createElement('button');
    inner.type = 'button';
    inner.addEventListener('click', () => onPick(name, r.k));
    inner.className = `lesson-polity${hero ? ' lesson-polity-hero' : ''}`;
    inner.style.maxWidth = `${Math.ceil(width + 24)}px`;
    inner.textContent = name;
    el.style.pointerEvents = 'none';
    el.append(inner);
    out.push(new maplibregl.Marker({ element: el }).setLngLat(map.unproject([best.x, best.y])).addTo(map));
  });
  return out;
}
