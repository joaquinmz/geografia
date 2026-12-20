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
