import type { Lang } from '../../../lib/i18n';

/** 70000 → «70 000» en español, «70,000» en inglés. */
export function fmtNum(n: number, lang: Lang) {
  const s = String(Math.round(Math.abs(n)));
  if (s.length < 5 && lang === 'es') return s;
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'es' ? '\u202f' : ',');
}

export const agoLabel = (ago: number, lang: Lang) =>
  lang === 'es' ? `hace ${fmtNum(ago, lang)} años` : `${fmtNum(ago, lang)} years ago`;

export const yearLabel = (y: number, lang: Lang) =>
  y < 0 ? (lang === 'es' ? `${fmtNum(-y, lang)} a. C.` : `${fmtNum(-y, lang)} BC`) : lang === 'es' ? String(y) : y < 1000 ? `AD ${y}` : String(y);

export function sentences(text: string) {
  // No corta tras una inicial suelta («27 a. C.», «J. Watson»).
  return text.split(/(?<=[.!?…])(?<!(?:^|[\s(])\p{L}\.)\s+(?=[\p{Lu}¿¡«"“])/u).filter((s) => s.trim());
}
