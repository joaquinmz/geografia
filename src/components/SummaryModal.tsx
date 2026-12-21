import React from 'react';
import { Award, Clock, LayoutGrid, RefreshCw, RotateCcw, Target, Trophy } from 'lucide-react';
import { formatDuration } from '../lib/geoUtils';
import { ItemOutcome, PlayableQuizMode } from '../types/geo';
import { L } from '../lib/i18n';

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
  if (!isOpen) return null;

  const vals = Object.values(outcomes);
  const firstCount = vals.filter((v) => v === 'first').length;
  const secondCount = vals.filter((v) => v === 'second').length;
  const thirdCount = vals.filter((v) => v === 'third').length;
  const failedCount = vals.filter((v) => v === 'failed').length;

  const modeLabel =
    mode === 'countries' ? L('Países', 'Countries') : mode === 'capitals' ? L('Capitales', 'Capitals') : L('Ciudades', 'Cities');

  const medalText =
    scorePercent >= 95
      ? L('¡Maestro de la Geografía!', 'Geography master!')
      : scorePercent >= 80
      ? L('¡Excelente resultado!', 'Excellent result!')
      : scorePercent >= 60
      ? L('¡Buen progreso!', 'Good progress!')
      : L('¡Sigue practicando!', 'Keep practising!');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#0a182d] shadow-2xl">
        {/* Cabecera de celebración */}
        <div className="relative bg-gradient-to-br from-sky-500/25 via-indigo-500/15 to-emerald-500/20 px-6 py-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg">
            <Trophy className="h-7 w-7" />
          </div>
          {isNewBest && (
            <div className="mb-2 inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-0.5 text-[11px] font-bold text-amber-300 border border-amber-400/40">
              <Award className="h-3.5 w-3.5" />
              {L('¡Nuevo récord personal!', 'New personal best!')}
            </div>
          )}
          <h2 className="text-xl font-extrabold text-white">{medalText}</h2>
          <p className="mt-1 text-xs text-slate-300">
            {regionName} · {modeLabel}
          </p>
        </div>

        {/* Métricas principales */}
        <div className="p-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-center">
              <div className="flex items-center justify-center gap-1 text-xs text-slate-400">
                <Target className="h-3.5 w-3.5 text-emerald-400" />
                {L('Precisión', 'Accuracy')}
              </div>
              <div className="mt-1 text-2xl font-extrabold text-emerald-400">
                {Math.round(scorePercent)}%
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-center">
              <div className="flex items-center justify-center gap-1 text-xs text-slate-400">
                <Clock className="h-3.5 w-3.5 text-sky-400" />
                {L('Tiempo', 'Time')}
              </div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-sky-300">
                {formatDuration(durationMs)}
              </div>
            </div>
          </div>

          {/* Desglose estilo Seterra */}
          <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
            <div className="rounded-xl bg-green-500/15 py-2 border border-green-500/25">
              <div className="font-extrabold text-green-400">{firstCount}</div>
              <div className="text-[10px] text-slate-400">{L('1º intento', '1st try')}</div>
            </div>
            <div className="rounded-xl bg-yellow-500/15 py-2 border border-yellow-500/25">
              <div className="font-extrabold text-yellow-300">{secondCount}</div>
              <div className="text-[10px] text-slate-400">{L('2º intento', '2nd try')}</div>
            </div>
            <div className="rounded-xl bg-orange-500/15 py-2 border border-orange-500/25">
              <div className="font-extrabold text-orange-300">{thirdCount}</div>
              <div className="text-[10px] text-slate-400">{L('3º intento', '3rd try')}</div>
            </div>
            <div className="rounded-xl bg-red-500/15 py-2 border border-red-500/25">
              <div className="font-extrabold text-red-400">{failedCount}</div>
              <div className="text-[10px] text-slate-400">{L('Fallos', 'Misses')}</div>
            </div>
          </div>

          {/* Botones de acción */}
          <div className="mt-5 flex flex-col gap-2.5">
            {failedIds.length > 0 && (
              <button
                onClick={onReviewMistakes}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-bold text-slate-950 shadow-lg transition hover:brightness-110 active:scale-[0.98]"
              >
                <RefreshCw className="h-4 w-4" />
                {L(`Repasar los ${failedIds.length} fallos`, `Review the ${failedIds.length} misses`)}
              </button>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={onReplay}
                className="flex items-center justify-center gap-2 rounded-2xl border border-sky-400/40 bg-sky-500/20 py-2.5 text-sm font-bold text-sky-200 transition hover:bg-sky-500/30"
              >
                <RotateCcw className="h-4 w-4" />
                {L('Repetir', 'Play again')}
              </button>
              <button
                onClick={onOpenCatalog}
                className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 py-2.5 text-sm font-bold text-slate-200 transition hover:bg-white/10"
              >
                <LayoutGrid className="h-4 w-4" />
                {L('Más quizzes', 'More quizzes')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
