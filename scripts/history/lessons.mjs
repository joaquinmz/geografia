// Clases de historia: descarga de fuentes, validación y construcción.
//   node scripts/history/lessons.mjs fetch     → data/history/lessons/raw/<id>.json (necesita red: se ejecuta en la Action)
//   node scripts/history/lessons.mjs media     → data/history/lessons/media/<id>.json (fotos y vídeos de los artículos; red)
//   node scripts/history/lessons.mjs validate  → comprueba que cada cifra y nombre de las clases sale en sus fuentes
//   node scripts/history/lessons.mjs build     → public/history/lessons/<id>.json + index.json
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { getJson } from './lib/http.mjs';
import { getMediaInfos, getPhotoInfos } from './lib/commons.mjs';
import { checkLessonText } from './lib/lessons.mjs';

const DIR = 'data/history/lessons';
// Marca para la Action: un paso se paró por tiempo y hay que volver a lanzarla para seguir.
const MORE = process.env.MORE_FILE ?? '/tmp/history-more';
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
  // Se para a los 25 min para que la Action guarde lo hecho; la siguiente vez sigue por donde iba.
  const stopAt = Date.now() + Number(process.env.MEDIA_MAX_SECONDS ?? 1500) * 1000;
  for (const id of ids('raw')) {
    if (only && id !== only) continue;
    if (Date.now() > stopAt) { writeFileSync(MORE, 'more\n'); console.log('Tiempo agotado: el resto en la siguiente ejecución.'); break; }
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
    console.log(`${id}: ${found.size} archivos en los artículos…`);
    const infos = await getMediaInfos([...found.keys()]);
    const items = Object.values(infos)
      .filter((x) => x.allowed && (x.type === 'video' || (x.w ?? 0) >= 500))
      .map((x) => ({ ...x, caption: found.get(x.file)?.caption ?? {}, from: found.get(x.file)?.from }));
    writeFileSync(join(DIR, 'media', `${id}.json`), JSON.stringify({ id, fetched: new Date().toISOString(), items }, null, 1));
    console.log(`${id}: ${items.filter((x) => x.type === 'image').length} fotos, ${items.filter((x) => x.type === 'video').length} vídeos (de ${found.size} archivos)`);
  }
}

// ---------- Más fuentes de imagen, todas de dominio público ----------
// NASA (ciencia y espacio) e Internet Archive (noticiarios y películas del gobierno de EE. UU., Prelinger).
const NASA_LESSONS = new Set(['68-carrera-espacial', 'c01-eratostenes', 'c02-revolucion-cientifica', 'c10-einstein']);
const IA_COLLECTIONS = ['prelinger', 'universal_newsreels', 'fedflixnara'];
const sceneQueries = (lesson) =>
  [...new Set(lesson.scenes.map((s) => s.card?.en ?? s.title?.en).filter((q) => q && !/^\d/.test(q) && q.split(' ').length <= 6))];

async function nasaItems(lesson) {
  const out = [];
  for (const q of sceneQueries(lesson)) {
    let d;
    try { d = await getJson(`https://images-api.nasa.gov/search?q=${encodeURIComponent(q)}&media_type=image,video&page_size=6`); } catch { continue; }
    for (const it of d.collection?.items ?? []) {
      const m = it.data?.[0];
      if (!m || out.some((x) => x.pageUrl.endsWith(m.nasa_id))) continue;
      const thumb = it.links?.find((l) => l.rel === 'preview')?.href;
      let src;
      if (m.media_type === 'video') {
        try {
          const files = await getJson(`https://images-api.nasa.gov/asset/${encodeURIComponent(m.nasa_id)}`);
          src = (files.collection?.items ?? []).map((x) => x.href).find((h) => /~(small|mobile)\.mp4$/i.test(h)) ?? (files.collection?.items ?? []).map((x) => x.href).find((h) => /\.mp4$/i.test(h));
        } catch { continue; }
        if (!src) continue;
      }
      out.push({
        file: `nasa:${m.nasa_id}`, type: m.media_type === 'video' ? 'video' : 'image', w: 1280, h: 720,
        author: m.center ? `NASA ${m.center}` : 'NASA', license: 'Public domain', licenseUrl: null,
        pageUrl: `https://images.nasa.gov/details/${m.nasa_id}`, thumb: thumb?.replace('~thumb', '~medium') ?? null, src: src?.replace('http://', 'https://'),
        desc: `${m.title ?? ''} ${(m.keywords ?? []).join(' ')}`.slice(0, 300), caption: { en: m.title }, allowed: true, source: 'nasa',
      });
    }
  }
  return out;
}

