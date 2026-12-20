import { CATEGORIES } from './config.mjs';
import { checkText } from './text-check.mjs';
import { dateLabel } from './dates.mjs';
import { haversineKm, isOnLand, distanceToLandKm } from './geo.mjs';
import { endYear, startYear } from './dates.mjs';

const norm = (s) => (s ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const words = (s) => (s ?? '').split(/\s+/).filter(Boolean).length;

export function sourcesFor(raw) {
  const w = raw.wikidata ?? {};
  // Las fechas de Wikidata también cuentan como fuente (son las que muestra la ficha).
  const fecha = w.dates ? dateLabel(w.dates) ?? '' : '';
  return [raw.wikipedia?.extract ?? '', raw.wikipedia_en?.extract ?? '', w.labels?.es ?? '', w.labels?.en ?? '', w.descriptions?.es ?? '', w.descriptions?.en ?? '', fecha];
}

/**
 * Valida todo el conjunto. Devuelve errores (bloquean el build) y avisos (revisión humana).
 * Es una función pura para poder probarla con datos de ejemplo.
 */
export function validateAll({ seeds, raws, texts }, { now = new Date(), checkGeo = true } = {}) {
  const errors = [];
  const warnings = [];
  const err = (q, m) => errors.push(`${q}: ${m}`);
  const warn = (q, m) => warnings.push(`${q}: ${m}`);
  const seen = new Map();

  for (const s of seeds) {
    const q = s.qid ?? '(sin qid)';
    if (!/^Q\d+$/.test(q)) { err(q, 'QID con formato inválido'); continue; }
    if (!CATEGORIES[s.cat]) err(q, `categoría desconocida «${s.cat}»`);
    if (![1, 2, 3, 4].includes(s.rank)) err(q, 'rank debe ser 1, 2, 3 o 4');
    if (!s.type) err(q, 'falta type (tipo de icono)');
    if (seen.has(q)) err(q, `duplicado (también en ${seen.get(q)})`);
    seen.set(q, s.cat);

    const raw = raws[q];
    if (!raw) { err(q, 'sin datos descargados (ejecuta history:fetch)'); continue; }
    const w = raw.wikidata ?? {};
    const name = w.labels?.es ?? w.labels?.en;
    if (!name) err(q, 'sin nombre en Wikidata');

    // Coordenadas
    if (!w.coords) err(q, 'sin coordenadas en Wikidata');
    else {
      const [lat, lon] = w.coords;
      if (!(lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180)) err(q, `coordenadas fuera de rango (${lat}, ${lon})`);
      else if (lat === 0 && lon === 0) err(q, 'coordenadas (0,0)');
      else if (checkGeo && !s.sea && !isOnLand(lat, lon) && distanceToLandKm(lat, lon) > 30)
        err(q, `cae en el mar a más de 30 km de la costa (${lat}, ${lon}); si es naval, añade "sea": true`);
    }

    // Fechas
    const sy = startYear(w.dates);
    const ey = endYear(w.dates);
    if (sy != null && ey != null && sy > ey) err(q, `fecha de inicio (${sy}) posterior a la de fin (${ey})`);
    if ((sy ?? 0) > now.getUTCFullYear() || (ey ?? 0) > now.getUTCFullYear()) err(q, 'fecha en el futuro');
    if (s.cat === 'guerras' && sy == null) err(q, 'una batalla o guerra necesita fecha');

    // Fuentes
    if (!raw.fetched) err(q, 'sin fecha de consulta');
    if (!raw.wikipedia?.extract) err(q, 'sin artículo de Wikipedia (ni es ni en)');

    // Foto
    if (raw.commons && !raw.commons.allowed && !s.noPhoto) err(q, `licencia de foto no permitida (${raw.commons.license}); pon "noPhoto": true o cambia de foto`);

    // Texto
    const t = texts[q];
    if (!t) warn(q, 'sin texto de ficha todavía');
    else {
      const n = words(t.summary_es);
      if (n < 20 || n > 120) err(q, `el texto tiene ${n} palabras (entre 20 y 120)`);
      const sources = sourcesFor(raw);
      const { missingNumbers, missingNames } = checkText(t.summary_es, sources);
      if (missingNumbers.length) err(q, `cifras o años del texto que no están en las fuentes: ${missingNumbers.join(', ')}`);
      if (missingNames.length) warn(q, `nombres del texto que no aparecen en las fuentes (revisar): ${missingNames.join(', ')}`);
      if (t.further && !t.further.verified) err(q, 'la lectura sugerida no está verificada (ejecuta history:fetch --further)');
      if (t.further && !['libro', 'documental', 'película'].includes(t.further.kind)) err(q, `tipo de obra desconocido: ${t.further.kind}`);
    }
  }

  // Duplicados por cercanía y nombre
  const pts = seeds.filter((s) => raws[s.qid]?.wikidata?.coords);
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i];
      const b = pts[j];
      if (a.cat !== b.cat || a.qid === b.qid) continue;
      const [la, loa] = raws[a.qid].wikidata.coords;
      const [lb, lob] = raws[b.qid].wikidata.coords;
      if (haversineKm(la, loa, lb, lob) >= 0.2) continue;
      const na = norm(raws[a.qid].wikidata.labels.es ?? raws[a.qid].wikidata.labels.en);
      const nb = norm(raws[b.qid].wikidata.labels.es ?? raws[b.qid].wikidata.labels.en);
      if (na && nb && (na.includes(nb) || nb.includes(na))) err(a.qid, `posible duplicado de ${b.qid} (mismo sitio y nombre parecido)`);
    }
  }
  return { errors, warnings };
}
