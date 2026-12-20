import { loadAll } from './lib/config.mjs';
import { validateAll } from './lib/validate.mjs';

const { errors, warnings } = validateAll(loadAll());
for (const w of warnings) console.warn(`⚠ ${w}`);
for (const e of errors) console.error(`✗ ${e}`);
console.log(`${errors.length} errores, ${warnings.length} avisos`);
process.exit(errors.length ? 1 : 0);
