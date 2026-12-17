import React, { useEffect, useState } from 'react';
import { CheckCircle2, Cloud, Database, HardDrive, LogOut, Trophy, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { formatDuration } from '../lib/geoUtils';
import { REGION_PRESETS } from '../data/regions';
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
  const [email, setEmail] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !isOpen) return;
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !email.trim()) return;
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim() });
    if (error) {
      setStatusMsg(`Error: ${error.message}`);
    } else {
      setStatusMsg('Te enviamos un enlace mágico a tu correo para iniciar sesión.');
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
    setStatusMsg('Sesión cerrada.');
  };

  const regionNameMap = Object.fromEntries(REGION_PRESETS.map((r) => [r.id, r.shortName]));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0a182d] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Cloud className="h-5 w-5 text-sky-400" />
            <div>
              <h2 className="text-base font-bold text-white">Progreso y Supabase</h2>
              <p className="text-xs text-slate-400">Historial local + sincronización en la nube</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Estado de almacenamiento */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                {isSupabaseConfigured ? (
                  <>
                    <Database className="h-4 w-4 text-emerald-400" />
                    <span>Supabase conectado</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-4 w-4 text-sky-400" />
                    <span>Modo local activo (localStorage)</span>
                  </>
                )}
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  isSupabaseConfigured
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-sky-500/20 text-sky-300'
                }`}
              >
                {isSupabaseConfigured ? 'Nube lista' : 'Local'}
              </span>
            </div>

            {!isSupabaseConfigured ? (
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Tus récords y quizzes personalizados se guardan automáticamente en este dispositivo.
                Cuando quieras activar Supabase, copia <code className="text-sky-300">.env.example</code> a{' '}
                <code className="text-sky-300">.env.local</code>, añade tus credenciales y ejecuta{' '}
                <code className="text-sky-300">supabase/schema.sql</code>.
              </p>
            ) : userEmail ? (
              <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-500/10 px-3 py-2 text-xs">
                <span className="flex items-center gap-1.5 text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  {userEmail}
                </span>
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-1 text-slate-300 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Salir
                </button>
              </div>
            ) : (
              <form onSubmit={handleMagicLink} className="mt-3 flex gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="flex-1 rounded-xl border border-white/15 bg-slate-950/60 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                >
                  Entrar
                </button>
              </form>
            )}

            {statusMsg && <p className="mt-2 text-xs text-amber-300">{statusMsg}</p>}
          </div>

          {/* Últimas partidas */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              Últimas partidas ({scores.length})
            </div>

            {scores.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 py-8 text-center text-xs text-slate-500">
                Aún no has completado ningún quiz. ¡Completa tu primer reto para ver tus récords aquí!
              </div>
            ) : (
              <div className="space-y-2">
                {scores.slice(0, 12).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">
                        {regionNameMap[s.regionId] || 'Quiz personalizado'}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {s.mode === 'countries'
                          ? 'Países'
                          : s.mode === 'capitals'
                          ? 'Capitales'
                          : 'Ciudades'}{' '}
                        · {s.firstTryCount}/{s.totalItems} a la primera
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-emerald-400">
                        {Math.round(s.scorePercent)}%
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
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
