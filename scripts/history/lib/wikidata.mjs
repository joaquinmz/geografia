import { getJson } from './http.mjs';

const API = 'https://www.wikidata.org/w/api.php';
const SPARQL = 'https://query.wikidata.org/sparql';

export async function sparql(query) {
  const url = `${SPARQL}?format=json&query=${encodeURIComponent(query)}`;
  const data = await getJson(url, { minGapMs: 1500 });
  return data.results.bindings;
}

export async function searchEntities(name, lang = 'es', limit = 5) {
  const url = `${API}?action=wbsearchentities&format=json&type=item&limit=${limit}&language=${lang}&uselang=${lang}&search=${encodeURIComponent(name)}`;
  const data = await getJson(url);
  return (data.search ?? []).map((s) => ({ qid: s.id, label: s.label ?? '', description: s.description ?? '' }));
}

export async function getEntities(qids) {
  const out = {};
  for (let i = 0; i < qids.length; i += 50) {
    const ids = qids.slice(i, i + 50).join('|');
    const url = `${API}?action=wbgetentities&format=json&ids=${ids}&props=labels|descriptions|claims|sitelinks&languages=es|en`;
    const data = await getJson(url);
    Object.assign(out, data.entities ?? {});
  }
  return out;
}

const claimValue = (c) => c?.mainsnak?.datavalue?.value;
const firstValue = (claims, p) => claimValue((claims?.[p] ?? []).find((c) => c.rank !== 'deprecated'));

/** "+1815-06-18T00:00:00Z" + precisión → {y, m, d, precision} (m y d solo si la precisión llega). */
export function parseTime(v) {
  if (!v?.time) return null;
  const m = /^([+-])(\d+)-(\d\d)-(\d\d)T/.exec(v.time);
  if (!m) return null;
  const y = (m[1] === '-' ? -1 : 1) * Number(m[2]);
  const precision = v.precision ?? 9;
  return {
    y,
    m: precision >= 10 ? Number(m[3]) : null,
    d: precision >= 11 ? Number(m[4]) : null,
    precision,
  };
}

/** Reduce una entidad de Wikidata a lo que usa la app. */
export function simplifyEntity(e) {
  const c = e.claims ?? {};
  const coord = firstValue(c, 'P625');
  return {
    qid: e.id,
    labels: { es: e.labels?.es?.value ?? null, en: e.labels?.en?.value ?? null },
    descriptions: { es: e.descriptions?.es?.value ?? null, en: e.descriptions?.en?.value ?? null },
    coords: coord ? [coord.latitude, coord.longitude] : null,
    dates: {
      start: parseTime(firstValue(c, 'P580') ?? firstValue(c, 'P571')),
      end: parseTime(firstValue(c, 'P582')),
      point: parseTime(firstValue(c, 'P585')),
    },
    image: firstValue(c, 'P18') ?? null,
    instanceOf: (c.P31 ?? []).map((x) => claimValue(x)?.id).filter(Boolean),
    countries: (c.P17 ?? []).map((x) => claimValue(x)?.id).filter(Boolean),
    sitelinks: {
      eswiki: e.sitelinks?.eswiki?.title ?? null,
      enwiki: e.sitelinks?.enwiki?.title ?? null,
      count: Object.keys(e.sitelinks ?? {}).filter((k) => k.endsWith('wiki') && !['commonswiki', 'specieswiki', 'metawiki', 'wikidatawiki'].includes(k)).length,
    },
  };
}
