// Valida y genera public/history/index.json (mapa) y public/history/details/<categoría>.json (fichas).
import { join } from 'node:path';
import { CATEGORIES, ROOT, loadAll, writeJson } from './lib/config.mjs';
import { validateAll } from './lib/validate.mjs';
import { buildOutputs } from './lib/build.mjs';

const data = loadAll();
const { errors, warnings } = validateAll(data);
warnings.forEach((w) => console.warn(`⚠ ${w}`));
if (errors.length) {
  errors.forEach((e) => console.error(`✗ ${e}`));
  console.error(`Build cancelado: ${errors.length} errores.`);
  process.exit(1);
}
const { index, details, skipped } = buildOutputs(data);
const out = join(ROOT, 'public', 'history');
writeJson(join(out, 'index.json'), { version: 1, generated: new Date().toISOString().slice(0, 10), points: index }, false);
for (const cat of Object.keys(CATEGORIES)) writeJson(join(out, 'details', `${cat}.json`), details[cat] ?? {}, false);
console.log(`✓ ${index.length} puntos (${skipped.length} sin texto omitidos)`);
for (const cat of Object.keys(CATEGORIES)) console.log(`  ${cat}: ${Object.keys(details[cat] ?? {}).length}`);
