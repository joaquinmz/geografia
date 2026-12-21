import React, { useEffect } from 'react';
import { Award, Clock, LayoutGrid, RefreshCw, RotateCcw, Target } from 'lucide-react';
import { formatDuration } from '../lib/geoUtils';
import { ItemOutcome, PlayableQuizMode } from '../types/geo';
import { L } from '../lib/i18n';
import { Mascot } from './history/lessons/Mascot';

interface SummaryModalProps {
  isOpen: boolean;
  regionName: string;
  mode: PlayableQuizMode;
  scorePercent: number;
  durationMs: number;
  outcomes: Record<string, ItemOutcome>;
  isNewBest: boolean;
  failedIds: string[];
  onReplay: () => void;
  onReviewMistakes: () => void;
  onOpenCatalog: () => void;
}

export const SummaryModal: React.FC<SummaryModalProps> = ({
  isOpen,
  regionName,
  mode,
  scorePercent,
  durationMs,
  outcomes,
  isNewBest,
  failedIds,
  onReplay,
  onReviewMistakes,
  onOpenCatalog,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenCatalog();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onOpenCatalog]);

  if (!isOpen) return null;

  const vals = Object.values(outcomes);
  const firstCount = vals.filter((v) => v === 'first').length;
  const secondCount = vals.filter((v) => v === 'second').length;
  const thirdCount = vals.filter((v) => v === 'third').length;
  const failedCount = vals.filter((v) => v === 'failed').length;

  const modeLabel =
    mode === 'countries' ? L('Territorios', 'Territories') : mode === 'capitals' ? L('Capitales', 'Capitals') : L('Ciudades', 'Cities');

  const medalText =
    scorePercent >= 95
      ? L('Dominio sobresaliente', 'Outstanding mastery')
      : scorePercent >= 80
      ? L('Muy buen resultado', 'Strong result')
      : scorePercent >= 60
      ? L('Buen avance', 'Good progress')
      : L('Sigue practicando', 'Keep practising');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="summary-modal-title"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-surface-raised shadow-2xl"
      >
        {/* Cabecera con mascota reactiva */}
        <div className="border-b border-white/10 bg-surface-base/55 px-6 py-5 text-center">
          <div className="mx-auto mb-1 flex justify-center">
            <Mascot
              species="lemur"
              state={scorePercent >= 95 ? 'streak' : scorePercent >= 70 ? 'cheer' : 'encourage'}
              size={92}
            />
          </div>
          {isNewBest && (
            <div className="mb-2 inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-0.5 text-xs font-semibold text-amber-300">
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              {L('Nueva mejor marca', 'New personal best')}
            </div>
          )}
          <h2 id="summary-modal-title" className="font-serif text-xl font-bold text-white">
            {medalText}
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            {regionName} · {modeLabel}
          </p>
        </div>

        {/* Métricas principales */}
        <div className="p-6">
          <div className="grid grid-cols-2 gap-3 tabular-nums">
            <div className="rounded-xl border border-white/10 bg-surface-base/60 p-3.5 text-center">
              <div className="flex items-center justify-center gap-1 text-xs text-slate-400">
                <Target className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                {L('Precisión', 'Accuracy')}
              </div>
              <div className="mt-1 text-2xl font-bold text-emerald-400">
                {Math.round(scorePercent)}%
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-surface-base/60 p-3.5 text-center">
              <div className="flex items-center justify-center gap-1 text-xs text-slate-400">
                <Clock className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                {L('Tiempo', 'Time')}
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-sky-300">
                {formatDuration(durationMs)}
              </div>
            </div>
          </div>

          {/* Desglose por intento */}
          <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs tabular-nums">
            <div className="rounded-lg border border-green-500/25 bg-green-500/10 py-2">
              <div className="text-sm font-bold text-green-400">{firstCount}</div>
              <div className="text-xs text-slate-300">{L('1º', '1st')}</div>
            </div>
            <div className="rounded-lg border border-yellow-500/25 bg-yellow-500/10 py-2">
              <div className="text-sm font-bold text-yellow-300">{secondCount}</div>
              <div className="text-xs text-slate-300">{L('2º', '2nd')}</div>
            </div>
            <div className="rounded-lg border border-orange-500/25 bg-orange-500/10 py-2">
              <div className="text-sm font-bold text-orange-300">{thirdCount}</div>
              <div className="text-xs text-slate-300">{L('3º', '3rd')}</div>
            </div>
            <div className="rounded-lg border border-red-500/25 bg-red-500/10 py-2">
              <div className="text-sm font-bold text-red-400">{failedCount}</div>
              <div className="text-xs text-slate-300">{L('Fallos', 'Misses')}</div>
            </div>
          </div>

          {/* Botones de acción */}
          <div className="mt-5 flex flex-col gap-2.5">
            {failedIds.length > 0 && (
              <button
                onClick={onReviewMistakes}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                {L(`Repasar los ${failedIds.length} fallos`, `Review ${failedIds.length} misses`)}
              </button>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={onReplay}
                className="flex items-center justify-center gap-2 rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {L('Repetir', 'Play again')}
              </button>
              <button
                onClick={onOpenCatalog}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                {L('Catálogo', 'Catalogue')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