async function archiveItems(lesson) {
  const [y0, y1] = lesson.era.year ?? [0, 0];
  if (y1 < 1895) return [];
  const out = [];
  for (const q of sceneQueries(lesson)) {
    const query = `(${q.replace(/[()":]/g, ' ')}) AND mediatype:movies AND collection:(${IA_COLLECTIONS.join(' OR ')})`;
    let d;
    try { d = await getJson(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(query)}&fl[]=identifier&fl[]=title&fl[]=year&fl[]=date&rows=4&output=json`); } catch { continue; }
    for (const doc of d.response?.docs ?? []) {
      if (out.some((x) => x.file === `ia:${doc.identifier}`)) continue;
      const year = Number(doc.year ?? String(doc.date ?? '').slice(0, 4)) || null;
      // Solo imágenes de la época de la clase (o justo después), nunca de antes.
      if (!year || year < y0 - 1 || year > y1 + 3) continue;
      let meta;
      try { meta = await getJson(`https://archive.org/metadata/${encodeURIComponent(doc.identifier)}`); } catch { continue; }
      const lic = String(meta.metadata?.licenseurl ?? '');
      if (lic && !/publicdomain|zero/.test(lic)) continue;
      const mp4s = (meta.files ?? []).filter((f) => /\.mp4$/i.test(f.name) && Number(f.size) > 500000).sort((a, b) => Number(a.size) - Number(b.size));
      if (!mp4s.length) continue;
      out.push({
        file: `ia:${doc.identifier}`, type: 'video', w: 640, h: 480,
        author: String(meta.metadata?.creator ?? meta.metadata?.publisher ?? 'Internet Archive').slice(0, 80), license: 'Public domain', licenseUrl: lic || null,
        pageUrl: `https://archive.org/details/${doc.identifier}`, thumb: `https://archive.org/services/img/${doc.identifier}`,
        src: `https://archive.org/download/${doc.identifier}/${encodeURIComponent(mp4s[0].name)}#t=15`,
        desc: `${doc.title ?? ''} ${String(meta.metadata?.description ?? '').replace(/<[^>]*>/g, ' ')}`.slice(0, 300), caption: { en: doc.title }, allowed: true, source: 'archive', year,
      });
    }
  }
  return out;
}

/** Añade al archivo media/<id>.json lo de NASA e Internet Archive (rehace solo esa parte). */
async function fetchMediaExtra() {
  const only = process.argv[3];
  const stopAt = Date.now() + Number(process.env.MEDIA_MAX_SECONDS ?? 1500) * 1000;
  for (const id of ids('')) {
    if (id === 'curriculum' || (only && id !== only)) continue;
    if (Date.now() > stopAt) { writeFileSync(MORE, 'more\n'); console.log('Tiempo agotado: el resto en la siguiente ejecución.'); break; }
    const path = join(DIR, 'media', `${id}.json`);
    if (!existsSync(path)) continue;
    const lesson = readJson(join(DIR, `${id}.json`));
    const media = readJson(path);
    if (!only && media.extraFetched) continue;
    const base = media.items.filter((x) => !x.source);
    const extra = [...(NASA_LESSONS.has(id) ? await nasaItems(lesson) : []), ...(await archiveItems(lesson))];
    writeFileSync(path, JSON.stringify({ ...media, extraFetched: new Date().toISOString(), items: [...base, ...extra] }, null, 1));
    console.log(`${id}: +${extra.length} (NASA ${extra.filter((x) => x.source === 'nasa').length}, Internet Archive ${extra.filter((x) => x.source === 'archive').length})`);
  }
}

