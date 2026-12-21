import { dateLabel, endYear, startYear } from './dates.mjs';
import { countryOf } from './countries.mjs';

const round = (n) => Math.round(n * 1e5) / 1e5;

/** Las fichas se reparten en BUCKETS archivos para que el móvil solo descargue un trozo pequeño. */
export const BUCKETS = 40;
export const bucketOf = (qid) => Number(qid.slice(1)) % BUCKETS;

/**
 * Inicio del artículo de Wikipedia, citado tal cual: frases completas hasta unos 300-650 caracteres.
 * Solo se quitan restos de formato (paréntesis vacíos de la pronunciación, espacios invisibles).
 */
export function quoteSummary(extract) {
  const clean = extract
    .replace(/[\u200b\u200e\u200f]/g, '')
    .replace(/\(\s*[,;]?\s*\)/g, '')
    .replace(/\n+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;:])/g, '$1')
    .trim();
  const sentences = clean.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡«"])/);
  let out = '';
  for (const s of sentences) {
    if (out && (out + ' ' + s).length > 650) break;
    out = out ? `${out} ${s}` : s;
    if (out.length >= 300) break;
  }
  if (out.length > 700) out = out.slice(0, 650).replace(/\s+\S*$/, '') + '…';
  return out;
}

const photoOf = (commons, noPhoto) =>
  commons?.allowed && !noPhoto
    ? { thumb: commons.thumb, author: commons.author, license: commons.license, licenseUrl: commons.licenseUrl, pageUrl: commons.pageUrl }
    : null;

/** Miniatura de 120 px de una foto de Commons (para los pines con foto del globo). */
export function smallThumb(url) {
  if (!url) return undefined;
  if (url.includes('/thumb/')) return url.replace(/\/\d+px-([^/]+)$/, '/120px-$1');
  const m = url.match(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/(\w\/\w\w)\/([^/]+)$/);
  if (!m) return undefined;
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${m[1]}/${m[2]}/120px-${m[2]}${/\.svg$/i.test(m[2]) ? '.png' : ''}`;
}

/** Motivo por el que un lugar masivo no entra (o null si está bien). */
export function bulkProblem(raw, now = new Date()) {
  const w = raw?.wikidata;
  if (!w?.coords) return 'sin coordenadas';
  if (!raw.wikipedia?.extract) return 'sin artículo en español';
  if (quoteSummary(raw.wikipedia.extract).length < 60) return 'artículo demasiado corto';
  const sy = startYear(w.dates);
  const ey = endYear(w.dates);
  if (sy != null && ey != null && sy > ey) return 'fechas incoherentes';
  if ((sy ?? 0) > now.getUTCFullYear() || (ey ?? 0) > now.getUTCFullYear()) return 'fecha en el futuro';
  return null;
}

/**
 * Une los lugares curados (texto redactado y comprobado) y los masivos (cita de Wikipedia)
 * en el índice del mapa y las fichas repartidas por buckets.
 */
export function buildOutputs({ seeds, raws, texts }, bulk = { points: [], raw: {} }) {
  const index = [];
  const details = {};
  const skipped = [];
  const put = (qid, d) => ((details[bucketOf(qid)] ??= {})[qid] = d);
  for (const s of seeds) {
    const raw = raws[s.qid];
    const t = texts[s.qid];
    if (!raw || !t) { skipped.push(s.qid); continue; }
    const w = raw.wikidata;
    const name = t.name_es || w.labels.es || w.labels.en;
    const [lat, lon] = w.coords;
    const photo = photoOf(raw.commons, s.noPhoto);
    index.push({ id: s.qid, c: s.cat, t: s.type, r: s.rank, n: name, lat: round(lat), lon: round(lon), y0: startYear(w.dates), y1: endYear(w.dates), k: countryOf(lat, lon), ...(s.rank <= 2 && photo ? { p: smallThumb(photo.thumb) } : {}) });
    const wp = raw.wikipedia;
    put(s.qid, {
      name,
      date: dateLabel(w.dates),
      summary: t.summary_es,
      quote: false,
      photo,
      wikipedia: wp.url,
      further: t.further ? { kind: t.further.kind, title: t.further.title, author: t.further.author, year: t.further.year, url: t.further.wikipedia_url } : null,
      sources: [
        { kind: 'wikidata', id: s.qid, url: `https://www.wikidata.org/wiki/${s.qid}`, fetched: raw.fetched },
        { kind: 'wikipedia', url: wp.url, rev: wp.rev, fetched: raw.fetched },
        ...(raw.wikipedia_en ? [{ kind: 'wikipedia', url: raw.wikipedia_en.url, rev: raw.wikipedia_en.rev, fetched: raw.fetched }] : []),
      ],
    });
  }
  const curated = new Set(seeds.map((s) => s.qid));
  const dropped = {};
  for (const s of bulk.points) {
    if (curated.has(s.qid)) continue;
    const raw = bulk.raw[s.qid];
    const problem = raw ? bulkProblem(raw) : 'sin descargar';
    if (problem) { dropped[problem] = (dropped[problem] ?? 0) + 1; continue; }
    const w = raw.wikidata;
    const name = w.labels.es || w.labels.en;
    const [lat, lon] = w.coords;
    const photo = photoOf(raw.commons, false);
    index.push({ id: s.qid, c: s.cat, t: s.type, r: s.rank, n: name, lat: round(lat), lon: round(lon), y0: startYear(w.dates), y1: endYear(w.dates), k: s.country ?? countryOf(lat, lon), ...(s.rank <= 2 && photo ? { p: smallThumb(photo.thumb) } : {}) });
    const wp = raw.wikipedia;
    put(s.qid, {
      name,
      date: dateLabel(w.dates),
      summary: quoteSummary(wp.extract),
      quote: true,
      photo,
      wikipedia: wp.url,
      further: null,
      sources: [
        { kind: 'wikidata', id: s.qid, url: `https://www.wikidata.org/wiki/${s.qid}`, fetched: raw.fetched },
        { kind: 'wikipedia', url: wp.url, rev: wp.rev, fetched: raw.fetched },
      ],
    });
  }
  index.sort((a, b) => a.r - b.r || a.id.localeCompare(b.id));
  return { index, details, skipped, dropped };
}
