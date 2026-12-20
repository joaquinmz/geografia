import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const DATA = join(ROOT, 'data', 'history');

export const CATEGORIES = {
  monumentos: 'Monumentos y patrimonio',
  guerras: 'Guerras y batallas',
  ciencia: 'Ciencia',
  hitos: 'Hitos históricos',
  ingenieria: 'Ingeniería',
  arte: 'Arte, exploraciones y descubrimientos',
};

export function readJson(path, fallback = undefined) {
  if (!existsSync(path)) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Falta ${path}`);
  }
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function writeJson(path, data, pretty = true) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, pretty ? 2 : 0) + '\n');
}

export const listJson = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')) : []);

/** Carga semillas, datos descargados y textos desde data/history. */
export function loadAll(dataDir = DATA) {
  const seeds = [];
  for (const cat of Object.keys(CATEGORIES)) {
    for (const s of readJson(join(dataDir, 'seeds', `${cat}.json`), [])) seeds.push({ ...s, cat });
  }
  const raws = {};
  for (const f of listJson(join(dataDir, 'raw'))) raws[f.replace('.json', '')] = readJson(join(dataDir, 'raw', f));
  const texts = {};
  for (const f of listJson(join(dataDir, 'texts'))) texts[f.replace('.json', '')] = readJson(join(dataDir, 'texts', f));
  return { seeds, raws, texts };
}