// ---------- Vídeos: candidatos para revisar ----------
// Parte de los artículos de la clase, no del título poético de la escena: artículo → elemento de Wikidata →
// su categoría en Commons → vídeos de esa categoría, más los que llevan el nombre exacto del tema.
// Se guardan en video/<id>.json como CANDIDATOS. Ninguno se publica hasta estar en data/history/videos-ok.json.
const JUNK_VIDEO = /(minecraft|roblox|gameplay|video ?game|let'?s play|tutorial|lecture|conference|interview|wikimania|wikipedia|editathon|trailer|karaoke|unboxing|webinar|podcast|slideshow|presentation|screencast|lyrics|pronunciation|spoken|sign language)/i;
const ADULT = /(sexual|intercourse|\bsex\b|porn|erotic|\bnud(e|ity|ism)|naked|genital|masturbat|ejaculat|fetish|striptease|penis|vagina|vulva)/i;
const stripTags = (x) => (x ?? '').replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

/** Títulos de Wikipedia en inglés → categoría principal del tema en Commons (propiedad P373 de Wikidata). */
async function commonsCategories(titles) {
  const out = {};
  for (const batch of chunk(titles, 50)) {
    const d = await getJson(`https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageprops&ppprop=wikibase_item&titles=${encodeURIComponent(batch.join('|'))}`);
    const qids = Object.values(d.query?.pages ?? {}).map((p) => [p.title, p.pageprops?.wikibase_item]).filter(([, q]) => q);
    if (!qids.length) continue;
    const e = await getJson(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=${[...new Set(qids.map(([, q]) => q))].join('|')}`);
    for (const [t, q] of qids) {
      const cat = e.entities?.[q]?.claims?.P373?.[0]?.mainsnak?.datavalue?.value;
      if (cat) out[t] = cat;
    }
  }
  return out;
}

async function searchVideos(query, limit = 12) {
  try {
    const d = await getJson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&list=search&srnamespace=6&srlimit=${limit}&srsearch=${encodeURIComponent(`filetype:video ${query}`)}`);
    return (d.query?.search ?? []).map((x) => x.title.replace(/^File:/, '')).filter((f) => /\.(webm|ogv)$/i.test(f));
  } catch (e) {
    console.log('  búsqueda fallida', query, e.message);
    return [];
  }
}

/** Descripción, fecha y categorías de cada vídeo: lo que hace falta para decidir si trata del tema. */
async function videoDetails(files) {
  const out = {};
  for (const batch of chunk(files, 25)) {
    const d = await getJson(
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata&iiextmetadatalanguage=en` +
        `&iiextmetadatafilter=ImageDescription|DateTimeOriginal|Categories&titles=${encodeURIComponent(batch.map((f) => `File:${f}`).join('|'))}`,
    );
    for (const p of Object.values(d.query?.pages ?? {})) {
      const md = p.imageinfo?.[0]?.extmetadata ?? {};
      out[p.title.replace(/^File:/, '')] = {
        desc: stripTags(md.ImageDescription?.value).slice(0, 300),
        date: stripTags(md.DateTimeOriginal?.value).slice(0, 30),
        cats: (md.Categories?.value ?? '').split('|').filter((c) => !/CC-|license|Media|Files|PD|Pages|Uploaded|YouTube|Videos by/i.test(c)).slice(0, 8),
      };
    }
  }
  return out;
}

/** Noticiarios y películas de dominio público de Internet Archive cuyo título lleva el nombre exacto del tema. */
async function archiveByTitle(titles, era) {
  if ((era?.[1] ?? 0) < 1895) return [];
  const out = [];
  for (const t of titles.slice(0, 6)) {
    const found = await archiveItems({ era: { year: era }, scenes: [{ title: { en: t } }] });
    const name = norm(t);
    out.push(...found.filter((x) => norm(x.caption?.en ?? '').includes(name)));
  }
  return out;
}

async function fetchVideos() {
  const only = process.argv[3];
  mkdirSync(join(DIR, 'video'), { recursive: true });
  const stopAt = Date.now() + Number(process.env.MEDIA_MAX_SECONDS ?? 1500) * 1000;
  for (const id of ids('')) {
    if (id === 'curriculum' || (only && id !== only)) continue;
    const path = join(DIR, 'video', `${id}.json`);
    // v: 2 = buscado con este método (los archivos sin esa marca son del buscador antiguo).
    if (!only && existsSync(path) && readJson(path).v === 2) continue;
    const rawPath = join(DIR, 'raw', `${id}.json`);
    if (!existsSync(rawPath)) continue;
    if (Date.now() > stopAt) { writeFileSync(MORE, 'more\n'); console.log('Tiempo agotado: el resto en la siguiente ejecución.'); break; }
    const lesson = readJson(join(DIR, `${id}.json`));
    const old = existsSync(path) ? readJson(path).items ?? [] : [];
    try {
      const titles = [...new Set(Object.values(readJson(rawPath).articles).filter((a) => a.lang === 'en').map((a) => a.title))].slice(0, 25);
      const cats = titles.length ? await commonsCategories(titles) : {};
      const via = new Map(); // archivo → tema por el que se encontró
      for (const t of titles) {
        const name = t.replace(/\s*\(.*\)$/, '');
        const hits = [...(cats[t] ? await searchVideos(`deepcat:"${cats[t]}"`) : []), ...(await searchVideos(`intitle:"${name}"`, 6))];
        for (const f of hits) if (!via.has(f) && !JUNK_VIDEO.test(f) && !ADULT.test(f)) via.set(f, t);
      }
      // Reparto justo entre temas (el primero no se lleva todos los huecos): como mucho 5 por tema y 20 por clase.
      const per = {};
      const files = [...via.keys()].filter((f) => (per[via.get(f)] = (per[via.get(f)] ?? 0) + 1) <= 5).slice(0, 20);
      const det = files.length ? await videoDetails(files) : {};
      const good = files.filter((f) => !ADULT.test(`${det[f]?.desc} ${det[f]?.cats}`));
      const infos = good.length ? await getMediaInfos(good) : {};
      const items = Object.values(infos)
        .filter((x) => x.allowed && x.type === 'video' && x.src && !(x.duration && x.duration < 5))
        .map((x) => ({ ...x, src: x.duration > 90 ? `${x.src}#t=${Math.round(x.duration * 0.1)}` : x.src, ...det[x.file], caption: {}, via: via.get(x.file), source: 'commons' }));
      items.push(...(await archiveByTitle(titles.map((t) => t.replace(/\s*\(.*\)$/, '')), lesson.era.year)).map((x) => ({ ...x, via: 'título' })));
      // Lo ya aprobado no se pierde aunque la búsqueda nueva no lo devuelva.
      const approved = VIDEOS_OK()[id] ?? {};
      for (const x of old) if (approved[x.file] && !items.some((y) => y.file === x.file)) items.push(x);
      writeFileSync(path, JSON.stringify({ id, v: 2, fetched: new Date().toISOString(), items }, null, 1));
      console.log(`${id}: ${items.length} candidatos`);
    } catch (e) {
      console.log(`${id}: error, se reintenta en la próxima ejecución (${e.message})`);
    }
  }
}

/**
 * Lista para revisar: escenas de cada clase y sus candidatos (Commons y los de los propios artículos).
 * Sin argumento, solo las clases que aún no están en videos-ok.json; «all» para todas; o un id.
 */
function listVideos() {
  const arg = process.argv[3];
  const ok = VIDEOS_OK();
  const text = (x) => x?.en ?? x?.es ?? '';
  for (const id of ids('')) {
    if (arg && arg !== 'all' ? id !== arg : !arg && ok[id]) continue;
    const pool = new Map();
    for (const sub of ['media', 'video']) {
      const p = join(DIR, sub, `${id}.json`);
      if (existsSync(p)) for (const x of readJson(p).items) if (x.type === 'video' && !ADULT.test(`${x.file} ${x.desc}`)) pool.set(x.file, { ...pool.get(x.file), ...x, caption: pool.get(x.file)?.caption ?? x.caption });
    }
    if (!pool.size) continue;
    const lesson = readJson(join(DIR, `${id}.json`));
    console.log(`\n## ${id} — ${text(lesson.title)} (${lesson.era.year?.join(' a ')})`);
    console.log(lesson.scenes.map((s, i) => `${i + 1} ${text(s.title) || text(s.card)} [${s.year}]`).join(' / '));
    for (const x of pool.values()) {
      const mark = ok[id]?.[x.file] ? ` OK→${ok[id][x.file]}` : '';
      console.log(`- ${x.file}${mark} | ${x.duration ? `${Math.round(x.duration)} s` : ''} | ${x.date ?? x.year ?? ''} | tema: ${x.via ?? x.from ?? ''} | ${(text(x.caption) || x.desc || '').slice(0, 180)} | ${(x.cats ?? []).slice(0, 4).join('; ')}\n    ${x.thumb}`);
    }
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

// ---------- Modo documental: fotos y vídeos extra por escena ----------
const STOP = new Set('sobre entre desde hasta donde cuando porque aunque había fueron eran tenía siglo siglos años their there which about after before during were with from that this these those into than while also first other people world'.split(' '));
const norm = (t) => (t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Palabras con peso: nombres propios (mayúscula) valen 3, el resto 1. */
function sceneWords(s) {
  const w = new Map();
  const txt = [s.title?.es, s.title?.en, s.card?.es, s.card?.en, s.text?.es, s.text?.en].filter(Boolean).join(' ');
  for (const m of txt.matchAll(/[\p{L}]{4,}/gu)) {
    const k = norm(m[0]);
    if (STOP.has(k)) continue;
    const v = /^\p{Lu}/u.test(m[0]) ? 3 : 1;
    w.set(k, Math.max(w.get(k) ?? 0, v));
  }
  return w;
}
function itemWords(it) {
  const txt = [it.caption?.es, it.caption?.en, it.desc, it.file.replace(/\.[a-z0-9]+$/i, '').replace(/[_\-.,()]/g, ' ')].filter(Boolean).join(' ');
  return new Set([...txt.matchAll(/[\p{L}]{4,}/gu)].map((m) => norm(m[0])));
}
/** Pie de foto sin las llamadas a notas ([12], [note 3]) y sin pies larguísimos. */
function cleanCaption(c) {
  const out = {};
  for (const [k, v] of Object.entries(c ?? {})) {
    const t = v.replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
    if (t && t.length <= 160) out[k] = t;
  }
  return Object.keys(out).length ? out : undefined;
}

let okCache;
const VIDEOS_OK = () => (okCache ??= existsSync('data/history/videos-ok.json') ? readJson('data/history/videos-ok.json') : {});

/** Reparte los archivos entre escenas: cada uno va a la escena con la que más palabras comparte (mín. 3 puntos). */
function assignMedia(lesson, media, raw, videos) {
  const per = lesson.scenes.map(() => []);
  // Vídeos: SOLO los de la lista revisada a mano (data/history/videos-ok.json), en la escena que dice la lista.
  // Un vídeo encontrado por el buscador no se publica hasta que alguien comprueba que trata de esa escena.
  const pool = new Map();
  for (const x of [...(videos?.items ?? []), ...(media?.items ?? [])]) {
    // El del artículo trae pie de foto; el del buscador, la descripción. Se queda con lo que haya de cada uno.
    if (x.type === 'video') pool.set(x.file, { ...pool.get(x.file), ...x });
  }
  for (const [file, n] of Object.entries(VIDEOS_OK()[lesson.id] ?? {})) {
    const it = pool.get(file);
    if (it && per[n - 1]) per[n - 1].push({ it, sc: 100 - per[n - 1].length });
    else console.log(`  ! ${lesson.id}: vídeo revisado que no se encuentra: ${file} (escena ${n})`);
  }
  if (!media?.items?.length) return finish(per);
  const own = new Set(lesson.scenes.map((s) => s.photo?.replace(/_/g, ' ')).filter(Boolean));
  const sw = lesson.scenes.map(sceneWords);
  // Una palabra que sale en muchas escenas («Egipto») apenas distingue: su peso se divide entre esas escenas.
  const df = new Map();
  for (const w of sw) for (const k of w.keys()) df.set(k, (df.get(k) ?? 0) + 1);
  for (const it of media.items) {
    if (it.type === 'video' || own.has(it.file)) continue;
    const words = itemWords(it);
    let best = -1, bestScore = 0;
    sw.forEach((w, i) => {
      let sc = 0;
      for (const [k, v] of w) if (words.has(k)) sc += v / df.get(k);
      if (sc > bestScore) { bestScore = sc; best = i; }
    });
    if (best >= 0 && bestScore >= 2.5) per[best].push({ it, sc: bestScore });
  }
  return finish(per);
}
/** Hasta 6 por escena, los que más encajan primero (los vídeos ganan en el empate). */
function finish(per) {
  return per.map((list) =>
    list.sort((a, b) => b.sc - a.sc).slice(0, 6).map(({ it }) => ({
      type: it.type, thumb: it.thumb, src: it.src ?? undefined, author: it.author, license: it.license, pageUrl: it.pageUrl,
      from: it.source === 'nasa' ? 'NASA' : it.source === 'archive' ? 'Internet Archive' : 'Wikimedia Commons',
      caption: cleanCaption(it.caption),
      // Todo vídeo publicado viene de la lista revisada; el reproductor solo muestra los que llevan esta marca.
      ...(it.type === 'video' ? { checked: true } : {}),
    })),
  );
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
    const mediaPath = join(DIR, 'media', `${id}.json`);
    const videoPath = join(DIR, 'video', `${id}.json`);
    const extra = assignMedia(lesson, existsSync(mediaPath) ? readJson(mediaPath) : null, raw, existsSync(videoPath) ? readJson(videoPath) : null);
    const scenes = lesson.scenes.map(({ videoQuery, ...s }, i) => ({
      ...s,
      markers: s.markers?.map((m) => {
        const a = m.place ? raw.articles[m.place] : null;
        if (a) usedSources.set(m.place, a);
        return { at: a?.coord ?? m.at, label: m.label, approx: !a };
      }),
      photo: s.photo ? (({ thumb, author, license, licenseUrl, pageUrl }) => ({ thumb, author, license, licenseUrl, pageUrl }))(raw.photos[s.photo]) : undefined,
      media: extra[i].length ? extra[i] : undefined,
    }));
    for (const k of lesson.sources ?? []) if (raw.articles[k]) usedSources.set(k, raw.articles[k]);
    const sources = [...usedSources.values()].map(({ lang, title, url, rev }) => ({ lang, title, url, rev }));
    writeFileSync(
      join(OUT, `${id}.json`),
      JSON.stringify({
        id,
        title: lesson.title,
        era: lesson.era,
        style: lesson.style,
        scenes,
        sources,
        ...(lesson.books?.length ? { books: lesson.books } : {}),
        summary: lesson.summary,
      }),
    );
    ready.push(id);
    // Portada para el menú: la primera foto de la clase.
    const cover = scenes.find((x) => x.photo)?.photo?.thumb;
    if (cover) covers[id] = cover;
    console.log(`✓ ${id}: ${scenes.length} escenas, ${extra.flat().length} fotos/vídeos extra`);
  }
  writeFileSync(join(OUT, 'index.json'), JSON.stringify({ ready, covers }));
  writeAtlas(ready);
}

// ---------- Curso «Enciclopedia de la historia»: las clases automáticas (scripts/history/auto.mjs) ----------
const fmtY = (y, lang) => (y < 0 ? `${-y} ${lang === 'es' ? 'a. C.' : 'BC'}` : String(y));
const span = ([a, b], lang) => (a === b - 1 || a === b ? fmtY(a, lang) : `${fmtY(a, lang)}–${fmtY(b, lang)}`);
// Las listas de nivel 4 y 5 nombran sus secciones de forma distinta: se unifican y se traducen.
const H2 = {
  Prehistory: ['Prehistoria', 1], Ancient: ['Antigüedad', 2], 'Post-classical': ['Edad Media', 3], 'Early modern': ['Edad Moderna', 4],
  Modern: ['Mundo moderno', 5], Contemporary: ['Mundo actual', 6], 'History by continent and region': ['Historia por continentes', 7],
  'History by country': ['Historia por países', 8], 'Historical cities': ['Ciudades históricas', 9], 'History by topic': ['Historia por temas', 10],
  'History by ethnicity': ['Historia por pueblos', 11], Basics: ['Fundamentos', 12], 'Auxiliary historical sciences': ['Ciencias auxiliares de la historia', 13],
};
const H2_ALIAS = {
  'History by country, small region and city': 'History by country', 'Historical cities, towns and archaeological sites': 'Historical cities',
  'History by subject matter': 'History by topic', 'History by continent and large region': 'History by continent and region', History: 'Basics',
};
const H3 = {
  General: 'General', Africa: 'África', Americas: 'América', Asia: 'Asia', Europe: 'Europa', Oceania: 'Oceanía', 'Colonial empires': 'Imperios coloniales',
  'World War I': 'Primera Guerra Mundial', 'World War II': 'Segunda Guerra Mundial', 'History of art': 'Arte', 'History of philosophy and religion': 'Filosofía y religión',
  'History of science and technology': 'Ciencia y tecnología', 'History of society': 'Sociedad', 'History of games and sport': 'Juegos y deporte',
  'History of everyday life': 'Vida cotidiana', 'History of Eurasia': 'Eurasia', 'History of other continents': 'Otros continentes', 'North America': 'Norteamérica',
  'South America': 'Sudamérica', 'Paleolithic and Mesolithic': 'Paleolítico y Mesolítico', Neolithic: 'Neolítico', Archaeology: 'Arqueología',
  'Auxiliary sciences of history': 'Ciencias auxiliares',
};
export function unitOf(raw) {
  let [h2, h3] = raw.replace(/\s+:\s*/g, ': ').split(' · ');
  h2 = H2_ALIAS[h2] ?? h2;
  if (h3) {
    h3 = h3.replace(/^(Ancient|Medieval|Post-classical|Early modern|Modern)\s+(?!:)/, '').replace(/^.*:\s*General$/, 'General');
    if (h3 === 'History of society and the social sciences') h3 = 'History of society';
  }
  if (h2 === 'Basics' && h3 === 'General') h3 = undefined;
  const key = [h2, h3].filter(Boolean).join(' · ');
  const es = [H2[h2]?.[0] ?? h2, h3 ? H3[h3] ?? h3 : null].filter(Boolean).join(' · ');
  return { key, es, rank: H2[h2]?.[1] ?? 20 };
}
/** Temario del curso, por unidades (las secciones de la lista de Wikipedia), en src para que entre en la app. */
function writeAtlas(ready) {
  const topicsPath = 'data/history/auto/topics.json';
  const topics = existsSync(topicsPath) ? readJson(topicsPath) : [];
  const units = new Map();
  for (const t of topics) {
    if (!ready.includes(t.id)) continue;
    const L = readJson(join(DIR, `${t.id}.json`));
    const u = unitOf(t.unit);
    if (!units.has(u.key)) units.set(u.key, Object.assign([], { meta: u }));
    units.get(u.key).push({ id: t.id, title: L.title, region: { es: span(L.era.year, 'es'), en: span(L.era.year, 'en') }, y: L.era.year[0], y1: L.era.year[1] });
  }
  const out = [...units.entries()].sort((a, b) => a[1].meta.rank - b[1].meta.rank).map(([name, list], i) => {
    list.sort((a, b) => a.y - b.y);
    const y0 = Math.min(...list.map((l) => l.y));
    const y1 = Math.max(...list.map((l) => l.y1));
    return {
      id: `at${i + 1}`,
      title: { es: list.meta.es, en: name },
      period: { es: span([y0, y1], 'es'), en: span([y0, y1], 'en') },
      lessons: list.map(({ y, y1: _y1, ...l }) => l),
    };
  });
  writeFileSync('src/components/history/lessons/atlas.json', JSON.stringify(out));
  console.log(`Enciclopedia: ${out.reduce((n, u) => n + u.lessons.length, 0)} clases en ${out.length} unidades`);
}

// Solo como programa (al importarlo desde otro script no hace nada).
const cmd = import.meta.url === pathToFileURL(process.argv[1] ?? '').href ? process.argv[2] : null;
if (cmd === 'fetch') await fetchAll();
else if (cmd === 'media') await fetchMedia();
else if (cmd === 'media-extra') await fetchMediaExtra();
else if (cmd === 'video') await fetchVideos();
else if (cmd === 'video-list') listVideos();
else if (cmd === 'validate') validateAll();
else if (cmd === 'build') buildAll();
else if (cmd) { console.error('Uso: lessons.mjs fetch|media|video|video-list|validate|build'); process.exit(1); }
