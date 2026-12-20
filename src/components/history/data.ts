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

export function loadDetail(cat: string, id: string): Promise<HistoryDetail | null> {
  if (!detailCache.has(cat)) {
    detailCache.set(
      cat,
      fetch(`/history/details/${cat}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => {
        detailCache.delete(cat);
        return {};
      }),
    );
  }
  return detailCache.get(cat)!.then((d) => d[id] ?? null);
}
