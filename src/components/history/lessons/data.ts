import type { Lesson } from './types';

const DONE_KEY = 'historia-clases-hechas';

export async function loadReady(): Promise<string[]> {
  try {
    const res = await fetch('/history/lessons/index.json');
    return res.ok ? (await res.json()).ready : [];
  } catch {
    return [];
  }
}

export async function loadLesson(id: string): Promise<Lesson | null> {
  try {
    const res = await fetch(`/history/lessons/${id}.json`);
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

export function loadDone(): string[] {
  try {
    return JSON.parse(localStorage.getItem(DONE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function markDone(id: string) {
  const d = loadDone();
  if (!d.includes(id)) localStorage.setItem(DONE_KEY, JSON.stringify([...d, id]));
  return loadDone();
}
