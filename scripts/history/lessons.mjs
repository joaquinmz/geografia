// Clases de historia: descarga de fuentes, validación y construcción.
//   node scripts/history/lessons.mjs fetch     → data/history/lessons/raw/<id>.json (necesita red: se ejecuta en la Action)
//   node scripts/history/lessons.mjs media     → data/history/lessons/media/<id>.json (fotos y vídeos de los artículos; red)
//   node scripts/history/lessons.mjs validate  → comprueba que cada cifra y nombre de las clases sale en sus fuentes
//   node scripts/history/lessons.mjs build     → public/history/lessons/<id>.json + index.json
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { getJson } from './lib/http.mjs';
import { getMediaInfos, getPhotoInfos } from './lib/commons.mjs';
import { checkLessonText } from './lib/lessons.mjs';

const DIR = 'data/history/lessons';
const OUT = 'public/history/lessons';
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const ids = (sub) => (existsSync(join(DIR, sub)) ? readdirSync(join(DIR, sub)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : []);

/** Artículo completo en texto plano, con su imagen principal y sus coordenadas. */
async function getArticle(lang, title) {
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&redirects=1` +
    `&prop=extracts|revisions|info|pageimages|coordinates&explaintext=1&rvprop=ids&inprop=url&piprop=name` +
    `&titles=${encodeURIComponent(title)}`;
  const data = await getJson(url);
  const p = Object.values(data.query?.pages ?? {})[0];
  if (!p || p.missing !== undefined || !p.extract) return null;
  const c = p.coordinates?.[0];
  return {
    lang,
    title: p.title,
    url: p.fullurl,
    rev: p.revisions?.[0]?.revid ?? null,
    image: p.pageimage ?? null,
    coord: c ? [Math.round(c.lon * 1e4) / 1e4, Math.round(c.lat * 1e4) / 1e4] : null,
    // Sin las secciones de referencias, que solo añaden ruido.
    text: p.extract.split(/\n== (Referencias|Notas|Bibliografía|Véase también|Enlaces externos|References|Notes|See also|Further reading|External links|Bibliography) ==/)[0].trim(),
  };
}

async function fetchAll() {
  const only = process.argv[3];
  for (const id of ids('sources')) {
    if (only && id !== only) continue;
    if (!only && existsSync(join(DIR, 'raw', `${id}.json`))) continue; // ya descargada
    const src = readJson(join(DIR, 'sources', `${id}.json`));
    const articles = {};
    const missing = [];
    for (const [lang, titles] of Object.entries(src.articles)) {
      for (const t of titles) {
        const a = await getArticle(lang, t);
        if (a) articles[`${lang}:${t}`] = a;
        else missing.push(`${lang}:${t}`);
      }
    }
    const files = [...new Set([...Object.values(articles).map((a) => a.image), ...(src.photos ?? [])].filter(Boolean))];
    const photos = await getPhotoInfos(files);
    mkdirSync(join(DIR, 'raw'), { recursive: true });
    writeFileSync(join(DIR, 'raw', `${id}.json`), JSON.stringify({ id, fetched: new Date().toISOString(), missing, articles, photos }, null, 1));
    console.log(`${id}: ${Object.keys(articles).length} artículos, ${missing.length} sin encontrar, ${Object.keys(photos).length} fotos`);
    if (missing.length) console.log('  sin encontrar:', missing.join(', '));
  }
}

/** Archivos de imagen y vídeo de un artículo, con su pie de foto si la API REST lo da. */
async function articleMedia(lang, title) {
  try {
    const d = await getJson(`https://${lang}.wikipedia.org/api/rest_v1/page/media-list/${encodeURIComponent(title.replace(/ /g, '_'))}`);
    return (d.items ?? [])
      .filter((x) => (x.type === 'image' || x.type === 'video') && x.showInGallery !== false && x.title?.startsWith('File:'))
      .map((x) => ({ file: x.title.slice(5).replace(/_/g, ' '), caption: x.caption?.text?.trim() || null }));
  } catch {
    // Sin la API REST: lista simple de archivos del artículo (sin pie de foto).
    const d = await getJson(`https://${lang}.wikipedia.org/w/api.php?action=query&format=json&prop=images&imlimit=max&titles=${encodeURIComponent(title)}`);
    const p = Object.values(d.query?.pages ?? {})[0];
    return (p?.images ?? []).map((x) => ({ file: x.title.replace(/^[^:]+:/, ''), caption: null }));
  }
}

