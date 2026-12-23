import type { Lesson } from './types';

const DONE_KEY = 'historia-clases-hechas';

let covers: Record<string, string> = {};
/** Portada (foto) de cada clase lista, para el menú. */
export const lessonCover = (id: string): string | undefined => covers[id];

export async function loadReady(): Promise<string[]> {
  try {
    const res = await fetch('/history/lessons/index.json');
    if (!res.ok) return [];
    const data = await res.json();
    covers = data.covers ?? {};
    return data.ready;
  } catch {
    return [];
  }
}

/** Solo vídeos comprobados (`checked: true`, desde data/history/videos-ok.json): el buscador llegó a colar vídeos ajenos. */
const checkedOnly = (lesson: Lesson): Lesson => ({
  ...lesson,
  scenes: lesson.scenes.map((s) =>
    s.media ? { ...s, media: s.media.filter((m) => m.type !== 'video' || m.checked === true) } : s,
  ),
});

export async function loadLesson(id: string): Promise<Lesson | null> {
  try {
    const res = await fetch(`/history/lessons/${id}.json`);
    return res.ok ? checkedOnly(await res.json()) : null;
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
