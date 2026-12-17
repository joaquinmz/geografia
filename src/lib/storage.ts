import { CustomQuiz, PlayableQuizMode, QuizScoreRecord } from '../types/geo';
import { supabase } from './supabase';

const SCORES_KEY = 'geografia_scores_v1';
const CUSTOM_QUIZZES_KEY = 'geografia_custom_quizzes_v1';

export function loadLocalScores(): QuizScoreRecord[] {
  try {
    const raw = localStorage.getItem(SCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalScore(record: QuizScoreRecord): QuizScoreRecord[] {
  const existing = loadLocalScores();
  const next = [record, ...existing].slice(0, 250);
  try {
    localStorage.setItem(SCORES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function getBestScore(
  scores: QuizScoreRecord[],
  regionId: string,
  mode: PlayableQuizMode
): QuizScoreRecord | null {
  const matches = scores.filter((s) => s.regionId === regionId && s.mode === mode);
  if (matches.length === 0) return null;
  return matches.reduce((best, cur) => {
    if (cur.scorePercent > best.scorePercent) return cur;
    if (cur.scorePercent === best.scorePercent && cur.durationMs < best.durationMs) return cur;
    return best;
  });
}

export async function recordScore(
  record: Omit<QuizScoreRecord, 'id' | 'createdAt' | 'synced'>
): Promise<{ scores: QuizScoreRecord[]; isNewBest: boolean; saved: QuizScoreRecord }> {
  const existing = loadLocalScores();
  const prevBest = getBestScore(existing, record.regionId, record.mode);
  const isNewBest =
    !prevBest ||
    record.scorePercent > prevBest.scorePercent ||
    (record.scorePercent === prevBest.scorePercent && record.durationMs < prevBest.durationMs);

  const saved: QuizScoreRecord = {
    ...record,
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    createdAt: new Date().toISOString(),
    synced: false,
  };

  if (supabase) {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (userData?.user) {
        const { error } = await supabase.from('quiz_scores').insert({
          user_id: userData.user.id,
          region_id: saved.regionId,
          quiz_mode: saved.mode,
          score_percent: saved.scorePercent,
          duration_ms: saved.durationMs,
          total_items: saved.totalItems,
          first_try_count: saved.firstTryCount,
          mistakes_count: saved.mistakesCount,
        });
        if (!error) {
          saved.synced = true;
        }
      }
    } catch {
      // Fall back silently to local storage
    }
  }

  const scores = saveLocalScore(saved);
  return { scores, isNewBest, saved };
}

export function loadCustomQuizzes(): CustomQuiz[] {
  try {
    const raw = localStorage.getItem(CUSTOM_QUIZZES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomQuiz(quiz: Omit<CustomQuiz, 'id' | 'createdAt'>): CustomQuiz[] {
  const existing = loadCustomQuizzes();
  const next: CustomQuiz = {
    ...quiz,
    id: `custom-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  const updated = [next, ...existing].slice(0, 30);
  try {
    localStorage.setItem(CUSTOM_QUIZZES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function deleteCustomQuiz(id: string): CustomQuiz[] {
  const updated = loadCustomQuizzes().filter((q) => q.id !== id);
  try {
    localStorage.setItem(CUSTOM_QUIZZES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}
