import { dateLabel, endYear, startYear } from './dates.mjs';

const round = (n) => Math.round(n * 1e5) / 1e5;

/** Une semillas + datos + textos en el índice del mapa y las fichas por categoría. */
export function buildOutputs({ seeds, raws, texts }) {
  const index = [];
  const details = {};
  const skipped = [];
  for (const s of seeds) {
    const raw = raws[s.qid];
    const t = texts[s.qid];
    if (!raw || !t) { skipped.push(s.qid); continue; }
    const w = raw.wikidata;
    const name = t.name_es || w.labels.es || w.labels.en;
    const [lat, lon] = w.coords;
    index.push({ id: s.qid, c: s.cat, t: s.type, r: s.rank, n: name, lat: round(lat), lon: round(lon), y0: startYear(w.dates), y1: endYear(w.dates) });
    const wp = raw.wikipedia;
    (details[s.cat] ??= {})[s.qid] = {
      name,
      date: dateLabel(w.dates),
      summary: t.summary_es,
      photo: raw.commons?.allowed && !s.noPhoto
        ? { thumb: raw.commons.thumb, author: raw.commons.author, license: raw.commons.license, licenseUrl: raw.commons.licenseUrl, pageUrl: raw.commons.pageUrl }
        : null,
      wikipedia: wp.url,
      further: t.further ? { kind: t.further.kind, title: t.further.title, author: t.further.author, year: t.further.year, url: t.further.wikipedia_url } : null,
      sources: [
        { kind: 'wikidata', id: s.qid, url: `https://www.wikidata.org/wiki/${s.qid}`, fetched: raw.fetched },
        { kind: 'wikipedia', url: wp.url, rev: wp.rev, fetched: raw.fetched },
        ...(raw.wikipedia_en ? [{ kind: 'wikipedia', url: raw.wikipedia_en.url, rev: raw.wikipedia_en.rev, fetched: raw.fetched }] : []),
      ],
    };
  }
  index.sort((a, b) => a.r - b.r || a.id.localeCompare(b.id));
  return { index, details, skipped };
}
