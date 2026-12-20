// Comprobación de los textos de las clases (español e inglés) contra los artículos completos de Wikipedia.
const norm = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
// "70 000", "70.000" y "70,000" son la misma cifra.
const joinThousands = (s) => s.replace(/(\d)[\s\u00a0\u202f.,](?=\d{3}\b)/g, '$1');

// Palabras con mayúscula que no son nombres (inicio de frase aparte).
const STOP = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'en', 'de', 'del', 'y', 'que', 'se', 'su', 'sus', 'es', 'por', 'con', 'para', 'como', 'hace', 'pero', 'hoy', 'the', 'a', 'an', 'and', 'of', 'in', 'on', 'but', 'today', 'they', 'it', 'this', 'their']);

export function lessonClaims(text) {
  const t = joinThousands(text);
  const numbers = [...new Set((t.match(/\d[\d.,]*/g) ?? []).map((n) => n.replace(/[.,]+$/, '')))];
  const names = new Set();
  for (const s of text.split(/(?<=[.!?:…])\s+/)) {
    const words = s.split(/\s+/).map((w) => w.replace(/^[«"“(¿¡]+|[»"”)?!.,;:…]+$/g, '').replace(/['’]s$/, ''));
    words.forEach((w, i) => {
      if (i === 0 || w.length < 3) return;
      if (/^\p{Lu}/u.test(w) && !STOP.has(norm(w))) names.add(w);
    });
  }
  return { numbers, names: [...names] };
}

export function checkLessonText(text, sources, allowNames = []) {
  const hay = joinThousands(norm(sources.join(' \n ')));
  const allow = new Set(allowNames.map(norm));
  const { numbers, names } = lessonClaims(text);
  return {
    missingNumbers: numbers.filter((n) => !hay.includes(n.replace(',', '.')) && !hay.includes(n)),
    missingNames: names.filter((n) => !hay.includes(norm(n)) && !allow.has(norm(n))),
  };
}
