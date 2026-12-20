// Comprueba que un texto redactado no añade años, cifras ni nombres que no estén en las fuentes.
const norm = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

const STOP = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'en', 'de', 'del', 'al', 'y', 'e', 'o', 'que', 'se', 'su', 'sus', 'es', 'fue', 'por', 'con', 'para', 'como', 'tras', 'desde', 'hasta', 'durante', 'este', 'esta', 'hoy', 'cada', 'entre', 'sin', 'sobre', 'junto', 'aunque', 'tambien', 'ademas', 'alli', 'cuando', 'donde', 'mientras', 'sigue']);

export function extractClaims(text) {
  const numbers = [...new Set((text.match(/\d[\d.,]*/g) ?? []).map((n) => n.replace(/[.,]+$/, '')))];
  // Nombres propios: palabras con mayúscula que no abren una frase.
  const names = new Set();
  const sentences = text.split(/(?<=[.!?:])\s+/);
  for (const s of sentences) {
    const words = s.split(/\s+/).map((w) => w.replace(/^[«"(¿¡]+|[»")?!.,;:]+$/g, ''));
    words.forEach((w, i) => {
      if (i === 0 || w.length < 3) return;
      if (/^\p{Lu}/u.test(w) && !STOP.has(norm(w))) names.add(w);
    });
  }
  return { numbers, names: [...names] };
}

/**
 * @param {string} text texto de la ficha
 * @param {string[]} sources textos de referencia (extracto de Wikipedia, etiquetas y descripciones de Wikidata, fechas)
 * @returns {{missingNumbers: string[], missingNames: string[]}}
 */
export function checkText(text, sources) {
  const hay = norm(sources.join(' \n '));
  const { numbers, names } = extractClaims(text);
  const flat = hay.replace(/[.,](?=\d{3}\b)/g, '');
  return {
    // "8,2" en español equivale a "8.2" en una fuente inglesa.
    missingNumbers: numbers.filter(
      (n) => !hay.includes(norm(n)) && !hay.includes(norm(n).replace(',', '.')) && !flat.includes(norm(n).replace(/[.,]/g, '')),
    ),
    missingNames: names.filter((n) => !hay.includes(norm(n))),
  };
}
