import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, Lock, PlayCircle, X } from 'lucide-react';
import { tr, useLang } from '../../../lib/i18n';
import { CURRICULUM } from './curriculum';

interface Props {
  ready: string[];
  done: string[];
  onOpen: (id: string) => void;
  onClose: () => void;
}

/** Temario del curso: unidades por época y clases (las que aún no están, «Próximamente»). */
export const LessonsMenu: React.FC<Props> = ({ ready, done, onOpen, onClose }) => {
  const lang = useLang();
  // Abierta la unidad de la primera clase disponible sin terminar.
  const firstOpen = CURRICULUM.find((u) => u.lessons.some((l) => ready.includes(l.id) && !done.includes(l.id)))?.id ?? CURRICULUM[0].id;
  const [open, setOpen] = useState<string[]>([firstOpen]);
  const totalLessons = CURRICULUM.reduce((n, u) => n + u.lessons.length, 0);

  return (
    <div className="absolute inset-0 z-40 overflow-y-auto bg-slate-950/95 backdrop-blur-md" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 52px)' }}>
      <div className="mx-auto max-w-xl px-4 pb-10">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300">{lang === 'es' ? 'Curso' : 'Course'}</p>
            <h2 className="text-2xl font-black text-white">{lang === 'es' ? 'Historia del mundo' : 'World history'}</h2>
            <p className="mt-1 text-sm text-slate-400">
              {lang === 'es'
                ? `${totalLessons} clases, de los primeros humanos a hoy, por todo el planeta. ${done.length} terminadas.`
                : `${totalLessons} lessons, from the first humans to today, all around the planet. ${done.length} completed.`}
            </p>
          </div>
          <button onClick={onClose} className="rounded-full border border-white/15 bg-slate-900 p-2 text-white" aria-label={lang === 'es' ? 'Cerrar' : 'Close'}>
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {CURRICULUM.map((u, ui) => {
            const isOpen = open.includes(u.id);
            const readyHere = u.lessons.filter((l) => ready.includes(l.id)).length;
            return (
              <section key={u.id} className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
                <button
                  onClick={() => setOpen((o) => (isOpen ? o.filter((x) => x !== u.id) : [...o, u.id]))}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-sm font-black text-amber-300">{ui + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-white">{tr(u.title, lang)}</span>
                    <span className="block text-xs text-slate-400">
                      {tr(u.period, lang)} · {u.lessons.length} {lang === 'es' ? 'clases' : 'lessons'}
                      {readyHere ? ` · ${readyHere} ${lang === 'es' ? 'disponibles' : 'available'}` : ''}
                    </span>
                  </span>
                  <ChevronDown size={18} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <ol className="border-t border-white/5">
                    {u.lessons.map((l) => {
                      const ok = ready.includes(l.id);
                      const isDone = done.includes(l.id);
                      return (
                        <li key={l.id}>
                          <button
                            disabled={!ok}
                            onClick={() => onOpen(l.id)}
                            className="flex w-full items-center gap-3 px-4 py-2.5 text-left enabled:hover:bg-white/5 disabled:opacity-45"
                          >
                            <span className="w-6 text-right text-xs tabular-nums text-slate-500">{Number(l.id.slice(0, 2))}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold text-slate-100">{tr(l.title, lang)}</span>
                              <span className="block text-[11px] text-slate-400">
                                {tr(l.region, lang)}
                                {!ok && ` · ${lang === 'es' ? 'Próximamente' : 'Coming soon'}`}
                              </span>
                            </span>
                            {isDone ? <CheckCircle2 size={20} className="text-emerald-400" /> : ok ? <PlayCircle size={22} className="text-amber-300" /> : <Lock size={15} className="text-slate-600" />}
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
