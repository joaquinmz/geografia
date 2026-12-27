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

/** Quien ocupa hoy el cargo: rango preferido o, si no, las declaraciones sin fecha de fin. */
function holders(claims = []) {
  const live = claims.filter((c) => c.rank !== 'deprecated' && !c.qualifiers?.P582 && c.mainsnak.datavalue);
  const pref = live.filter((c) => c.rank === 'preferred');
  return (pref.length ? pref : live.slice(-1)).map((c) => ({
    qid: c.mainsnak.datavalue.value.id,
    since: c.qualifiers?.P580?.[0]?.datavalue?.value.time?.slice(1, 11) ?? null,
  }));
}

const qids = Object.values(byIso).map((c) => c.qid);
const people = {};
for (let i = 0; i < qids.length; i += 50) {
  const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=${qids.slice(i, i + 50).join('|')}`;
  const { entities } = await getJson(url);
  for (const c of Object.values(byIso)) {
    const e = entities[c.qid];
    if (!e) continue;
    c.state = holders(e.claims.P35);
    c.gov = holders(e.claims.P6);
    for (const h of [...c.state, ...c.gov]) people[h.qid] = '';
  }
}
const ids = Object.keys(people);
for (let i = 0; i < ids.length; i += 50) {
  const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels&languages=en|mul&ids=${ids.slice(i, i + 50).join('|')}`;
  const { entities } = await getJson(url);
  for (const [q, e] of Object.entries(entities)) people[q] = e.labels?.en?.value ?? e.labels?.mul?.value ?? q;
}

const intros = await getExtracts('en', Object.values(byIso).map((c) => c.en));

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
  const named = (l) => (l ?? []).map((h) => ({ name: people[h.qid], since: h.since }));
  writeJson(join(ROOT, 'data', 'atlas', 'sources', `${iso}.json`), {
    iso2: iso,
    qid: c.qid,
    titleEn: c.en,
    titleEs: c.es ?? null,
    headOfState: named(c.state),
    headOfGovernment: named(c.gov),
    wikipedia: a ? { url: a.url, rev: a.rev, intro: a.extract } : null,
    year: yearEvents(c.en),
    fetchedAt: new Date().toISOString().slice(0, 10),
  });
}
console.log(`${Object.keys(byIso).length} países; sin Wikidata: ${missing.join(' ') || 'ninguno'}`);
