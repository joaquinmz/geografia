// Clases de Wikidata (P31) que alimentan el mapa masivo: categoría, icono y mínimo de
// artículos de Wikipedia (sitelinks) para no traer miles de entradas sin importancia.
// "sea": puede estar en el mar (naufragios, batallas navales).
export const CLASSES = [
  // Guerras y batallas
  { q: 'Q178561', cat: 'guerras', type: 'batalla', min: 4 }, // batalla
  { q: 'Q188055', cat: 'guerras', type: 'batalla', min: 4 }, // asedio
  { q: 'Q1261499', cat: 'guerras', type: 'naval', min: 4, sea: true }, // batalla naval
  { q: 'Q645883', cat: 'guerras', type: 'batalla', min: 5 }, // operación militar
  { q: 'Q3199915', cat: 'guerras', type: 'memorial', min: 4 }, // masacre
  { q: 'Q152081', cat: 'guerras', type: 'campo', min: 5 }, // campo de concentración
  { q: 'Q2223653', cat: 'guerras', type: 'bombardeo', min: 5 }, // atentado terrorista
  // Monumentos y patrimonio
  { q: 'Q839954', cat: 'monumentos', type: 'ruinas', min: 6 }, // yacimiento arqueológico
  { q: 'Q15661340', cat: 'monumentos', type: 'ruinas', min: 5 }, // ciudad antigua
  { q: 'Q109607', cat: 'monumentos', type: 'ruinas', min: 6 }, // ruinas
  { q: 'Q23413', cat: 'monumentos', type: 'castillo', min: 8 }, // castillo
  { q: 'Q57821', cat: 'monumentos', type: 'castillo', min: 8 }, // fortificación
  { q: 'Q1785071', cat: 'monumentos', type: 'castillo', min: 8 }, // fortaleza
  { q: 'Q16560', cat: 'monumentos', type: 'palacio', min: 8 }, // palacio
  { q: 'Q2977', cat: 'monumentos', type: 'iglesia', min: 10 }, // catedral
  { q: 'Q32815', cat: 'monumentos', type: 'mezquita', min: 8 }, // mezquita
  { q: 'Q44539', cat: 'monumentos', type: 'templo', min: 6 }, // templo
  { q: 'Q5393308', cat: 'monumentos', type: 'templo', min: 6 }, // templo budista
  { q: 'Q842402', cat: 'monumentos', type: 'templo', min: 6 }, // templo hindú
  { q: 'Q12516', cat: 'monumentos', type: 'piramide', min: 5 }, // pirámide
  { q: 'Q4989906', cat: 'monumentos', type: 'monumento', min: 8 }, // monumento
  { q: 'Q162875', cat: 'monumentos', type: 'monumento', min: 6 }, // mausoleo
  { q: 'Q179700', cat: 'monumentos', type: 'estatua', min: 10 }, // estatua
  { q: 'Q5003624', cat: 'monumentos', type: 'memorial', min: 8 }, // memorial
  // Arte, exploraciones y descubrimientos
  { q: 'Q207694', cat: 'arte', type: 'museo', min: 10 }, // museo de arte
  { q: 'Q33506', cat: 'arte', type: 'museo', min: 15 }, // museo
  { q: 'Q153562', cat: 'arte', type: 'museo', min: 10 }, // teatro de ópera
  { q: 'Q2087181', cat: 'arte', type: 'casa', min: 6 }, // casa museo
  { q: 'Q35509', cat: 'arte', type: 'cueva', min: 5 }, // cueva
  // Ciencia
  { q: 'Q1254933', cat: 'ciencia', type: 'observatorio', min: 5 }, // observatorio astronómico
  { q: 'Q62832', cat: 'ciencia', type: 'observatorio', min: 5 }, // observatorio
  { q: 'Q3918', cat: 'ciencia', type: 'universidad', min: 40 }, // universidad
  { q: 'Q31855', cat: 'ciencia', type: 'laboratorio', min: 20 }, // instituto de investigación
  { q: 'Q194188', cat: 'ciencia', type: 'cohete', min: 5 }, // puerto espacial
  // Ingeniería
  { q: 'Q12280', cat: 'ingenieria', type: 'puente', min: 12 }, // puente
  { q: 'Q474', cat: 'ingenieria', type: 'puente', min: 6 }, // acueducto
  { q: 'Q12323', cat: 'ingenieria', type: 'presa', min: 10 }, // presa
  { q: 'Q12284', cat: 'ingenieria', type: 'canal', min: 8 }, // canal
  { q: 'Q39715', cat: 'ingenieria', type: 'faro', min: 8 }, // faro
  { q: 'Q11303', cat: 'ingenieria', type: 'torre', min: 20 }, // rascacielos
  { q: 'Q12518', cat: 'ingenieria', type: 'torre', min: 15 }, // torre
  { q: 'Q11166728', cat: 'ingenieria', type: 'torre', min: 12 }, // torre de comunicaciones
  { q: 'Q55488', cat: 'ingenieria', type: 'ferrocarril', min: 25 }, // estación de tren
  { q: 'Q134447', cat: 'ingenieria', type: 'presa', min: 10 }, // central nuclear
  // Hitos históricos
  { q: 'Q3882219', cat: 'hitos', type: 'memorial', min: 6 }, // asesinato
  { q: 'Q852190', cat: 'hitos', type: 'barco', min: 8, sea: true }, // naufragio
  { q: 'Q15725976', cat: 'hitos', type: 'memorial', min: 5 }, // accidente nuclear
  { q: 'Q1081138', cat: 'hitos', type: 'monumento', min: 6 }, // lugar histórico
];

