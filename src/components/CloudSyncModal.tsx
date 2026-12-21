import React, { useEffect, useState } from 'react';
import { CheckCircle2, Cloud, HardDrive, LogOut, Trophy, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { formatDuration } from '../lib/geoUtils';
import { REGION_PRESETS, regionName } from '../data/regions';
import { L, useLang } from '../lib/i18n';
import { QuizScoreRecord } from '../types/geo';

interface CloudSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  scores: QuizScoreRecord[];
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({
  isOpen,
  onClose,
  scores,
}) => {
  const lang = useLang();
  const [email, setEmail] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !isOpen) return;
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !email.trim()) return;
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim() });
    if (error) {
      setStatusMsg(L(`No se pudo enviar el enlace: ${error.message}`, `Could not send link: ${error.message}`));
    } else {
      setStatusMsg(
        L(
          'Hemos enviado un enlace de acceso a tu correo electrónico.',
          'We sent a sign-in link to your email address.'
        )
      );
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
    setStatusMsg(L('Sesión cerrada.', 'Signed out.'));
  };

  const regionNameMap = Object.fromEntries(REGION_PRESETS.map((r) => [r.id, regionName(r)]));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="progress-modal-title"
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/15 bg-surface-raised shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-surface-subtle text-sky-300">
              <Trophy className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="progress-modal-title" className="font-serif text-lg font-bold text-white">
                {L('Tu progreso', 'Your progress')}
              </h2>
              <p className="text-xs text-slate-400">
                {isSupabaseConfigured
                  ? L('Historial de partidas y copia en la nube', 'Match history and cloud backup')
                  : L('Historial guardado en este dispositivo', 'History saved on this device')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={L('Cerrar progreso', 'Close progress')}
            className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Estado de guardado */}
          <div className="rounded-xl border border-white/10 bg-surface-base/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                {isSupabaseConfigured ? (
                  <>
                    <Cloud className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span>{L('Sincronización en la nube disponible', 'Cloud sync available')}</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    <span>{L('Guardado en este dispositivo', 'Saved on this device')}</span>
                  </>
                )}
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  isSupabaseConfigured
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-sky-500/15 text-sky-300'
                }`}
              >
                {isSupabaseConfigured ? L('En línea', 'Online') : L('Local', 'Local')}
              </span>
            </div>

            {!isSupabaseConfigured ? (
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                {L(
                  'Tus récords y retos personalizados se guardan automáticamente en este navegador.',
                  'Your records and custom quizzes are saved automatically in this browser.'
                )}
              </p>
            ) : userEmail ? (
              <div className="mt-3 flex items-center justify-between rounded-lg bg-emerald-500/10 px-3 py-2 text-xs">
                <span className="flex items-center gap-1.5 text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {userEmail}
                </span>
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-1 font-medium text-slate-300 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  {L('Cerrar sesión', 'Sign out')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleMagicLink} className="mt-3 flex gap-2">
                <label htmlFor="sync-email-input" className="sr-only">
                  {L('Correo electrónico', 'Email address')}
                </label>
                <input
                  id="sync-email-input"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={L('tu@correo.com', 'you@email.com')}
                  className="flex-1 rounded-lg border border-white/15 bg-surface-base px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-sky-400"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-sky-500"
                >
                  {L('Acceder', 'Sign in')}
                </button>
              </form>
            )}

            {statusMsg && <p className="mt-2 text-xs text-amber-300">{statusMsg}</p>}
          </div>

          {/* Últimas partidas */}
          <div>
            <div className="mb-2.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
              <span>{L('Últimas partidas', 'Recent sessions')}</span>
              <span className="tabular-nums">{scores.length}</span>
            </div>

            {scores.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 py-8 text-center text-xs text-slate-400">
                {L(
                  'Todavía no has completado ninguna partida. Tus mejores marcas aparecerán aquí.',
                  'You have not completed any session yet. Your best scores will appear here.'
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {scores.slice(0, 12).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-surface-base/60 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">
                        {regionNameMap[s.regionId] || L('Reto personalizado', 'Custom quiz')}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
                        {s.mode === 'countries'
                          ? L('Territorios', 'Territories')
                          : s.mode === 'capitals'
                          ? L('Capitales', 'Capitals')
                          : L('Ciudades', 'Cities')}{' '}
                        · {s.firstTryCount}/{s.totalItems}{' '}
                        {lang === 'es' ? 'a la primera' : 'first try'}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-bold text-emerald-400">
                        {Math.round(s.scorePercent)}%
                      </div>
                      <div className="font-mono text-xs text-slate-400">
                        {formatDuration(s.durationMs)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
