// Convierte nombres escritos a mano (names/<cat>.json) en candidatos de QID para revisarlos.
// No decide nada: el QID correcto lo elige una persona en seeds/<cat>.json.
import { join } from 'node:path';
import { CATEGORIES, DATA, readJson, writeJson } from './lib/config.mjs';
import { searchEntities } from './lib/wikidata.mjs';

const only = process.argv[2];
for (const cat of Object.keys(CATEGORIES)) {
  if (only && only !== cat) continue;
  const names = readJson(join(DATA, 'names', `${cat}.json`), []);
  if (!names.length) continue;
  // Reanuda: los nombres ya resueltos en una ejecución anterior no se vuelven a buscar.
  const prev = new Map(readJson(join(DATA, 'resolved', `${cat}.json`), []).map((r) => [r.name, r]));
  const out = [];
  for (const n of names) {
    out.push(prev.get(n.name)?.candidates?.length ? { ...n, candidates: prev.get(n.name).candidates } : { ...n, candidates: await searchEntities(n.name, n.lang ?? 'es') });
  }
  writeJson(join(DATA, 'resolved', `${cat}.json`), out);
  console.log(`✓ ${cat}: ${out.length} nombres resueltos`);
}
