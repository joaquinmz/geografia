import type { Lang } from '../../lib/i18n';
import type { HistoryDetail, HistoryPoint } from './types';

// Los datos se generan con `npm run history:build` y se sirven desde /public/history.
let indexPromise: Promise<HistoryPoint[]> | null = null;
type EnglishText = { name: string; summary: string; wikipedia: string; rev: number | null };
const detailCache = new Map<string, Promise<Record<string, unknown>>>();

export function loadIndex(): Promise<HistoryPoint[]> {
  indexPromise ??= fetch('/history/index.json')
    .then((r) => (r.ok ? r.json() : { points: [] }))
    .then((d) => d.points as HistoryPoint[])
    .catch(() => {
      indexPromise = null;
      return [];
    });
  return indexPromise;
}

// Las fichas están repartidas en archivos por número de QID (ver scripts/history/lib/build.mjs).
const BUCKETS = 40;

function loadBucket<T>(folder: string, id: string): Promise<T | null> {
  const path = `/history/${folder}/${Number(id.slice(1)) % BUCKETS}.json`;
  let p = detailCache.get(path);
  if (!p) {
    p = fetch(path).then((r) => (r.ok ? r.json() : {})).catch(() => {
      detailCache.delete(path);
      return {};
    });
    detailCache.set(path, p);
  }
  return p.then((d) => (d[id] as T | undefined) ?? null);
}

const MONTHS: Record<string, string> = {
  enero: 'January', febrero: 'February', marzo: 'March', abril: 'April', mayo: 'May', junio: 'June', julio: 'July',
  agosto: 'August', septiembre: 'September', octubre: 'October', noviembre: 'November', diciembre: 'December',
};

const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
const fromRoman = (r: string) =>
  [...r].reduce((sum, c, i) => sum + (ROMAN[c] < (ROMAN[r[i + 1]] ?? 0) ? -ROMAN[c] : ROMAN[c]), 0);
const ordinal = (n: number) => {
  const end = n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
  return `${n}${end}`;
};

/** Las fechas las escribe el script en español con unas pocas formas fijas (lib/dates.mjs). */
export const dateInEnglish = (date: string) =>
  date
    .replace(/(\d+) de (\p{L}+) de/gu, (_, d, m) => `${d} ${MONTHS[m] ?? m}`)
    .replace(/(\p{L}+) de (?=\d)/gu, (all, m) => (MONTHS[m] ? `${MONTHS[m]} ` : all))
    .replace(/década de (\d+)/g, '$1s')
    .replace(/siglo ([IVXLCDM]+)/g, (_, r) => `${ordinal(fromRoman(r))} century`)
    .replace(/a\. C\./g, 'BC');

/** Ficha de un lugar. En inglés, con el texto de la Wikipedia inglesa; si no lo hay, se queda en español. */
export async function loadDetail(id: string, lang: Lang): Promise<HistoryDetail | null> {
  const [d, en] = await Promise.all([
    loadBucket<HistoryDetail>('details', id),
    lang === 'en' ? loadBucket<EnglishText>('details-en', id) : null,
  ]);
  if (!d || lang === 'es') return d;
  const date = d.date && dateInEnglish(d.date);
  if (!en) return { ...d, date };
  return {
    ...d,
    date,
    name: en.name,
    summary: en.summary,
    wikipedia: en.wikipedia,
    quote: true,
    lang: 'en',
    sources: [...d.sources.filter((s) => s.url !== en.wikipedia), { kind: 'wikipedia', url: en.wikipedia, rev: en.rev ?? undefined, fetched: d.sources[0].fetched }],
  };
}
