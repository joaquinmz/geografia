// Crea seeds/<cat>.json a partir de resolved/<cat>.json: toma el primer candidato de Wikidata
// salvo que data/history/overrides.json diga otro QID (o null para descartar el nombre).
// Después hay que revisar la lista: este paso solo ahorra copiar QIDs a mano.
import { join } from 'node:path';
import { CATEGORIES, DATA, readJson, writeJson } from './lib/config.mjs';

const overrides = readJson(join(DATA, 'overrides.json'), {});
for (const cat of Object.keys(CATEGORIES)) {
  const resolved = readJson(join(DATA, 'resolved', `${cat}.json`), []);
  const seeds = [];
  const missing = [];
  for (const r of resolved) {
    const qid = r.name in overrides ? overrides[r.name] : r.candidates[0]?.qid;
    if (!qid) { if (!(r.name in overrides)) missing.push(r.name); continue; }
    const s = { qid, rank: r.rank, type: r.type, name: r.name };
    if (r.sea) s.sea = true;
    seeds.push(s);
  }
  writeJson(join(DATA, 'seeds', `${cat}.json`), seeds);
  console.log(`${cat}: ${seeds.length} semillas${missing.length ? `; sin QID: ${missing.join(', ')}` : ''}`);
}
