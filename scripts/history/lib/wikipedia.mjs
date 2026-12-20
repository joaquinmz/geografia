import { getJson } from './http.mjs';

/** Introducción en texto plano + número de revisión, para citar la versión exacta. */
export async function getExtract(lang, title) {
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=extracts|revisions|info` +
    `&exintro=1&explaintext=1&rvprop=ids&inprop=url&titles=${encodeURIComponent(title)}`;
  const data = await getJson(url);
  const page = Object.values(data.query?.pages ?? {})[0];
  if (!page || page.missing !== undefined || !page.extract) return null;
  return {
    lang,
    title: page.title,
    url: page.fullurl,
    rev: page.revisions?.[0]?.revid ?? null,
    extract: page.extract.trim(),
  };
}

/** ¿Existe el artículo? Sirve para verificar libros y documentales sugeridos. */
export async function articleExists(lang, title) {
  return (await getExtract(lang, title)) !== null;
}

/**
 * Introducciones de varios artículos a la vez (la API admite hasta 20 por petición con exintro).
 * Devuelve un mapa título pedido → { lang, title, url, rev, extract }.
 */
export async function getExtracts(lang, titles) {
  const out = {};
  for (let i = 0; i < titles.length; i += 20) {
    const batch = titles.slice(i, i + 20);
    const url =
      `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=extracts|revisions|info` +
      `&exintro=1&explaintext=1&exlimit=20&rvprop=ids&inprop=url&titles=${encodeURIComponent(batch.join('|'))}`;
    const data = await getJson(url);
    // Título pedido → título final (normalización y redirecciones).
    const final = Object.fromEntries(batch.map((t) => [t, t]));
    for (const n of data.query?.normalized ?? []) for (const k in final) if (final[k] === n.from) final[k] = n.to;
    for (const r of data.query?.redirects ?? []) for (const k in final) if (final[k] === r.from) final[k] = r.to;
    const byTitle = Object.fromEntries(Object.values(data.query?.pages ?? {}).map((p) => [p.title, p]));
    for (const t of batch) {
      const p = byTitle[final[t]];
      if (!p || p.missing !== undefined || !p.extract) continue;
      out[t] = { lang, title: p.title, url: p.fullurl, rev: p.revisions?.[0]?.revid ?? null, extract: p.extract.trim() };
    }
  }
  return out;
}
