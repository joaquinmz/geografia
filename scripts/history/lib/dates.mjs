const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Fecha de Wikidata → texto en español. Se genera con código: la IA no toca las fechas. */
export function dateEs(d) {
  if (!d) return null;
  const era = d.y < 0 ? ' a. C.' : '';
  const y = Math.abs(d.y);
  if (d.precision >= 11 && d.m && d.d) return `${d.d} de ${MESES[d.m - 1]} de ${y}${era}`;
  if (d.precision === 10 && d.m) return `${MESES[d.m - 1]} de ${y}${era}`;
  if (d.precision === 8) return `década de ${Math.floor(y / 10) * 10}${era}`;
  if (d.precision === 7) return `siglo ${toRoman(Math.ceil(y / 100))}${era}`;
  return `${y}${era}`;
}

function toRoman(n) {
  const map = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, s] of map) while (n >= v) { out += s; n -= v; }
  return out;
}

/** Etiqueta final: "18 de junio de 1815", o "1914–1918" si hay inicio y fin. */
export function dateLabel(dates) {
  const { start, end, point } = dates ?? {};
  if (point) return dateEs(point);
  if (start && end) {
    const a = dateEs(start);
    const b = dateEs(end);
    return a === b ? a : start.precision >= 10 || end.precision >= 10 ? `${a} – ${b}` : `${Math.abs(start.y)}–${dateEs(end)}`;
  }
  if (start) return dateEs(start);
  return null;
}

/** Año (con signo) para ordenar y para la barra de tiempo de la Fase 2. */
export const startYear = (dates) => (dates?.point ?? dates?.start)?.y ?? null;
export const endYear = (dates) => (dates?.end ?? dates?.point ?? dates?.start)?.y ?? null;