// Iconos, banderas, escudos pequeños y similares no sirven como plano de documental.
const JUNK = /(\bicon|flag[ _]of|bandera[ _]de|\blogo|wikipedia|wikimedia|commons-logo|disambig|padlock|portal-puzzle|\bstub\b)/i;

/** Todas las fotos y vídeos libres de los artículos de cada clase (para el modo documental). */
async function fetchMedia() {
  const only = process.argv[3];
  mkdirSync(join(DIR, 'media'), { recursive: true });
  for (const id of ids('raw')) {
    if (only && id !== only) continue;
    if (!only && existsSync(join(DIR, 'media', `${id}.json`))) continue;
    const raw = readJson(join(DIR, 'raw', `${id}.json`));
    const found = new Map(); // archivo → { caption: {es?, en?}, from }
    for (const a of Object.values(raw.articles)) {
      for (const m of await articleMedia(a.lang, a.title)) {
        if (JUNK.test(m.file) || !/\.(jpe?g|png|webm|ogv|tiff?)$/i.test(m.file)) continue;
        const cur = found.get(m.file) ?? { caption: {}, from: `${a.lang}:${a.title}` };
        if (m.caption && !cur.caption[a.lang]) cur.caption[a.lang] = m.caption;
        found.set(m.file, cur);
      }
    }
    const infos = await getMediaInfos([...found.keys()]);
    const items = Object.values(infos)
      .filter((x) => x.allowed && (x.type === 'video' || (x.w ?? 0) >= 500))
      .map((x) => ({ ...x, caption: found.get(x.file)?.caption ?? {}, from: found.get(x.file)?.from }));
    writeFileSync(join(DIR, 'media', `${id}.json`), JSON.stringify({ id, fetched: new Date().toISOString(), items }, null, 1));
    console.log(`${id}: ${items.filter((x) => x.type === 'image').length} fotos, ${items.filter((x) => x.type === 'video').length} vídeos (de ${found.size} archivos)`);
  }
}

/** Devuelve la lista de problemas de una clase. */
export function validateLesson(lesson, raw) {
  const problems = [];
  if (!raw) return [`${lesson.id}: faltan las fuentes (raw)`];
  const texts = Object.values(raw.articles).map((a) => a.text);
  const place = (k) => raw.articles[k];
  lesson.scenes.forEach((s, i) => {
    for (const lang of ['es', 'en']) {
      const t = s.text?.[lang];
      if (!t) { problems.push(`escena ${i + 1}: falta el texto ${lang}`); continue; }
      const words = t.split(/\s+/).length;
      if (words > 70) problems.push(`escena ${i + 1} ${lang}: ${words} palabras (máx. 70)`);
      // Todo lo que se lee en la escena se comprueba: texto, rótulo, cifra, pregunta y leyenda.
      const extra = [
        s.card?.[lang],
        s.stat ? `Total: ${s.stat.value} ${s.stat.unit?.[lang] ?? ''}. ${s.stat.label[lang]}` : null,
        s.ask ? [s.ask.q[lang], ...s.ask.options.map((o) => o[lang]), s.ask.reveal[lang]].join('. ') : null,
        ...(s.zones ?? []).map((z) => z.label?.[lang]),
      ].filter(Boolean);
      if (s.ask && !(s.ask.answer >= 0 && s.ask.answer < s.ask.options.length)) problems.push(`escena ${i + 1}: respuesta fuera de rango`);
      for (const piece of [t, ...extra]) {
        const { missingNumbers, missingNames } = checkLessonText(piece, texts, lesson.aliases ?? {});
        if (missingNumbers.length) problems.push(`escena ${i + 1} ${lang}: cifras sin fuente: ${missingNumbers.join(', ')}`);
        if (missingNames.length) problems.push(`escena ${i + 1} ${lang}: nombres sin fuente: ${missingNames.join(', ')}`);
      }
    }
    for (const m of s.markers ?? []) {
      if (m.place && !place(m.place)?.coord) problems.push(`escena ${i + 1}: el lugar ${m.place} no tiene coordenadas en Wikipedia`);
      if (!m.place && !m.at) problems.push(`escena ${i + 1}: marcador sin lugar`);
    }
    if (s.photo && !raw.photos[s.photo]?.allowed) problems.push(`escena ${i + 1}: foto sin licencia libre o no descargada: ${s.photo}`);
    // Un año fuera de la era se dibuja fuera de la línea del tiempo (encima del rótulo).
    const era = lesson.era?.year;
    if (era && typeof s.year === 'number' && (s.year < era[0] || s.year > era[1]))
      problems.push(`escena ${i + 1}: año ${s.year} fuera de la era [${era.join(', ')}]`);
  });
  if (lesson.summary && (Array.isArray(lesson.summary) || !Array.isArray(lesson.summary.es) || !Array.isArray(lesson.summary.en)))
    problems.push('resumen: debe ser { es: [...], en: [...] }');
  for (const lang of ['es', 'en']) {
    (lesson.summary?.[lang] ?? []).forEach((t, i) => {
      const { missingNumbers, missingNames } = checkLessonText(t, texts, lesson.aliases ?? {});
      if (missingNumbers.length || missingNames.length) problems.push(`resumen ${lang} ${i + 1}: sin fuente: ${[...missingNumbers, ...missingNames].join(', ')}`);
    });
  }
  return problems.map((p) => `${lesson.id}: ${p}`);
}

