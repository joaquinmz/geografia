// Mapa masivo: miles de lugares de todos los países sacados de Wikidata, con el inicio del
// artículo de Wikipedia en español citado tal cual (sin textos redactados por IA).
//   node bulk.mjs candidates   consulta Wikidata por clases (necesita red)
//   node bulk.mjs select       elige los lugares por país (sin red)
//   node bulk.mjs thin        2.ª consulta para los países con pocos lugares (necesita red)
//   node bulk.mjs fetch        descarga datos, textos y fotos por lotes (necesita red)
//   node bulk.mjs all          los tres seguidos
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DATA, loadAll, readJson, writeJson } from './lib/config.mjs';
import { sparql, getEntities, simplifyEntity } from './lib/wikidata.mjs';
import { getExtracts } from './lib/wikipedia.mjs';
import { getPhotoInfos } from './lib/commons.mjs';
import { CLASSES, classQuery, thinQuery, unescoQuery } from './bulk/classes.mjs';
import { countryNames } from './lib/countries.mjs';
import { select } from './bulk/select.mjs';

const BULK = join(DATA, 'bulk');
const CANDIDATES = join(BULK, 'candidates.json');
const SELECTION = join(BULK, 'selection.json');
const RAW = join(BULK, 'raw.json');

const parsePoint = (v) => {
  const m = /Point\((-?[\d.eE]+) (-?[\d.eE]+)\)/.exec(v ?? '');
  return m ? [Number(m[2]), Number(m[1])] : null;
};

async function candidates() {
  const byQid = new Map();
  let failed = 0;
  for (const c of CLASSES) {
    try {
      const rows = await sparql(classQuery([c]));
      let n = 0;
      for (const r of rows) {
        const qid = r.item.value.split('/').pop();
        const p = parsePoint(r.coord?.value);
        if (!p || byQid.has(qid)) continue;
        byQid.set(qid, { qid, sl: Number(r.sl.value), lat: p[0], lon: p[1], cls: c.q });
        n++;
      }
      console.log(`✓ ${c.q} (${c.type}): ${n}`);
    } catch (e) {
      failed++;
      console.error(`✗ ${c.q}: ${e.message}`);
    }
  }
  try {
    const rows = await sparql(unescoQuery());
    let n = 0;
    for (const r of rows) {
      const qid = r.item.value.split('/').pop();
      const p = parsePoint(r.coord?.value);
      if (!p) continue;
      const prev = byQid.get(qid);
      if (prev) prev.unesco = true;
      else byQid.set(qid, { qid, sl: Number(r.sl.value), lat: p[0], lon: p[1], cls: null, unesco: true });
      n++;
    }
    console.log(`✓ Patrimonio de la Humanidad: ${n}`);
  } catch (e) {
    failed++;
    console.error(`✗ Unesco: ${e.message}`);
  }
  const list = [...byQid.values()].sort((a, b) => b.sl - a.sl);
  writeJson(CANDIDATES, { retrieved: new Date().toISOString().slice(0, 10), candidates: list }, false);
  console.log(`${list.length} candidatos`);
  return failed;
}

// Países con menos de THIN lugares elegidos: segunda consulta con clases más amplias y umbral bajo.
const THIN = 8;
async function thin() {
  const data = readJson(CANDIDATES);
  const sel = readJson(SELECTION).points;
  const count = {};
  for (const p of sel) if (p.country) count[p.country] = (count[p.country] ?? 0) + 1;
  const isos = Object.keys(countryNames()).filter((id) => (count[id] ?? 0) < THIN);
  console.log(`${isos.length} países con menos de ${THIN} lugares`);
  const byQid = new Map(data.candidates.map((c) => [c.qid, c]));
  let added = 0;
  for (const iso of isos) {
    let rows = [];
    try {
      rows = await sparql(thinQuery([iso]));
    } catch (e) {
      console.error(`✗ ${countryNames()[iso]}: ${e.message}`);
      continue;
    }
    for (const r of rows) {
      const qid = r.item.value.split('/').pop();
      const p = parsePoint(r.coord?.value);
      if (!p || byQid.has(qid)) continue;
      byQid.set(qid, { qid, sl: Number(r.sl.value), lat: p[0], lon: p[1], cls: r.cls.value.split('/').pop(), thin: true });
      added++;
    }
  }
  data.candidates = [...byQid.values()].sort((a, b) => b.sl - a.sl);
  writeJson(CANDIDATES, data, false);
  console.log(`✓ ${added} candidatos nuevos en países con pocos lugares`);
}

async function fetchAll({ refresh = false } = {}) {
  const sel = readJson(SELECTION).points;
  const raw = refresh ? {} : readJson(RAW, {});
  const todo = sel.filter((s) => !raw[s.qid]).map((s) => s.qid);
  console.log(`${todo.length} lugares por descargar`);
  const today = new Date().toISOString().slice(0, 10);
  // De 500 en 500, guardando cada lote para no perder lo hecho si algo falla.
  // Límite de tiempo propio para que la Action guarde lo descargado antes de su tiempo máximo.
  const deadline = Date.now() + Number(process.env.BULK_MAX_SECONDS ?? 3600) * 1000;
  for (let i = 0; i < todo.length; i += 250) {
    if (Date.now() > deadline) { console.log('⏱ Tiempo agotado: se guarda lo descargado; vuelve a lanzar bulk-fetch para seguir.'); break; }
    const batch = todo.slice(i, i + 250);
    const t0 = Date.now();
    const ents = await getEntities(batch);
    const simple = {};
    for (const q of batch) if (ents[q] && ents[q].missing === undefined) simple[q] = simplifyEntity(ents[q]);
    const titles = Object.values(simple).map((w) => w.sitelinks.eswiki).filter(Boolean);
    const extracts = await getExtracts('es', titles);
    const files = [...new Set(Object.values(simple).map((w) => w.image).filter(Boolean))];
    const photos = await getPhotoInfos(files);
    for (const q of batch) {
      const w = simple[q];
      if (!w) continue;
      const wp = w.sitelinks.eswiki ? extracts[w.sitelinks.eswiki] : null;
      raw[q] = {
        fetched: today,
        wikidata: { labels: w.labels, coords: w.coords, dates: w.dates, image: w.image, sitelinks: w.sitelinks.count },
        wikipedia: wp ? { ...wp, extract: wp.extract.slice(0, 1500) } : null,
        commons: w.image ? photos[w.image] ?? null : null,
      };
    }
    writeJson(RAW, raw, false);
    console.log(`  ${Math.min(i + 250, todo.length)}/${todo.length} (${Math.round((Date.now() - t0) / 1000)} s)`);
  }
}

const cmd = process.argv[2];
const curated = new Set(loadAll().seeds.map((s) => s.qid));
let failed = 0;
if (cmd === 'candidates' || cmd === 'all') failed += await candidates();
if (cmd === 'select' || cmd === 'all') {
  const points = select(readJson(CANDIDATES).candidates, curated);
  writeJson(SELECTION, { points }, false);
  const countries = new Set(points.map((p) => p.country).filter(Boolean));
  console.log(`✓ ${points.length} lugares elegidos en ${countries.size} países`);
}
if (cmd === 'thin') await thin();
if (cmd === 'fetch' || cmd === 'all') await fetchAll({ refresh: process.argv.includes('--refresh') });
if (!['candidates', 'select', 'thin', 'fetch', 'all'].includes(cmd)) { console.error('Uso: node bulk.mjs candidates|select|fetch|all'); process.exit(2); }
process.exit(failed ? 1 : 0);
