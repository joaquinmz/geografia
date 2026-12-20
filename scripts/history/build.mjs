// Valida y genera public/history/index.json (mapa) y public/history/details/<bucket>.json (fichas).
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { DATA, ROOT, loadAll, readJson, writeJson } from './lib/config.mjs';
import { validateAll } from './lib/validate.mjs';
import { BUCKETS, buildOutputs } from './lib/build.mjs';

const data = loadAll();
const { errors, warnings } = validateAll(data);
warnings.forEach((w) => console.warn(`⚠ ${w}`));
if (errors.length) {
  errors.forEach((e) => console.error(`✗ ${e}`));
  console.error(`Build cancelado: ${errors.length} errores.`);
  process.exit(1);
}
const bulk = {
  points: readJson(join(DATA, 'bulk', 'selection.json'), { points: [] }).points,
  raw: readJson(join(DATA, 'bulk', 'raw.json'), {}),
};
const { index, details, skipped, dropped } = buildOutputs(data, bulk);
const out = join(ROOT, 'public', 'history');
rmSync(join(out, 'details'), { recursive: true, force: true });
writeJson(join(out, 'index.json'), { version: 2, generated: new Date().toISOString().slice(0, 10), buckets: BUCKETS, points: index }, false);
for (let b = 0; b < BUCKETS; b++) writeJson(join(out, 'details', `${b}.json`), details[b] ?? {}, false);
const byCat = {};
for (const p of index) byCat[p.c] = (byCat[p.c] ?? 0) + 1;
console.log(`✓ ${index.length} puntos (${skipped.length} curados sin texto omitidos)`);
for (const [c, n] of Object.entries(byCat)) console.log(`  ${c}: ${n}`);
for (const [why, n] of Object.entries(dropped)) console.log(`  descartados por ${why}: ${n}`);