function validateAll() {
  let n = 0;
  for (const id of ids('').filter((x) => x !== 'curriculum')) {
    const lesson = readJson(join(DIR, `${id}.json`));
    const rawPath = join(DIR, 'raw', `${id}.json`);
    const problems = validateLesson(lesson, existsSync(rawPath) ? readJson(rawPath) : null);
    problems.forEach((p) => console.log('✗', p));
    if (!problems.length) console.log('✓', id);
    n += problems.length;
  }
  if (n) process.exit(1);
}

function buildAll() {
  mkdirSync(OUT, { recursive: true });
  const ready = [];
  const covers = {};
  for (const id of ids('')) {
    const lesson = readJson(join(DIR, `${id}.json`));
    const raw = readJson(join(DIR, 'raw', `${id}.json`));
    const problems = validateLesson(lesson, raw);
    if (problems.length) { console.log(`✗ ${id} no se publica (${problems.length} problemas)`); continue; }
    const usedSources = new Map();
    const scenes = lesson.scenes.map((s) => ({
      ...s,
      markers: s.markers?.map((m) => {
        const a = m.place ? raw.articles[m.place] : null;
        if (a) usedSources.set(m.place, a);
        return { at: a?.coord ?? m.at, label: m.label, approx: !a };
      }),
      photo: s.photo ? (({ thumb, author, license, licenseUrl, pageUrl }) => ({ thumb, author, license, licenseUrl, pageUrl }))(raw.photos[s.photo]) : undefined,
    }));
    for (const k of lesson.sources ?? []) if (raw.articles[k]) usedSources.set(k, raw.articles[k]);
    const sources = [...usedSources.values()].map(({ lang, title, url, rev }) => ({ lang, title, url, rev }));
    writeFileSync(join(OUT, `${id}.json`), JSON.stringify({ id, title: lesson.title, era: lesson.era, style: lesson.style, scenes, sources, summary: lesson.summary }));
    ready.push(id);
    // Portada para el menú: la primera foto de la clase.
    const cover = scenes.find((x) => x.photo)?.photo?.thumb;
    if (cover) covers[id] = cover;
    console.log(`✓ ${id}: ${scenes.length} escenas`);
  }
  writeFileSync(join(OUT, 'index.json'), JSON.stringify({ ready, covers }));
}

const cmd = process.argv[2];
if (cmd === 'fetch') await fetchAll();
else if (cmd === 'media') await fetchMedia();
else if (cmd === 'validate') validateAll();
else if (cmd === 'build') buildAll();
else if (cmd) { console.error('Uso: lessons.mjs fetch|media|validate|build'); process.exit(1); }
