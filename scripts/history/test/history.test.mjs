import { chunkOf, shrink, simplifyRing } from '../borders.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { dateEs, dateLabel } from '../lib/dates.mjs';
import { checkText } from '../lib/text-check.mjs';
import { parseTime } from '../lib/wikidata.mjs';
import { isAllowedLicense } from '../lib/commons.mjs';
import { validateAll } from '../lib/validate.mjs';
import { buildOutputs, bucketOf, quoteSummary } from '../lib/build.mjs';

const extract = 'La batalla de Waterloo se libró el 18 de junio de 1815 cerca de Bruselas. Napoleón Bonaparte fue derrotado por el duque de Wellington y Blücher.';
const summary = 'En Waterloo, cerca de Bruselas, se enfrentaron el 18 de junio de 1815 el ejército de Napoleón Bonaparte y las fuerzas aliadas del duque de Wellington y de Blücher. La derrota francesa puso fin al Imperio napoleónico y cerró más de veinte años de guerras en Europa. Hoy el campo de batalla es un lugar de memoria y de visita, con un museo y un gran montículo coronado por un león de bronce que recuerda aquellos días.';

const okRaw = () => ({
  qid: 'Q48314', fetched: '2026-12-20',
  wikidata: { labels: { es: 'Batalla de Waterloo', en: 'Battle of Waterloo' }, descriptions: {}, coords: [50.68, 4.41], dates: { start: null, end: null, point: { y: 1815, m: 6, d: 18, precision: 11 } } },
  wikipedia: { url: 'https://es.wikipedia.org/wiki/Batalla_de_Waterloo', rev: 1, extract },
  commons: { file: 'a.jpg', author: 'X', license: 'CC BY-SA 4.0', allowed: true, thumb: 'https://upload.wikimedia.org/a.jpg', pageUrl: 'u' },
});
const seed = { qid: 'Q48314', cat: 'guerras', rank: 1, type: 'batalla' };
const run = (over = {}) => {
  const raw = { ...okRaw(), ...(over.raw ?? {}) };
  return validateAll({ seeds: [{ ...seed, ...(over.seed ?? {}) }, ...(over.extraSeeds ?? [])], raws: { Q48314: raw, ...(over.extraRaws ?? {}) }, texts: over.texts ?? { Q48314: { summary_es: summary } } });
};

test('fechas en español', () => {
  assert.equal(dateEs({ y: 1815, m: 6, d: 18, precision: 11 }), '18 de junio de 1815');
  assert.equal(dateEs({ y: -44, m: 3, d: 15, precision: 11 }), '15 de marzo de 44 a. C.');
  assert.equal(dateEs({ y: 1889, precision: 9 }), '1889');
  assert.equal(dateLabel({ start: { y: 1914, precision: 9 }, end: { y: 1918, precision: 9 } }), '1914–1918');
});

test('parseTime respeta la precisión', () => {
  assert.deepEqual(parseTime({ time: '+1815-06-18T00:00:00Z', precision: 11 }), { y: 1815, m: 6, d: 18, precision: 11 });
  assert.deepEqual(parseTime({ time: '+1889-01-01T00:00:00Z', precision: 9 }), { y: 1889, m: null, d: null, precision: 9 });
});

test('licencias de foto', () => {
  for (const l of ['CC BY-SA 4.0', 'CC BY 3.0', 'CC0', 'Public domain', 'FAL', 'GFDL 1.2', 'Attribution']) assert.ok(isAllowedLicense(l), l);
  for (const l of ['CC BY-NC 4.0', 'All rights reserved', '']) assert.ok(!isAllowedLicense(l), l);
});

test('el texto contra fuentes detecta años y nombres inventados', () => {
  const ok = checkText('Napoleón fue derrotado en 1815.', [extract]);
  assert.deepEqual(ok.missingNumbers, []);
  const bad = checkText('Napoleón fue derrotado en 1816 por Kutuzov.', [extract]);
  assert.deepEqual(bad.missingNumbers, ['1816']);
  assert.deepEqual(bad.missingNames, ['Kutuzov']);
});

test('un punto correcto no da errores', () => {
  const { errors } = run();
  assert.deepEqual(errors, []);
});

test('coordenadas inválidas o en el mar', () => {
  assert.match(run({ raw: { wikidata: { ...okRaw().wikidata, coords: [95, 4] } } }).errors.join(), /fuera de rango/);
  assert.match(run({ raw: { wikidata: { ...okRaw().wikidata, coords: [0, 0] } } }).errors.join(), /\(0,0\)/);
  assert.match(run({ raw: { wikidata: { ...okRaw().wikidata, coords: [0, -140] } } }).errors.join(), /mar/);
  assert.deepEqual(run({ seed: { sea: true }, raw: { wikidata: { ...okRaw().wikidata, coords: [0, -140] } } }).errors, []);
});

test('fechas incoherentes y futuras', () => {
  const w = okRaw().wikidata;
  assert.match(run({ raw: { wikidata: { ...w, dates: { start: { y: 1900 }, end: { y: 1800 }, point: null } } } }).errors.join(), /posterior/);
  assert.match(run({ raw: { wikidata: { ...w, dates: { start: { y: 3000 }, end: null, point: null } } } }).errors.join(), /futuro/);
  assert.match(run({ raw: { wikidata: { ...w, dates: { start: null, end: null, point: null } } } }).errors.join(), /necesita fecha/);
});

test('duplicados por QID y por cercanía', () => {
  assert.match(run({ extraSeeds: [seed] }).errors.join(), /duplicado/);
  const other = { qid: 'Q1', cat: 'guerras', rank: 2, type: 'batalla' };
  const raw2 = { ...okRaw(), qid: 'Q1', wikidata: { ...okRaw().wikidata, labels: { es: 'Waterloo', en: 'Waterloo' }, coords: [50.6801, 4.4101] } };
  assert.match(run({ extraSeeds: [other], extraRaws: { Q1: raw2 } }).errors.join(), /posible duplicado/);
});

