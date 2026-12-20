import React, { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { questionsFor, saveProgress } from './quiz';
import type { HistoryPoint } from './types';

interface PointQuizProps {
  point: HistoryPoint;
  compact?: boolean;
  onDone?: (correct: number, total: number) => void;
}

/** Mini-quiz de un lugar: preguntas de una en una, con la respuesta correcta al fallar. */
export const PointQuiz: React.FC<PointQuizProps> = ({ point, compact, onDone }) => {
  const questions = useMemo(() => questionsFor(point), [point]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  if (questions.length === 0) return null;
  if (i >= questions.length) {
    return (
      <p className="rounded-2xl bg-white/5 px-3 py-2 text-sm text-slate-200">
        {score === questions.length ? '¡Perfecto! ' : ''}Has acertado {score} de {questions.length}.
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
        if (finalScore === questions.length) saveProgress((p) => ({ ...p, correct: [...new Set([...p.correct, point.id])] }));
        onDone?.(finalScore, questions.length);
      }
    }, ok ? 700 : 1500);
  };
  return (
    <div className={`space-y-2 rounded-2xl bg-white/5 ${compact ? 'p-2.5' : 'p-3'}`}>
      <p className="text-[11px] font-bold uppercase tracking-wide text-sky-400">
        Pregunta {i + 1} de {questions.length}
      </p>
      <p className="text-sm font-semibold">{q.prompt}</p>
      <div className="grid grid-cols-2 gap-2">
        {q.options.map((o, k) => {
          const state = picked === null ? '' : k === q.answer ? 'ok' : k === picked ? 'bad' : 'dim';
          return (
            <button
              key={o}
              onClick={() => choose(k)}
              className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[13px] leading-tight transition-colors ${
                state === 'ok'
                  ? 'border-emerald-400 bg-emerald-500/25 text-white'
                  : state === 'bad'
                    ? 'border-rose-400 bg-rose-500/25 text-white'
                    : state === 'dim'
                      ? 'border-white/5 text-slate-500'
                      : 'border-white/15 bg-slate-900/60 text-slate-100 active:bg-white/10'
              }`}
            >
              {state === 'ok' && <Check size={14} />}
              {state === 'bad' && <X size={14} />}
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
};
