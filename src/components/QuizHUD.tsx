import React from 'react';
import {
  ArrowLeft,
  Cloud,
  Compass,
  Download,
  Eye,
  EyeOff,
  HelpCircle,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatDuration, iso2ToFlag } from '../lib/geoUtils';
import { QuizMode, RegionScope } from '../types/geo';
import { L } from '../lib/i18n';

interface QuizHUDProps {
  regionName: string;
  mode: QuizMode;
  regionScope: RegionScope;
  targetTitle: string | null;
  targetSubtitle: string | null;
  targetIso2: string | null;
  completedCount: number;
  totalCount: number;
  accuracyPercent: number;
  elapsedMs: number;
  attemptsOnCurrent: number;
  soundEnabled: boolean;
  showHintInfo: boolean;
  isSupabaseConnected: boolean;
  canInstallApp?: boolean;
  onInstallApp?: () => void;
  onToggleSound: () => void;
  onToggleHintInfo: () => void;
  onOpenCatalog: () => void;
  onRestart: () => void;
  onRevealHint: () => void;
  onOpenCloud: () => void;
}

export const QuizHUD: React.FC<QuizHUDProps> = ({
  regionName,
  mode,
  regionScope,
  targetTitle,
  targetSubtitle,
  targetIso2,
  completedCount,
  totalCount,
  accuracyPercent,
  elapsedMs,
  attemptsOnCurrent,
  soundEnabled,
  showHintInfo,
  isSupabaseConnected,
  canInstallApp,
  onInstallApp,
  onToggleSound,
  onToggleHintInfo,
  onOpenCatalog,
  onRestart,
  onRevealHint,
  onOpenCloud,
}) => {
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const modeBadgeLabel =
    mode === 'countries'
      ? regionScope === 'spain-ccaa'
        ? L('CC. AA.', 'Regions')
        : regionScope === 'spain-provinces'
        ? L('Provincias', 'Provinces')
        : L('Países', 'Countries')
      : mode === 'capitals'
      ? L('Capitales', 'Capitals')
      : mode === 'cities'
      ? L('Ciudades', 'Cities')
      : 'Atlas 3D';

  const promptVerb =
    mode === 'countries'
      ? regionScope === 'spain-ccaa'
        ? L('Encuentra la comunidad autónoma', 'Find the region')
        : regionScope === 'spain-provinces'
        ? L('Encuentra la provincia', 'Find the province')
        : L('Encuentra el país', 'Find the country')
      : mode === 'capitals'
      ? L('Encuentra la capital', 'Find the capital')
      : L('Encuentra la ciudad', 'Find the city');

  return (
    <header className="safe-top-hud pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col items-center gap-2 px-3 pb-3 sm:px-4">
      {/* Barra superior */}
      <div className="pointer-events-auto flex w-full max-w-4xl items-center justify-between gap-2 rounded-2xl border border-white/15 bg-slate-950/85 px-2.5 py-2 shadow-xl backdrop-blur-md sm:px-3">
        <div className="flex min-w-0 items-center gap-2">
          {/* Botón claro para salir del mapa y volver al menú */}
          <button
            onClick={onOpenCatalog}
            aria-label={L('Salir al menú de quizzes', 'Back to the quiz menu')}
            className="flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-rose-400/45 bg-rose-500/25 px-3.5 py-2 text-xs font-bold text-rose-100 transition hover:bg-rose-500/35 active:scale-95"
          >
            <ArrowLeft className="h-4 w-4 text-rose-300" />
            <span>{L('Salir', 'Exit')}</span>
          </button>

          <button
            onClick={onOpenCatalog}
            className="hidden min-w-0 items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 sm:flex"
          >
            <span className="max-w-[160px] truncate">{regionName}</span>
            <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-slate-200">
              {modeBadgeLabel}
            </span>
          </button>

          {mode === 'explore' && (
            <span className="truncate text-xs font-bold text-sky-200 sm:hidden">
              {regionName}
            </span>
          )}
        </div>

        {/* Estadísticas en vivo (solo en modo quiz) */}
        {mode !== 'explore' ? (
          <div className="flex items-center gap-2.5 text-xs font-semibold sm:gap-4">
            <div className="flex items-center gap-1 text-slate-200">
              <span className="text-sky-400">{completedCount}</span>
              <span className="text-slate-500">/</span>
              <span>{totalCount}</span>
            </div>
            <div className="hidden items-center gap-1 text-emerald-300 sm:flex">
              <span>{accuracyPercent}%</span>
            </div>
            <div className="font-mono text-amber-200">{formatDuration(elapsedMs)}</div>
          </div>
        ) : (
          <div className="hidden items-center gap-1.5 text-xs font-medium text-sky-200/80 md:flex">
            <Compass className="h-3.5 w-3.5 text-sky-400" />
            <span>{L('Toca cualquier territorio del globo para ver sus datos', 'Tap any territory on the globe to see its facts')}</span>
          </div>
        )}

        {/* Acciones rápidas */}
        <div className="flex items-center gap-1">
          {canInstallApp && onInstallApp && (
            <button
              onClick={onInstallApp}
              title={L('Instalar app en el móvil', 'Install the app on your phone')}
              className="flex h-8 items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-2.5 text-[11px] font-bold text-emerald-200 transition hover:bg-emerald-500/30 active:scale-95"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{L('Instalar', 'Install')}</span>
            </button>
          )}
          {mode !== 'explore' && (
            <>
              <button
                onClick={onToggleHintInfo}
                title={showHintInfo ? L('Ocultar pistas (bandera/país)', 'Hide hints (flag/country)') : L('Mostrar pistas (bandera/país)', 'Show hints (flag/country)')}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                {showHintInfo ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
              <button
                onClick={onRestart}
                title={L('Reiniciar quiz', 'Restart quiz')}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </>
          )}
          <button
            onClick={onToggleSound}
            title={soundEnabled ? L('Silenciar sonidos', 'Mute sounds') : L('Activar sonidos', 'Turn on sounds')}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            onClick={onOpenCloud}
            title={L('Guardado local y conexión Supabase', 'Local save and Supabase connection')}
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
              isSupabaseConnected
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                : 'bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white'
            }`}
          >
            <Cloud className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Tarjeta de pregunta activa (estilo Seterra flotante sobre el globo) */}
      {mode !== 'explore' && targetTitle && (
        <div className="pointer-events-auto relative flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-sky-400/35 bg-slate-950/88 px-4 py-2.5 shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              {showHintInfo && targetIso2 && (
                <span className="text-2xl leading-none select-none" aria-hidden="true">
                  {iso2ToFlag(targetIso2)}
                </span>
              )}
              <div className="min-w-0">
                <div className="truncate text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  {promptVerb} · {regionName}
                </div>
                <div className="truncate text-base font-extrabold text-white sm:text-lg">
                  {targetTitle}
                </div>
                {showHintInfo && targetSubtitle && (
                  <div className="truncate text-[11px] font-medium text-slate-400">
                    {targetSubtitle}
                  </div>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="flex items-center gap-1" title={L('Intentos fallidos en este objetivo', 'Failed attempts on this target')}>
                {[0, 1, 2].map((idx) => (
                  <span
                    key={idx}
                    className={`h-2 w-2 rounded-full transition ${
                      idx < attemptsOnCurrent ? 'bg-red-500' : 'bg-white/20'
                    }`}
                  />
                ))}
              </div>
              <button
                onClick={onRevealHint}
                title={L('Mostrar ubicación (pista)', 'Show location (hint)')}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/15 text-amber-300 transition hover:bg-amber-500/25 active:scale-95"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}
    </header>
  );
};
