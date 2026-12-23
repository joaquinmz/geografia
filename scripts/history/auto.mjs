// Clases automáticas: la «Enciclopedia de la historia».
// Monta una clase por cada artículo de historia de la lista de artículos esenciales de Wikipedia
// (Vital articles, niveles 4 y 5), sin texto inventado: cada frase que se lee está copiada tal cual
// del artículo en español o en inglés, las fechas y coordenadas salen de Wikipedia o Wikidata y las
// fotos y vídeos de Commons, NASA o Internet Archive (los pone después lessons media/video).
//
//   node scripts/history/auto.mjs topics   → data/history/auto/topics.json (lista de temas; red)
//   node scripts/history/auto.mjs fetch    → data/history/lessons/a-*.json + raw/a-*.json (red; se para a los AUTO_MAX_SECONDS)
//   node scripts/history/auto.mjs rebuild  → vuelve a montar las clases desde raw (sin red)
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { getJson } from './lib/http.mjs';
import { getPhotoInfos } from './lib/commons.mjs';
import { getEntities, parseTime } from './lib/wikidata.mjs';
import { validateLesson } from './lessons.mjs';

const DIR = 'data/history/lessons';
const AUTO = 'data/history/auto';
const TOPICS = join(AUTO, 'topics.json');
// Listas de artículos esenciales de historia (espacio de nombres Wikipedia:, n.º 4). Los nombres de estas
// páginas cambian con los años, así que se buscan entre todas las «Vital articles…».
const LISTS = [
  { re: /^Wikipedia:Vital articles\/(Level\/?\s?4|Expanded)\/History/i, level: 4 },
  { re: /^Wikipedia:Vital articles\/Level\/?\s?5\/History/i, level: 5 },
];
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
// Si un paso se para por tiempo, deja esta marca y la Action se vuelve a lanzar sola para seguir.
const MORE = process.env.MORE_FILE ?? '/tmp/history-more';

// ---------------------------------------------------------------- texto
const SKIP_SECTION = /^(see also|references|notes|footnotes|citations|sources|bibliography|further reading|external links|gallery|works cited|explanatory notes|véase también|referencias|notas|bibliografía|enlaces externos|fuentes|galería|obras citadas|lecturas adicionales|enlaces|notes and references)$/i;
const ABBR = /(?:\b(?:[A-Za-zÁÉÍÓÚáéíóú]{1,2}|St|Sta|Sto|Mr|Mrs|Dr|Jr|Sr|vs|ca|approx|etc|Gen|Col|Lt|Capt|Gov|Rev|Sgt|No|núm|aprox|siglo|pp|cf|ed|vol|art)\.)$/;

