import type { HistoryDetail, HistoryPoint } from './types';

// Los datos se generan con `npm run history:build` y se sirven desde /public/history.
let indexPromise: Promise<HistoryPoint[]> | null = null;
const detailCache = new Map<string, Promise<Record<string, HistoryDetail>>>();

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

export function loadDetail(id: string): Promise<HistoryDetail | null> {
  const b = String(Number(id.slice(1)) % BUCKETS);
  if (!detailCache.has(b)) {
    detailCache.set(
      b,
      fetch(`/history/details/${b}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => {
        detailCache.delete(b);
        return {};
      }),
    );
  }
  return detailCache.get(b)!.then((d) => d[id] ?? null);
}
