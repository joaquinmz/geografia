/**
 * Texto en inglés de las fichas → public/history/details-en/<bucket>.json
 * Inicio del artículo de la Wikipedia inglesa, citado tal cual (CC BY-SA 4.0), con enlace y versión.
 * Se ejecuta en la Action (paso details-en); se puede repetir: solo pide lo que falta.
 */
import { join } from 'node:path';
import { ROOT, readJson, writeJson } from './lib/config.mjs';
import { BUCKETS, bucketOf, quoteSummary } from './lib/build.mjs';
import { getJson } from './lib/http.mjs';
import { getExtracts } from './lib/wikipedia.mjs';

const OUT = join(ROOT, 'public', 'history', 'details-en');
const { points } = readJson(join(ROOT, 'public', 'history', 'index.json'));
const buckets = Array.from({ length: BUCKETS }, (_, b) => readJson(join(OUT, `${b}.json`), {}));
const save = () => buckets.forEach((d, b) => writeJson(join(OUT, `${b}.json`), d, false));

const todo = points.map((p) => p.id).filter((q) => !buckets[bucketOf(q)][q]);
let done = 0;
for (let i = 0; i < todo.length; i += 50) {
  const ids = todo.slice(i, i + 50);
  const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=sitelinks&sitefilter=enwiki&ids=${ids.join('|')}`;
  const { entities = {} } = await getJson(url);
  const titles = Object.fromEntries(ids.map((q) => [q, entities[q]?.sitelinks?.enwiki?.title]).filter(([, t]) => t));
  const found = await getExtracts('en', Object.values(titles));
  for (const [q, t] of Object.entries(titles)) {
    const a = found[t];
    if (!a) continue;
    const summary = quoteSummary(a.extract);
    if (summary.length < 60) continue;
    buckets[bucketOf(q)][q] = { name: a.title.replace(/ \([^)]*\)$/, ''), summary, wikipedia: a.url, rev: a.rev };
    done++;
  }
  if (i % 1000 === 0) save();
}
save();
console.log(`${done} fichas en inglés nuevas; sin artículo inglés: ${todo.length - done} de ${points.length}`);