// Patrimonio de la Humanidad (P1435 = Q9259), sea cual sea su clase.
export const UNESCO = 'Q9259';

/** Consulta SPARQL de un grupo de clases: solo con coordenadas y artículo en español. */
export function classQuery(group) {
  const values = group.map((c) => `wd:${c.q}`).join(' ');
  const min = Math.min(...group.map((c) => c.min));
  return `SELECT ?item ?cls ?sl ?coord WHERE {
  VALUES ?cls { ${values} }
  ?item wdt:P31 ?cls; wdt:P625 ?coord; wikibase:sitelinks ?sl.
  FILTER(?sl >= ${min})
  ?art schema:about ?item; schema:isPartOf <https://es.wikipedia.org/>.
}`;
}

export const unescoQuery = () => `SELECT ?item ?sl ?coord WHERE {
  ?item wdt:P1435 wd:${UNESCO}; wdt:P625 ?coord; wikibase:sitelinks ?sl.
  ?art schema:about ?item; schema:isPartOf <https://es.wikipedia.org/>.
}`;

// Clases más amplias que solo se usan en los países con muy pocos lugares (consulta "thin").
export const EXTRA_CLASSES = [
  { q: 'Q16970', cat: 'monumentos', type: 'iglesia', min: 2 }, // iglesia
  { q: 'Q35112127', cat: 'monumentos', type: 'monumento', min: 2 }, // edificio histórico
  { q: 'Q2065736', cat: 'monumentos', type: 'monumento', min: 2 }, // bien cultural
  { q: 'Q570116', cat: 'monumentos', type: 'monumento', min: 2 }, // atracción turística
  { q: 'Q174782', cat: 'monumentos', type: 'monumento', min: 2 }, // plaza
  { q: 'Q1349084', cat: 'hitos', type: 'monumento', min: 2 }, // sitio de patrimonio nacional (aprox.)
];

/** Lugares de los países con pocos resultados, por su código ISO numérico (P299), con umbral bajo. */
export function thinQuery(isoCodes) {
  const isos = isoCodes.map((c) => `"${c}"`).join(' ');
  const classes = [...CLASSES, ...EXTRA_CLASSES].map((c) => `wd:${c.q}`).join(' ');
  return `SELECT ?item ?cls ?sl ?coord WHERE {
  VALUES ?iso { ${isos} }
  VALUES ?cls { ${classes} }
  ?country wdt:P299 ?iso.
  ?item wdt:P17 ?country; wdt:P31 ?cls; wdt:P625 ?coord; wikibase:sitelinks ?sl.
  FILTER(?sl >= 2)
  ?art schema:about ?item; schema:isPartOf <https://es.wikipedia.org/>.
}`;
}
