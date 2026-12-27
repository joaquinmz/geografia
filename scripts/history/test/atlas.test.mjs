// Fichas del Atlas 3D: que cada país tenga la suya, completa y en los dos idiomas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, readJson } from '../lib/config.mjs';

const isos = [...readFileSync(join(ROOT, 'src/data/countries.ts'), 'utf8').matchAll(/iso2: '(..)'/g)].map((m) => m[1]);
const both = (t, where) => {
  for (const lang of ['es', 'en']) assert.ok(t?.[lang]?.trim(), `${where}: falta ${lang}`);
};

test('cada país del globo tiene su ficha completa', () => {
  for (const iso of isos) {
    const file = join(ROOT, 'public/atlas', `${iso}.json`);
    assert.ok(existsSync(file), `falta public/atlas/${iso}.json`);
    const c = readJson(file);
    assert.ok(c.languages.length > 0, `${iso}: sin idiomas`);
    for (const l of c.languages) {
      both(l.name, `${iso} idioma`);
      assert.ok(['official', 'regional', 'spoken'].includes(l.status), `${iso}: ${l.status}`);
      if (l.share !== undefined) assert.ok(l.share > 0 && l.share <= 100, `${iso}: ${l.share} %`);
    }
    both(c.now, `${iso} situación`);
    both(c.history, `${iso} historia`);
    both(c.milestone.title, `${iso} hito`);
    both(c.milestone.text, `${iso} hito`);
    assert.ok(c.milestone.year, `${iso}: hito sin año`);
    assert.match(c.wikipedia.en, /^https:\/\/en\.wikipedia\.org\//);
    assert.match(c.updated, /^20\d\d-(0[1-9]|1[0-2])$/);
  }
});

test('las cifras coinciden en español y en inglés', () => {
  const years = (s) => [...new Set(s.match(/\b(1\d{3}|20[0-3]\d)\b/g) ?? [])].sort().join(' ');
  for (const iso of isos) {
    const c = readJson(join(ROOT, 'public/atlas', `${iso}.json`));
    for (const k of ['now', 'history']) assert.equal(years(c[k].es), years(c[k].en.replace(/\b(\d{4})s\b/g, '')), `${iso} ${k}`);
  }
});
