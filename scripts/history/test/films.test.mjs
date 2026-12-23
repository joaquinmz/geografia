import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/config.mjs';

const DIR = join(ROOT, 'public', 'history', 'films');
const films = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'index.json') : [];
const both = (t) => Boolean(t.en && t.es);

test('la lista de películas está al día', () => {
  assert.deepEqual(JSON.parse(readFileSync(join(DIR, 'index.json'), 'utf8')), films.map((f) => f.slice(0, -5)).sort());
});

for (const f of films) {
  const film = JSON.parse(readFileSync(join(DIR, f), 'utf8'));
  test(`película ${film.id}: planos seguidos, frases en orden e imágenes con autor`, () => {
    assert.ok(existsSync(join(DIR, `${film.id}.mp3`)));
    let t = 0;
    for (const s of film.shots) {
      assert.ok(Math.abs(s.t0 - t) < 0.01, `hueco en ${t}`);
      assert.ok(s.image || s.video || s.map || s.title, `plano sin imagen en ${s.t0}`);
      if (s.image) assert.ok(film.images[s.image], s.image);
      if (s.video) assert.ok(film.videos[s.video], s.video);
      for (const t of [s.title, s.subtitle, s.chapter, s.map?.date, ...(s.map?.marks ?? []).map((m) => m.label)]) if (t) assert.ok(both(t), JSON.stringify(t));
      let last = s.t0;
      for (const l of s.lines) {
        assert.ok(l.t0 >= last - 0.01 && l.t1 > l.t0 && l.t1 <= s.t1 + 0.01 && both(l), l.en);
        last = l.t1;
      }
      t = s.t1;
    }
    assert.ok(Math.abs(t - film.duration) < 0.01);
    for (const v of Object.values(film.videos ?? {})) assert.ok(v.url.startsWith('https://upload.wikimedia.org/') && v.author && v.license && both(v.caption), v.file);
    for (const im of Object.values(film.images)) {
      assert.ok(im.author && im.license && both(im.caption), im.file);
      assert.ok(existsSync(join(ROOT, 'public', im.url)), im.url);
    }
  });
}
