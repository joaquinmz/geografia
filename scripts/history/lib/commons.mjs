import { getJson } from './http.mjs';

// Solo licencias libres que permiten mostrar la foto con atribución (CC0, dominio público, CC BY/BY-SA, Arte Libre, GFDL).
const ALLOWED = /^(CC0|Public domain|PD[ -]\S+|CC BY(-SA)?( [1-4]\.0)?|FAL|GFDL( [\d.]+)?|Attribution)( .*)?$/i;
export const isAllowedLicense = (short) => ALLOWED.test((short ?? '').trim());

const stripHtml = (s) => (s ?? '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

export async function getPhotoInfo(fileName) {
  const title = `File:${fileName}`;
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata` +
    `&iiurlwidth=640&titles=${encodeURIComponent(title)}`;
  const data = await getJson(url);
  const info = Object.values(data.query?.pages ?? {})[0]?.imageinfo?.[0];
  if (!info) return null;
  const md = info.extmetadata ?? {};
  const license = stripHtml(md.LicenseShortName?.value);
  return {
    file: fileName,
    author: stripHtml(md.Artist?.value) || 'Autor desconocido',
    license,
    licenseUrl: md.LicenseUrl?.value ?? null,
    pageUrl: info.descriptionurl,
    thumb: info.thumburl?.split('?')[0],
    allowed: isAllowedLicense(license),
  };
}

/** Igual que getPhotoInfo pero de 50 en 50. Devuelve un mapa nombre de archivo → info. */
export async function getPhotoInfos(fileNames) {
  const out = {};
  for (let i = 0; i < fileNames.length; i += 50) {
    const batch = fileNames.slice(i, i + 50);
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata` +
      // Solo los campos que usamos: pedir todos los metadatos hace la consulta muy lenta.
      `&iiextmetadatafilter=LicenseShortName|LicenseUrl|Artist&iiextmetadatalanguage=en` +
      `&iiurlwidth=640&titles=${encodeURIComponent(batch.map((f) => `File:${f}`).join('|'))}`;
    const data = await getJson(url);
    const final = Object.fromEntries(batch.map((f) => [f, `File:${f}`]));
    for (const n of data.query?.normalized ?? []) for (const k in final) if (final[k] === n.from) final[k] = n.to;
    const byTitle = Object.fromEntries(Object.values(data.query?.pages ?? {}).map((p) => [p.title, p]));
    for (const f of batch) {
      const page = byTitle[final[f]];
      const info = page?.imageinfo?.[0];
      if (!info) continue;
      const md = info.extmetadata ?? {};
      const license = stripHtml(md.LicenseShortName?.value);
      out[f] = {
        file: f,
        author: stripHtml(md.Artist?.value) || 'Autor desconocido',
        license,
        licenseUrl: md.LicenseUrl?.value ?? null,
        pageUrl: info.descriptionurl,
        thumb: info.thumburl?.split('?')[0],
        allowed: isAllowedLicense(license),
      };
    }
  }
  return out;
}

/**
 * Fotos y vídeos de Commons para el modo documental: imagen a 1280 px y, en los vídeos, la versión
 * WebM de 480p (o la más cercana) con su fotograma de portada. Devuelve nombre de archivo → info.
 */
export async function getMediaInfos(fileNames) {
  const out = {};
  for (let i = 0; i < fileNames.length; i += 40) {
    const batch = fileNames.slice(i, i + 40);
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo|videoinfo` +
      `&iiprop=url|mime|size|extmetadata&iiextmetadatafilter=LicenseShortName|LicenseUrl|Artist|ImageDescription&iiextmetadatalanguage=en` +
      `&iiurlwidth=1280&viprop=derivatives&titles=${encodeURIComponent(batch.map((f) => `File:${f}`).join('|'))}`;
    let data;
    try {
      data = await getJson(url);
    } catch (e) {
      console.log('  media: lote fallido', e.message);
      continue;
    }
    const final = Object.fromEntries(batch.map((f) => [f, `File:${f}`]));
    for (const n of data.query?.normalized ?? []) for (const k in final) if (final[k] === n.from) final[k] = n.to;
    const byTitle = Object.fromEntries(Object.values(data.query?.pages ?? {}).map((p) => [p.title, p]));
    for (const f of batch) {
      const page = byTitle[final[f]];
      const info = page?.imageinfo?.[0];
      if (!info) continue;
      const md = info.extmetadata ?? {};
      const license = stripHtml(md.LicenseShortName?.value);
      const video = /^video\//.test(info.mime ?? '') || /\.(webm|ogv)$/i.test(f);
      let src = null;
      if (video) {
        const ders = (page.videoinfo?.[0]?.derivatives ?? []).filter((d) => /webm/.test(d.type ?? ''));
        const best = ders.sort((a, b) => Math.abs((a.height ?? 0) - 480) - Math.abs((b.height ?? 0) - 480))[0];
        src = best?.src ?? (/\.webm$/i.test(f) ? info.url : null);
        if (!src) continue;
      }
      out[f] = {
        file: f,
        type: video ? 'video' : 'image',
        w: info.width ?? null,
        h: info.height ?? null,
        author: stripHtml(md.Artist?.value) || 'Autor desconocido',
        license,
        licenseUrl: md.LicenseUrl?.value ?? null,
        pageUrl: info.descriptionurl,
        thumb: info.thumburl?.split('?')[0] ?? null,
        src,
        desc: stripHtml(md.ImageDescription?.value).slice(0, 300),
        allowed: isAllowedLicense(license),
      };
    }
  }
  return out;
}
