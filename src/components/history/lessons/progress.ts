import type { MascotSpecies } from './Mascot';

const PROGRESS_KEY = 'historia-progreso-v1';
const FAVORITE_MASCOT_KEY = 'historia-mascota-favorita';

export interface HistoryProgress {
  xp: number;
  streakDays: number;
  lastActiveDay: string | null;
  stars: Record<string, number>; // 1..3 estrellas por clase
  totalRight: number;
  totalAnswered: number;
}

const DEFAULT_PROGRESS: HistoryProgress = {
  xp: 0,
  streakDays: 0,
  lastActiveDay: null,
  stars: {},
  totalRight: 0,
  totalAnswered: 0,
};

function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return todayKey(d);
}

export function loadHistoryProgress(): HistoryProgress {
  try {
    const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_PROGRESS };
    const streakDays =
      raw.lastActiveDay === todayKey() || raw.lastActiveDay === yesterdayKey()
        ? Number(raw.streakDays) || 0
        : 0;
    return {
      xp: Number(raw.xp) || 0,
      streakDays,
      lastActiveDay: typeof raw.lastActiveDay === 'string' ? raw.lastActiveDay : null,
      stars: raw.stars && typeof raw.stars === 'object' ? raw.stars : {},
      totalRight: Number(raw.totalRight) || 0,
      totalAnswered: Number(raw.totalAnswered) || 0,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

function saveHistoryProgress(next: HistoryProgress): HistoryProgress {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  } catch {
    /* sin espacio de almacenamiento */
  }
  return next;
}

export function recordLessonResult(lessonId: string, right: number, totalQuestions: number) {
  const prev = loadHistoryProgress();
  const today = todayKey();
  const yesterday = yesterdayKey();
  let streakDays = prev.streakDays;
  if (prev.lastActiveDay !== today) {
    streakDays = prev.lastActiveDay === yesterday ? prev.streakDays + 1 : 1;
  }

  let earnedStars = 3;
  if (totalQuestions > 0) {
    const ratio = right / totalQuestions;
    earnedStars = ratio >= 0.99 ? 3 : ratio >= 0.5 ? 2 : 1;
  }

  const perfectBonus = totalQuestions > 0 && right === totalQuestions ? 15 : 0;
  const xpEarned = 25 + right * 10 + perfectBonus;
  const bestStars = Math.max(prev.stars[lessonId] ?? 0, earnedStars);

  const next = saveHistoryProgress({
    xp: prev.xp + xpEarned,
    streakDays,
    lastActiveDay: today,
    stars: { ...prev.stars, [lessonId]: bestStars },
    totalRight: prev.totalRight + right,
    totalAnswered: prev.totalAnswered + totalQuestions,
  });

  return { progress: next, xpEarned, earnedStars };
}

export function loadFavoriteMascot(fallback: MascotSpecies = 'guacamayo'): MascotSpecies {
  try {
    const v = localStorage.getItem(FAVORITE_MASCOT_KEY);
    if (v) return v as MascotSpecies;
  } catch {
    /* ignore */
  }
  return fallback;
}

export function saveFavoriteMascot(species: MascotSpecies) {
  try {
    localStorage.setItem(FAVORITE_MASCOT_KEY, species);
  } catch {
    /* ignore */
  }
}