/** Limpia restos del texto plano de Wikipedia: paréntesis vacíos de la pronunciación, espacios dobles… */
export function clean(t) {
  return t
    .replace(/[\u200b\u200e\u200f]/g, '')
    .replace(/(\p{Ll})\.(\p{Lu})/gu, '$1. $2')
    // Raya pegada a una palabra («Heraclio—del»): con espacios, para que cada nombre se lea solo.
    .replace(/\s*—\s*/g, ' — ')
    .replace(/\(\s*[;,:]?\s*\)/g, '')
    .replace(/\(\s*[;,]\s*/g, '(')
    .replace(/\s+([,.;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** Parte un párrafo en frases sin cortar en abreviaturas («a. C.», «St.», «U.S.»). */
export function sentences(par) {
  const out = [];
  let cur = '';
  for (const piece of par.split(/(?<=[.!?])\s+/)) {
    cur = cur ? `${cur} ${piece}` : piece;
    const next = /^\S/.test(piece);
    if (next && !ABBR.test(cur)) { out.push(cur); cur = ''; }
  }
  if (cur) out.push(cur);
  // Una «frase» que empieza en minúscula es la continuación de una abreviatura.
  return out.reduce((acc, s) => {
    if (acc.length && /^[a-zà-ÿ(]/.test(s)) acc[acc.length - 1] += ` ${s}`;
    else acc.push(s);
    return acc;
  }, []).map(clean).filter((s) => s.split(' ').length >= 4);
}

/** Entrada, secciones principales (las subsecciones se juntan con su sección). */
/** Quita los paréntesis (pronunciaciones, traducciones, fechas de nacimiento…): los subtítulos quedan limpios. */
export function dropParens(t) {
  let prev;
  do { prev = t; t = t.replace(/(^|\s)\([^()]*\)/g, '$1'); } while (t !== prev);
  // Solo los paréntesis sueltos: «Wend(e)las» se queda como está.
  return t.replace(/\s?\[[^\[\]]*\]/g, '');
}

export function segments(text) {
  const segs = [{ h: null, pars: [] }];
  for (const line of text.split('\n')) {
    const m = /^(=+)\s*(.+?)\s*=+$/.exec(line.trim());
    if (m) {
      if (m[1].length === 2) segs.push({ h: m[2], pars: [] });
      continue;
    }
    if (line.trim()) segs[segs.length - 1].pars.push(line.trim());
  }
  return segs.filter((s) => s.pars.length && !(s.h && SKIP_SECTION.test(s.h)));
}

const words = (t) => t.split(/\s+/).length;
/** Texto de una escena: frases seguidas hasta unas 30-60 palabras (nunca más de 64). */
function chunkOf(sents) {
  let txt = '';
  let used = 0;
  for (const s of sents) {
    const cand = txt ? `${txt} ${s}` : s;
    if (words(cand) > 62) break;
    txt = cand;
    used++;
    if (words(txt) >= 30) break;
  }
  if (!txt && sents.length) {
    txt = sents[0].split(/\s+/).slice(0, 55).join(' ').replace(/[,;:]$/, '') + '…';
    used = 1;
  }
  return { txt, used };
}

/** Trozos narrables de un artículo: el primero de cada sección y, si hacen falta, más de las largas. */
export function chunks(text, max = 9) {
  const segs = segments(text);
  const out = [];
  segs.forEach((s, si) => {
    let sents = s.pars.map(dropParens).flatMap(sentences);
    for (let k = 0; k < 2 && sents.length; k++) {
      const { txt, used } = chunkOf(sents);
      if (!txt) break;
      out.push({ seg: si, k, h: s.h, txt });
      sents = sents.slice(used);
    }
  });
  const primary = out.filter((c) => c.k === 0).slice(0, max);
  const extra = out.filter((c) => c.k > 0);
  while (primary.length < max && extra.length) primary.push(extra.shift());
  return primary.sort((a, b) => a.seg - b.seg || a.k - b.k);
}

// ---------------------------------------------------------------- fechas
const YEAR_RE = /\b(\d{1,4})(?:\s?(BC|BCE|a\.\s?C\.|a\.\s?n\.\s?e\.))?(?![\d.,]?\d)(?![\p{L}\d])/gu;
// Palabra que puede seguir a un año («en 1492 Colón», «1492, cuando…»); si sigue otra («700 barcos») es una cantidad.
const AFTER_YEAR = new Set('and to until when after before the y a hasta cuando en el la los las de del que with by in on at as under through onward onwards or o e he she it they its his her their se su sus fue was were is al por con tras durante para sin entre contra bajo desde since during for from'.split(' '));
/** Años que salen en un texto (con a. C. en negativo). Solo los que parecen años, no cantidades. */
export function yearsIn(t) {
  const out = [];
  for (const m of t.matchAll(YEAR_RE)) {
    const n = Number(m[1]);
    if (m[2]) { if (n > 0 && n <= 9000) out.push(-n); continue; }
    if (n < 500 || n > 2030) continue;
    const before = t.slice(Math.max(0, m.index - 3), m.index);
    if (/[$€£]\s?$/.test(before)) continue;
    const next = t.slice(m.index + m[0].length).match(/^\s*([^\s]*)/)[1];
    const w = next.replace(/[^\p{L}]/gu, '');
    const ok = !next || /^[,.;:)\]–—-]/.test(next) || /^\p{Lu}/u.test(next) || AFTER_YEAR.has(w.toLowerCase());
    if (ok) out.push(n);
  }
  return out;
}
const fmtYear = (y, lang) => (y < 0 ? `${-y} ${lang === 'es' ? 'a. C.' : 'BC'}` : String(y));

// ---------------------------------------------------------------- la clase
const fold = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
export const autoId = (en) => `a-${slug(en)}`;

/** Monta la clase a partir de los dos artículos y los datos de Wikidata. Devuelve null si no da para una clase. */
export function buildLesson(topic, raw) {
  const en = raw.articles[`en:${topic.en}`];
  const es = raw.articles[`es:${topic.es}`];
  if (!en || !es) return null;
  // El español manda (es el idioma de Joaquín): sus trozos marcan las escenas, y a cada uno se le busca
  // el trozo inglés que más años y nombres comparte con él, para que los dos idiomas cuenten lo mismo.
  const cs = chunks(es.text, 8);
  const ce = chunks(en.text, 18);
  const n = cs.length;
  if (n < 3 || ce.length < 3) return null;
  const S = cs;
  const feats = (t) => new Set([...yearsIn(t).map(String), ...[...t.matchAll(/(?<=\s)\p{Lu}[\p{L}]{3,}/gu)].map((m) => fold(m[0]))]);
  const fe = ce.map((c) => feats(c.txt));
  const used = new Set();
  const E = S.map((c, i) => {
    const f = feats(c.txt);
    let best = -1, bestSc = -Infinity;
    ce.forEach((x, j) => {
      if (used.has(j)) return;
      let sc = 0;
      for (const k of f) if (fe[j].has(k)) sc += /^\d+$/.test(k) ? 3 : 1;
      sc -= Math.abs(j / ce.length - i / n) * 2; // a igualdad, el del mismo punto del artículo
      if (i === 0 && j === 0) sc += 5; // las dos entradas van juntas
      if (sc > bestSc) { bestSc = sc; best = j; }
    });
    // Si ya se usaron todos los trozos ingleses, se repite el más parecido.
    if (best < 0) best = Math.min(i, ce.length - 1);
    used.add(best);
    return ce[best];
  });

  const wd = topic.wd ?? {};
  const wdYears = [wd.start, wd.end, wd.point].filter((x) => typeof x === 'number');
  const sceneYears = S.map((c, i) => yearsIn(c.txt)[0] ?? yearsIn(E[i].txt)[0] ?? null);
  const all = [...wdYears, ...sceneYears.filter((y) => y != null)];
  if (!all.length) return null;
  const era = [Math.min(...all), Math.max(...all)];
  if (era[0] === era[1]) era[1] = era[0] + 1;
  // Escenas sin año: el de la anterior (o el principio de la era).
  let lastYear = wd.point ?? wd.start ?? era[0];
  const years = sceneYears.map((y) => (y == null ? lastYear : (lastYear = y)));

  // Lugar: coordenadas del artículo (Wikipedia) o de Wikidata; si no, el país; si no, el mundo.
  const placeKey = en.coord ? `en:${topic.en}` : es.coord ? `es:${topic.es}` : null;
  const coord = (placeKey && raw.articles[placeKey].coord) ?? wd.coord ?? wd.countryCoord ?? null;
  const exact = Boolean(placeKey || wd.coord);
  const baseZoom = exact ? 5.6 : coord ? 4 : 1.6;
  const center = coord ?? [10, 25];
  const highlight = wd.iso?.length ? wd.iso.slice(0, 6) : undefined;
  const title = { es: es.title, en: en.title };

  const photoFile = [en.image, es.image, wd.image].find((f) => f && raw.photos?.[f]?.allowed);
  const scenes = S.map((s, i) => {
    const c = E[i];
    const y = years[i];
    const hasYear = sceneYears[i] != null;
    const zoom = Math.max(1.4, baseZoom + [0, 0.8, -0.4, 1.2, 0.3, -0.6, 0.9, 0][i % 8]);
    return {
      title: i === 0 ? title : { es: s.h ?? es.title, en: c.h ?? en.title },
      year: y,
      ...(hasYear ? { card: { es: fmtYear(y, 'es'), en: fmtYear(y, 'en') } } : {}),
      camera: { center, zoom, bearing: [0, 12, -10, 18, -6, 8, -14, 0][i % 8], pitch: exact ? [35, 45, 25, 50, 30, 40, 20, 35][i % 8] : 0, duration: 5000 },
      ...(i === 0 && highlight ? { highlight } : {}),
      ...(i === 0 && exact ? { markers: [placeKey ? { place: placeKey, label: title, kind: 'star' } : { at: wd.coord, label: title, kind: 'star' }] } : {}),
      text: { es: s.txt, en: c.txt },
      ...(i === 0 && photoFile ? { photo: photoFile } : {}),
      videoQuery: i === 0 ? [en.title] : [`${en.title} ${c.h ?? ''}`.trim(), en.title],
    };
  });

  // Preguntas: «¿qué año falta?» en escenas donde el mismo año sale en los dos idiomas.
  const pool = [...new Set([...yearsIn(en.text), ...yearsIn(es.text)].filter((y) => y > 0))];
  const asked = [];
  for (const i of [Math.floor(n / 2), n - 1, 1, n - 2]) {
    if (asked.length >= 2 || i < 1 || asked.includes(i)) continue;
    const ys = yearsIn(E[i].txt).filter((y) => y > 0 && yearsIn(S[i].txt).includes(y));
    const y = ys[0];
    if (!y) continue;
    const near = pool.filter((p) => p !== y).sort((a, b) => Math.abs(a - y) - Math.abs(b - y));
    if (near.length < 2) continue;
    const sentEn = sentences(E[i].txt).find((t) => yearsIn(t).includes(y));
    const sentEs = sentences(S[i].txt).find((t) => yearsIn(t).includes(y));
    if (!sentEn || !sentEs) continue;
    const blank = (t) => t.replace(new RegExp(`\\b${y}\\b`), '____');
    const opts = [y, near[0], near[1]];
    const rot = y % 3;
    const options = [...opts.slice(rot), ...opts.slice(0, rot)];
    scenes[i].ask = {
      q: { es: `¿Qué año falta? «${blank(sentEs)}»`, en: `Which year is missing? “${blank(sentEn)}”` },
      options: options.map((o) => ({ es: String(o), en: String(o) })),
      answer: options.indexOf(y),
      reveal: { es: sentEs, en: sentEn },
    };
    asked.push(i);
  }

  const first = (t) => sentences(t)[0] ?? t;
  const sumIdx = [0, Math.floor(n / 3), Math.floor((2 * n) / 3), n - 1].filter((v, k, a) => a.indexOf(v) === k);
  return {
    id: topic.id,
    title,
    era: { year: era },
    style: era[1] < 500 ? 'parchment' : era[0] >= 1900 ? 'night' : 'slate',
    auto: true,
    sources: [`en:${topic.en}`, `es:${topic.es}`],
    scenes,
    summary: { es: sumIdx.map((i) => first(S[i].txt)), en: sumIdx.map((i) => first(E[i].txt)) },
  };
}

/** Monta la clase y quita las escenas que no pasen el validador (texto roto en la fuente, escrituras antiguas…). */
export function buildValidLesson(topic, raw) {
  const lesson = buildLesson(topic, raw);
  if (!lesson) return null;
  const bad = new Set(validateLesson(lesson, raw).map((p) => Number(/escena (\d+)/.exec(p)?.[1]) - 1).filter((i) => i >= 0));
  if (!bad.size) return validateLesson(lesson, raw).length ? null : lesson;
  lesson.scenes = lesson.scenes.filter((_, i) => !bad.has(i));
  if (lesson.scenes.length < 3) return null;
  return validateLesson(lesson, raw).length ? null : lesson;
}

// ---------------------------------------------------------------- red
async function api(lang, params) {
  const q = new URLSearchParams({ format: 'json', formatversion: '2', ...params });
  return getJson(`https://${lang}.wikipedia.org/w/api.php?${q}`);
}

/** Lista de temas: enlaces de las páginas de artículos esenciales, con su sección como unidad. */
async function fetchTopics() {
  const seen = new Map();
  const allPages = [];
  let cont = {};
  for (let k = 0; k < 20; k++) {
    const d = await api('en', { action: 'query', list: 'allpages', apnamespace: '4', apprefix: 'Vital articles', aplimit: '500', apfilterredir: 'nonredirects', ...cont });
    allPages.push(...(d.query?.allpages ?? []).map((x) => x.title));
    if (!d.continue) break;
    cont = { apcontinue: d.continue.apcontinue };
  }
  console.log(`Páginas «Vital articles»: ${allPages.length}; de historia: ${allPages.filter((t) => /History/i.test(t)).slice(0, 40).join(' | ')}`);
  for (const { re, level } of LISTS) {
    const found = allPages.filter((t) => re.test(t) && !/talk|archive|\/(Nominations|Removed)/i.test(t));
    console.log(`Nivel ${level}: ${found.length} páginas`);
    const queue = found;
    const done = new Set();
    while (queue.length) {
      const p = queue.shift();
      if (done.has(p)) continue;
      done.add(p);
      let d;
      try { d = await api('en', { action: 'parse', page: p, prop: 'wikitext', redirects: '1' }); } catch (e) { console.log(`No se pudo leer ${p}: ${e.message}`); continue; }
      if (d.error) { console.log(`${p}: ${d.error.info}`); continue; }
      const wt = d.parse?.wikitext ?? '';
      let h2 = null, h3 = null;
      for (const line of wt.split('\n')) {
        const h = /^(={2,4})\s*(.+?)\s*\1\s*$/.exec(line);
        if (h) {
          const name = h[2].replace(/\(.*?\)/g, '').replace(/\[\[|\]\]|'''?/g, '').replace(/\s+/g, ' ').trim();
          if (h[1].length === 2) { h2 = name; h3 = null; } else if (h[1].length === 3) h3 = name;
          continue;
        }
        if (!/^[#*]/.test(line)) continue;
        if (seen.size < 3) console.log('  ejemplo:', line.slice(0, 120));
        // Enlaces normales y plantillas de enlace ({{VA link|…}}, {{va|…}}).
        for (const m of line.matchAll(/\{\{\s*(?:va link|va|vital article link)\s*\|\s*([^}|]+)/gi)) {
          const t = m[1].trim();
          if (!seen.has(t)) seen.set(t, { en: t, level, unit: [h2, h3].filter(Boolean).join(' · ') || 'History', order: seen.size });
        }
        for (const m of line.matchAll(/\[\[([^\]|#:]+)(?:\|[^\]]*)?\]\]/g)) {
          const t = m[1].trim();
          if (!seen.has(t)) seen.set(t, { en: t, level, unit: [h2, h3].filter(Boolean).join(' · ') || 'History', order: seen.size });
        }
      }
      console.log(`${p}: ${seen.size} temas`);
    }
  }
  // Título real, título en español y elemento de Wikidata (de 50 en 50).
  const list = [...seen.values()];
  for (let i = 0; i < list.length; i += 50) {
    const part = list.slice(i, i + 50);
    const d = await api('en', { action: 'query', redirects: '1', prop: 'pageprops|langlinks', ppprop: 'wikibase_item', lllang: 'es', lllimit: 'max', titles: part.map((x) => x.en).join('|') });
    const redir = Object.fromEntries([...(d.query?.normalized ?? []), ...(d.query?.redirects ?? [])].map((r) => [r.from, r.to]));
    const pages = Object.fromEntries((d.query?.pages ?? []).map((p) => [p.title, p]));
    for (const x of part) {
      let t = x.en;
      for (let k = 0; k < 3 && redir[t]; k++) t = redir[t];
      const p = pages[t];
      if (!p || p.missing) continue;
      x.en = p.title;
      x.qid = p.pageprops?.wikibase_item ?? null;
      x.es = p.langlinks?.[0]?.title ?? null;
    }
  }
  const ok = list.filter((x) => x.es && x.qid);
  // Fechas, coordenadas y países de Wikidata.
  const ents = await getEntities([...new Set(ok.map((x) => x.qid))]);
  const val = (e, p) => (e?.claims?.[p] ?? []).find((c) => c.rank !== 'deprecated')?.mainsnak?.datavalue?.value;
  const year = (e, ...ps) => { for (const p of ps) { const t = parseTime(val(e, p)); if (t) return t.y; } return null; };
  const countryIds = new Set();
  for (const x of ok) {
    const e = ents[x.qid];
    const c = val(e, 'P625');
    const countries = (e?.claims?.P17 ?? []).map((cl) => cl.mainsnak?.datavalue?.value?.id).filter(Boolean);
    countries.forEach((q) => countryIds.add(q));
    x.wd = {
      start: year(e, 'P580', 'P571', 'P569'),
      end: year(e, 'P582', 'P576', 'P570'),
      point: year(e, 'P585'),
      coord: c?.latitude != null ? [Math.round(c.longitude * 1e4) / 1e4, Math.round(c.latitude * 1e4) / 1e4] : null,
      image: val(e, 'P18') ?? null,
      countries,
    };
  }
  const cents = await getEntities([...countryIds]);
  for (const x of ok) {
    const cs = x.wd.countries.map((q) => cents[q]).filter(Boolean);
    x.wd.iso = cs.map((e) => val(e, 'P299')).filter(Boolean).map((v) => String(v).padStart(3, '0'));
    const cc = cs.map((e) => val(e, 'P625')).find((v) => v?.latitude != null);
    x.wd.countryCoord = cc ? [Math.round(cc.longitude * 100) / 100, Math.round(cc.latitude * 100) / 100] : null;
    delete x.wd.countries;
    x.id = autoId(x.en);
  }
  // Primero el nivel 4 (los más importantes), luego el 5, en el orden de las páginas.
  ok.sort((a, b) => a.level - b.level || a.order - b.order);
  mkdirSync(AUTO, { recursive: true });
  writeFileSync(TOPICS, JSON.stringify(ok.map(({ order, ...x }) => x), null, 0).replace(/\},\{/g, '},\n{'));
  console.log(`Temas: ${ok.length} con artículo en español (de ${list.length})`);
}

/** Artículo completo en texto plano (recortado a lo que se puede usar), con imagen y coordenadas. */
async function getArticle(lang, title) {
  const d = await api(lang, { action: 'query', redirects: '1', prop: 'extracts|revisions|info|pageimages|coordinates', explaintext: '1', rvprop: 'ids', inprop: 'url', piprop: 'name', titles: title });
  const p = d.query?.pages?.[0];
  if (!p || p.missing || !p.extract) return null;
  const c = p.coordinates?.[0];
  // Se guarda la entrada y los dos primeros párrafos de cada sección: es lo único que puede salir en la clase.
  const text = segments(p.extract).map((s) => (s.h ? `== ${s.h} ==\n` : '') + s.pars.slice(0, 3).join('\n')).join('\n').slice(0, 14000);
  return {
    lang, title: p.title, url: p.fullurl, rev: p.revisions?.[0]?.revid ?? null, image: p.pageimage ?? null,
    coord: c ? [Math.round(c.lon * 1e4) / 1e4, Math.round(c.lat * 1e4) / 1e4] : null,
    text,
  };
}

async function fetchLessons() {
  const topics = readJson(TOPICS);
  const max = Number(process.argv[3] ?? 0) || Infinity;
  const stopAt = Date.now() + Number(process.env.AUTO_MAX_SECONDS ?? 1500) * 1000;
  const skipped = existsSync(join(AUTO, 'skipped.json')) ? readJson(join(AUTO, 'skipped.json')) : {};
  mkdirSync(join(DIR, 'raw'), { recursive: true });
  let made = 0;
  // Tope total de clases automáticas (para no gastar de golpe los minutos gratis de GitHub Actions).
  const limit = Number(process.env.AUTO_LIMIT ?? 1000);
  let have = readdirSync(DIR).filter((f) => f.startsWith('a-') && f.endsWith('.json')).length;
  for (const t of topics) {
    if (made >= max || have >= limit) break;
    if (existsSync(join(DIR, `${t.id}.json`)) || skipped[t.id]) continue;
    if (Date.now() > stopAt) { writeFileSync(MORE, 'auto-fetch\n'); console.log('Tiempo agotado: el resto en la siguiente ejecución.'); break; }
    let en, es;
    try { [en, es] = [await getArticle('en', t.en), await getArticle('es', t.es)]; } catch (e) { console.log(`${t.id}: ${e.message}`); continue; }
    const articles = {};
    if (en) articles[`en:${t.en}`] = en;
    if (es) articles[`es:${t.es}`] = es;
    const files = [...new Set([en?.image, es?.image, t.wd?.image].filter(Boolean))];
    const raw = { id: t.id, fetched: new Date().toISOString(), missing: [], articles, photos: files.length ? await getPhotoInfos(files) : {} };
    let lesson = null;
    try { lesson = buildValidLesson(t, raw); } catch (e) { console.log(`${t.id}: ${e.message}`); }
    if (!lesson) { skipped[t.id] = 'poco texto o sin fechas'; console.log(`· ${t.id}: no da para una clase`); continue; }
    writeFileSync(join(DIR, 'raw', `${t.id}.json`), JSON.stringify(raw));
    writeFileSync(join(DIR, `${t.id}.json`), JSON.stringify(lesson, null, 1));
    made++;
    have++;
    console.log(`✓ ${t.id}: ${lesson.scenes.length} escenas, ${lesson.scenes.filter((s) => s.ask).length} preguntas`);
  }
  writeFileSync(join(AUTO, 'skipped.json'), JSON.stringify(skipped, null, 1));
  if (Date.now() <= stopAt) rmSync(MORE, { force: true });
}

/** Vuelve a montar todas las clases automáticas desde raw (tras mejorar este script). */
function rebuild() {
  const topics = Object.fromEntries(readJson(TOPICS).map((t) => [t.id, t]));
  for (const f of readdirSync(DIR).filter((x) => x.startsWith('a-') && x.endsWith('.json'))) {
    const id = f.slice(0, -5);
    const t = topics[id];
    const rawPath = join(DIR, 'raw', f);
    if (!t || !existsSync(rawPath)) continue;
    const lesson = buildValidLesson(t, readJson(rawPath));
    if (lesson) writeFileSync(join(DIR, f), JSON.stringify(lesson, null, 1));
    else console.log(`✗ ${id}: no pasa el validador`);
  }
}

// Solo como programa (al importarlo desde otro script no hace nada).
const cmd = import.meta.url === pathToFileURL(process.argv[1] ?? '').href ? process.argv[2] : null;
if (cmd === 'topics') await fetchTopics();
else if (cmd === 'fetch') await fetchLessons();
else if (cmd === 'rebuild') rebuild();
else if (cmd) { console.error('Uso: auto.mjs topics|fetch [n]|rebuild'); process.exit(1); }