test('licencia no permitida, texto con cifra inventada y lectura sin verificar', () => {
  assert.match(run({ raw: { commons: { ...okRaw().commons, license: 'CC BY-NC 4.0', allowed: false } } }).errors.join(), /licencia/);
  const t = { Q48314: { summary_es: summary.replace('1815', '1816') } };
  assert.match(run({ texts: t }).errors.join(), /1816/);
  const t2 = { Q48314: { summary_es: summary, further: { kind: 'libro', title: 'X', wikipedia_url: 'https://es.wikipedia.org/wiki/X' } } };
  assert.match(run({ texts: t2 }).errors.join(), /verificada/);
});

test('build une datos y omite puntos sin texto', () => {
  const data = { seeds: [seed, { qid: 'Q2', cat: 'guerras', rank: 2, type: 'batalla' }], raws: { Q48314: okRaw() }, texts: { Q48314: { summary_es: summary } } };
  const { index, details, skipped } = buildOutputs(data);
  assert.equal(index.length, 1);
  assert.equal(index[0].n, 'Batalla de Waterloo');
  assert.equal(details[bucketOf('Q48314')].Q48314.date, '18 de junio de 1815');
  assert.equal(details[bucketOf('Q48314')].Q48314.sources.length, 2);
  assert.deepEqual(skipped, ['Q2']);
});

test('el artículo en inglés también cuenta como fuente', async () => {
  const { sourcesFor } = await import('../lib/validate.mjs');
  const { checkText } = await import('../lib/text-check.mjs');
  const raw = {
    wikidata: { labels: { es: 'Isla Ellis' }, dates: null },
    wikipedia: { extract: 'Pequeño islote del puerto de Nueva York.' },
    wikipedia_en: { extract: 'It was the busiest immigrant inspection station from 1892 to 1954.' },
  };
  assert.deepEqual(checkText('Funcionó entre 1892 y 1954.', sourcesFor(raw)).missingNumbers, []);
});

test('la cita de Wikipedia corta por frases completas y limpia restos de formato', () => {
  const ex = 'La Alhambra ( ) es una ciudad palatina andalusí situada en Granada. ' + 'Fue residencia de la dinastía nazarí y hoy es uno de los monumentos más visitados de España. '.repeat(3) + 'Final que no debe salir.';
  const q = quoteSummary(ex);
  assert.ok(q.startsWith('La Alhambra es una ciudad palatina'));
  assert.ok(q.endsWith('.'));
  assert.ok(!q.includes('Final que no debe salir'));
});

test('los lugares masivos sin artículo en español se descartan', () => {
  const bulk = {
    points: [{ qid: 'Q1', cat: 'guerras', type: 'batalla', rank: 3, country: '250' }, { qid: 'Q2', cat: 'guerras', type: 'batalla', rank: 3, country: '250' }],
    raw: {
      Q1: { fetched: '2026-12-20', wikidata: { labels: { es: 'Batalla A' }, coords: [48, 2], dates: { start: { y: 1500, m: null, d: null, precision: 9 }, end: null, point: null } }, wikipedia: { url: 'https://es.wikipedia.org/wiki/A', rev: 1, extract: 'La batalla A fue un enfrentamiento librado en el año 1500 cerca de París entre dos ejércitos muy numerosos.' }, commons: null },
      Q2: { fetched: '2026-12-20', wikidata: { labels: { es: 'Batalla B' }, coords: [48, 2], dates: null }, wikipedia: null, commons: null },
    },
  };
  const { index, details, dropped } = buildOutputs({ seeds: [], raws: {}, texts: {} }, bulk);
  assert.deepEqual(index.map((p) => p.id), ['Q1']);
  assert.equal(details[bucketOf('Q1')].Q1.quote, true);
  assert.equal(dropped['sin artículo en español'], 1);
});

import { checkLessonText } from '../lib/lessons.mjs';
test('clases: cifras con separador de miles y alias de nombres', () => {
  const src = ['Modern humans reached Europe about 45,000 years ago and Hawaii later.'];
  assert.deepEqual(checkLessonText('Llegaron a Europa hace 45 000 años.', src).missingNumbers, []);
  assert.deepEqual(checkLessonText('Llegaron hace 46 000 años.', src).missingNumbers, ['46000']);
  assert.deepEqual(checkLessonText('Luego vino Narnia.', src).missingNames, ['Narnia']);
  assert.deepEqual(checkLessonText('Después llegaron a la isla Hawái.', src, { Hawái: 'Hawaii' }).missingNames, []);
});

test('fronteras: simplifica sin romper los anillos y tira las islas minúsculas', () => {
  const dense = [];
  for (let i = 0; i < 40; i++) dense.push([i / 10, 0]);
  dense.push([4, 0], [4, 4], [0, 4], [0, 0]);
  assert.deepEqual(simplifyRing(dense, 0.05), [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]]);
  const islet = [[10, 10], [10.05, 10], [10.05, 10.05], [10, 10.05], [10, 10]];
  assert.equal(shrink({ type: 'MultiPolygon', coordinates: [[dense], [islet]] }).length, 1);
  // Un estado formado solo por una isla diminuta no desaparece.
  assert.equal(shrink({ type: 'Polygon', coordinates: [islet] }).length, 1);
});

test('fronteras: cada año cae en su archivo', () => {
  assert.deepEqual([-1, 0, 476, 1499, 1500, 1519, 1815].map(chunkOf), [-100, 0, 400, 1400, 1500, 1500, 1800]);
});
