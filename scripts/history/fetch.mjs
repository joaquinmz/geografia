// Descarga de Wikidata, Wikipedia y Commons los datos de cada semilla (data/history/raw/<QID>.json).
//   node fetch.mjs [--cat guerras] [--refresh]   datos de las semillas
//   node fetch.mjs --further                     verifica libros/documentales sugeridos en texts/
//   node fetch.mjs --extra-en                    añade el artículo en inglés donde el español es corto
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DATA, listJson, loadAll, readJson, writeJson } from './lib/config.mjs';
import { getEntities, simplifyEntity } from './lib/wikidata.mjs';
import { getExtract } from './lib/wikipedia.mjs';
import { getPhotoInfo } from './lib/commons.mjs';

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const catArg = args.includes('--cat') ? args[args.indexOf('--cat') + 1] : null;
const norm = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

if (has('--further')) {
  let bad = 0;
  for (const f of listJson(join(DATA, 'texts'))) {
    const path = join(DATA, 'texts', f);
    const t = readJson(path);
    if (!t.further || t.further.verified) continue;
    const m = /^https:\/\/(es|en)\.wikipedia\.org\/wiki\/([^#?]+)$/.exec(t.further.wikipedia_url ?? '');
    const page = m && (await getExtract(m[1], decodeURIComponent(m[2])));
    // El artículo debe existir, mencionar al autor (por su último apellido) y el tema del punto
    // (la palabra de "match"), para no enlazar una obra que no trate de ese lugar.
    const surname = norm((t.further.author ?? '').split(/\s+/).pop() ?? '');
    const match = norm(t.further.match ?? '');
    const text = page ? norm(page.extract) : '';
    if (page && surname && match && text.includes(surname) && text.includes(match)) {
      t.further.verified = true;
      writeJson(path, t);
      console.log(`✓ ${f}: «${t.further.title}» verificado`);
    } else {
      bad++;
      console.error(`✗ ${f}: no se puede verificar «${t.further.title}» (artículo inexistente o no menciona a ${t.further.author} y «${t.further.match}»). Quita "further".`);
    }
  }
  process.exit(bad ? 1 : 0);
}

// Si el artículo en español es muy corto, guardamos también el inglés como segunda fuente.
const SHORT_WORDS = 80;
const isShort = (wp) => wp?.lang === 'es' && wp.extract.split(/\s+/).length < SHORT_WORDS;
const extraEn = async (w, wp) => (isShort(wp) && w.sitelinks.enwiki ? await getExtract('en', w.sitelinks.enwiki) : null);

if (has('--extra-en')) {
  let added = 0;
  for (const f of listJson(join(DATA, 'raw'))) {
    const path = join(DATA, 'raw', f);
    const raw = readJson(path);
    if (raw.wikipedia_en || !isShort(raw.wikipedia)) continue;
    const en = await extraEn(raw.wikidata, raw.wikipedia);
    if (!en) continue;
    raw.wikipedia_en = en;
    writeJson(path, raw);
    added++;
    console.log(`✓ ${raw.qid}: añadido ${en.url}`);
  }
  console.log(`${added} artículos en inglés añadidos`);
  process.exit(0);
}

const { seeds } = loadAll();
const todo = seeds.filter((s) => (!catArg || s.cat === catArg) && (has('--refresh') || !existsSync(join(DATA, 'raw', `${s.qid}.json`))));
console.log(`${todo.length} puntos por descargar`);
const entities = await getEntities(todo.map((s) => s.qid));
const today = new Date().toISOString().slice(0, 10);
let failed = 0;
for (const s of todo) {
  try {
    const e = entities[s.qid];
    if (!e || e.missing !== undefined) throw new Error('QID inexistente en Wikidata');
    const w = simplifyEntity(e);
    // Preferimos Wikipedia en español; si no existe, en inglés.
    const wp =
      (w.sitelinks.eswiki && (await getExtract('es', w.sitelinks.eswiki))) ||
      (w.sitelinks.enwiki && (await getExtract('en', w.sitelinks.enwiki))) ||
      null;
    const wikipedia_en = await extraEn(w, wp);
    const commons = w.image ? await getPhotoInfo(w.image) : null;
    writeJson(join(DATA, 'raw', `${s.qid}.json`), { qid: s.qid, fetched: today, wikidata: w, wikipedia: wp, ...(wikipedia_en && { wikipedia_en }), commons });
    console.log(`✓ ${s.qid} ${w.labels.es ?? w.labels.en}`);
  } catch (err) {
    failed++;
    console.error(`✗ ${s.qid}: ${err.message}`);
  }
}
process.exit(failed ? 1 : 0);
