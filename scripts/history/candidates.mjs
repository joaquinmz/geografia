// Ejecuta las consultas SPARQL de queries/*.rq y guarda los candidatos por categoría,
// ordenados por número de ediciones de Wikipedia (medida objetiva de importancia).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CATEGORIES, DATA, ROOT, writeJson } from './lib/config.mjs';
import { sparql } from './lib/wikidata.mjs';

const only = process.argv[2];
let failed = 0;
for (const cat of Object.keys(CATEGORIES)) {
  if (only && only !== cat) continue;
  const parts = readFileSync(join(ROOT, 'scripts/history/queries', `${cat}.rq`), 'utf8').split(/^# ---$/m);
  const byQid = new Map();
  for (const q of parts) {
    try {
      for (const r of await sparql(q)) {
        const qid = r.item.value.split('/').pop();
        const m = /Point\((-?[\d.]+) (-?[\d.]+)\)/.exec(r.coord?.value ?? '');
        if (!m || byQid.has(qid)) continue;
        byQid.set(qid, {
          qid,
          label: r.itemLabel?.value ?? '',
          description: r.itemDescription?.value ?? '',
          sitelinks: Number(r.sl.value),
          lat: Number(m[2]),
          lon: Number(m[1]),
        });
      }
    } catch (e) {
      failed++;
      console.error(`✗ ${cat}: ${e.message} (puede ser un timeout; baja el LIMIT o sube el FILTER de sl)`);
    }
  }
  const list = [...byQid.values()].sort((a, b) => b.sitelinks - a.sitelinks);
  writeJson(join(DATA, 'candidates', `${cat}.json`), { retrieved: new Date().toISOString().slice(0, 10), candidates: list });
  console.log(`✓ ${cat}: ${list.length} candidatos`);
}
process.exit(failed ? 1 : 0);
