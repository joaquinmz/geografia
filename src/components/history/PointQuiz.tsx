import React, { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { useLang } from '../../lib/i18n';
import { questionsFor, saveProgress } from './quiz';
import type { HistoryPoint } from './types';

interface PointQuizProps {
  point: HistoryPoint;
  compact?: boolean;
  onDone?: (correct: number, total: number) => void;
}

/** Mini-quiz de un lugar: preguntas de una en una, con la respuesta correcta al fallar. */
export const PointQuiz: React.FC<PointQuizProps> = ({ point, compact, onDone }) => {
  const lang = useLang();
  const es = lang === 'es';
  const questions = useMemo(() => questionsFor(point, Math.random, lang), [point, lang]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  if (questions.length === 0) return null;
  if (i >= questions.length) {
    return (
      <p className="rounded-xl border border-white/10 bg-surface-base/70 px-3 py-2 text-sm text-slate-200 tabular-nums">
        {es
          ? `${score === questions.length ? 'Pleno: ' : ''}Has acertado ${score} de ${questions.length}.`
          : `${score === questions.length ? 'Perfect: ' : ''}You got ${score} out of ${questions.length}.`}
      </p>
    );
  }
  const q = questions[i];
  const choose = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    const ok = k === q.answer;
    if (ok) setScore((s) => s + 1);
    const finalScore = score + (ok ? 1 : 0);
    setTimeout(() => {
      setPicked(null);
      setI((n) => n + 1);
      if (i + 1 === questions.length) {
        if (finalScore === questions.length)
          saveProgress((p) => ({ ...p, correct: [...new Set([...p.correct, point.id])] }));
        onDone?.(finalScore, questions.length);
      }
    }, ok ? 700 : 1500);
  };
  return (
    <div className={`space-y-2 rounded-xl border border-white/10 bg-surface-base/70 ${compact ? 'p-2.5' : 'p-3'}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-amber-300 tabular-nums">
        {es ? `Pregunta ${i + 1} de ${questions.length}` : `Question ${i + 1} of ${questions.length}`}
      </p>
      <p className="text-sm font-semibold text-white">{q.prompt}</p>
      <div className="grid grid-cols-2 gap-2">
        {q.options.map((o, k) => {
          const state = picked === null ? '' : k === q.answer ? 'ok' : k === picked ? 'bad' : 'dim';
          return (
            <button
              key={o}
              onClick={() => choose(k)}
              className={`flex items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-medium leading-tight transition-colors ${
                state === 'ok'
                  ? 'border-emerald-400 bg-emerald-500/25 text-white'
                  : state === 'bad'
                    ? 'border-rose-400 bg-rose-500/25 text-white'
                    : state === 'dim'
                      ? 'border-white/5 text-slate-400 opacity-50'
                      : 'border-white/15 bg-surface-raised text-slate-100 hover:border-amber-400/50'
              }`}
            >
              {state === 'ok' && <Check size={14} aria-hidden="true" />}
              {state === 'bad' && <X size={14} aria-hidden="true" />}
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
};
