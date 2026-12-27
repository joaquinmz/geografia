/**
 * Fuentes para las fichas de país del Atlas 3D → data/atlas/sources/<iso2>.json
 * De Wikidata: jefe del Estado y del Gobierno actuales. De la Wikipedia inglesa: la introducción
 * del artículo y los hechos del artículo del año en curso («2026 in Spain»), si existe.
 * Se ejecuta en la Action (paso atlas-fetch). Con esto se redactan a mano data/atlas/texts/*.json.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, writeJson } from './lib/config.mjs';
import { getJson } from './lib/http.mjs';
import { getExtracts } from './lib/wikipedia.mjs';

const YEAR = new Date().getFullYear();
const src = readFileSync(join(ROOT, 'src', 'data', 'countries.ts'), 'utf8');
const isos = [...src.matchAll(/iso2: '(..)'/g)].map((m) => m[1]);

// Estados actuales por su código ISO (Kosovo usa XK, que Wikidata también guarda en P297).
const sparql = `SELECT ?iso ?c ?en ?es WHERE {
  VALUES ?iso { ${isos.map((i) => `"${i}"`).join(' ')} }
  ?c wdt:P297 ?iso .
  ?ea schema:about ?c; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?en .
  OPTIONAL { ?sa schema:about ?c; schema:isPartOf <https://es.wikipedia.org/>; schema:name ?es . }
}`;
const rows = (await getJson(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`)).results.bindings;
const byIso = {};
for (const r of rows) byIso[r.iso.value] ??= { qid: r.c.value.split('/').pop(), en: r.en.value, es: r.es?.value };
const missing = isos.filter((i) => !byIso[i]);

/** Quien ocupa hoy el cargo: solo las declaraciones vigentes (wdt: da las de mejor rango) y sin fecha de fin. */
const holdersQuery = (prop) => `SELECT ?c ?name ?since WHERE {
  VALUES ?c { ${Object.values(byIso).map((c) => `wd:${c.qid}`).join(' ')} }
  ?c p:${prop} ?s . ?s a wikibase:BestRank ; ps:${prop} ?h .
  FILTER NOT EXISTS { ?s pq:P582 ?end }
  OPTIONAL { ?s pq:P580 ?since }
  OPTIONAL { ?h rdfs:label ?en FILTER(lang(?en) = "en") }
  OPTIONAL { ?h rdfs:label ?mul FILTER(lang(?mul) = "mul") }
  BIND(COALESCE(?en, ?mul) AS ?name)
}`;
for (const [key, prop] of [['state', 'P35'], ['gov', 'P6']]) {
  const res = await getJson(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(holdersQuery(prop))}`);
  for (const r of res.results.bindings) {
    const c = Object.values(byIso).find((x) => x.qid === r.c.value.split('/').pop());
    (c[key] ??= []).push({ name: r.name?.value ?? '?', since: r.since?.value.slice(0, 10) ?? null });
  }
}
console.log('Cargos descargados');

const intros = await getExtracts('en', Object.values(byIso).map((c) => c.en));
console.log('Introducciones descargadas');

/** Del wikitexto a texto corrido: fuera notas, plantillas, archivos y marcas de enlace. */
function plain(w) {
  let t = w.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '');
  for (let prev = ''; prev !== t; ) {
    prev = t;
    t = t.replace(/\{\{[^{}]*\}\}/g, '');
  }
  return t
    .replace(/\[\[(?:File|Image):.*\]\]/g, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/'{2,}/g, '')
    .trim();
}

/** Hechos del año: la sección «Events» de «2026 in X», de 20 en 20 para no saturar a Wikipedia. */
const events = {};
const titles = Object.values(byIso).flatMap((c) => [`${YEAR} in ${c.en}`, `${YEAR} in the ${c.en}`]);
for (let i = 0; i < titles.length; i += 20) {
  const base = `https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=revisions&rvprop=content&rvslots=main&titles=${encodeURIComponent(titles.slice(i, i + 20).join('|'))}`;
  let more = '';
  do {
    const data = await getJson(base + more);
    const from = Object.fromEntries((data.query?.redirects ?? []).map((r) => [r.to, r.from]));
    for (const p of Object.values(data.query?.pages ?? {})) {
      const text = p.revisions?.[0]?.slots?.main?.['*'];
      if (!text) continue;
      const section = text.split(/\n(?===[^=])/).find((s) => /^==\s*Events/.test(s)) ?? '';
      const entry = { title: p.title, events: plain(section.replace(/^==.*\n/, '')) };
      events[p.title] = entry;
      if (from[p.title]) events[from[p.title]] = entry;
    }
    more = data.continue ? `&${new URLSearchParams(data.continue)}` : '';
  } while (more);
}
const yearEvents = (name) => events[`${YEAR} in ${name}`] ?? events[`${YEAR} in the ${name}`] ?? null;

for (const [iso, c] of Object.entries(byIso)) {
  const a = intros[c.en];
  writeJson(join(ROOT, 'data', 'atlas', 'sources', `${iso}.json`), {
    iso2: iso,
    qid: c.qid,
    titleEn: c.en,
    titleEs: c.es ?? null,
    headOfState: c.state ?? [],
    headOfGovernment: c.gov ?? [],
    wikipedia: a ? { url: a.url, rev: a.rev, intro: a.extract } : null,
    year: yearEvents(c.en),
    fetchedAt: new Date().toISOString().slice(0, 10),
  });
}
console.log(`${Object.keys(byIso).length} países; sin Wikidata: ${missing.join(' ') || 'ninguno'}`);
