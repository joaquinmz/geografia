import React, { useState } from 'react';
import { Atom, CheckCircle2, ChevronDown, Globe2, Lock, PlayCircle, Swords, X } from 'lucide-react';
import { tr, useLang } from '../../../lib/i18n';
import { COURSES } from './curriculum';
import { lessonCover } from './data';

interface Props {
  ready: string[];
  done: string[];
  onOpen: (id: string) => void;
  onClose: () => void;
}

/** Temario del curso: unidades por época y clases (las que aún no están, «Próximamente»). */
export const LessonsMenu: React.FC<Props> = ({ ready, done, onOpen, onClose }) => {
  const lang = useLang();
  const [courseId, setCourseId] = useState(() => localStorage.getItem('historia-curso') ?? 'mundo');
  const course = COURSES.find((c) => c.id === courseId) ?? COURSES[0];
  const CURRICULUM = course.units;
  // Abiertas las unidades con alguna clase disponible sin terminar.
  const firstOpen = CURRICULUM.filter((u) => u.lessons.some((l) => ready.includes(l.id) && !done.includes(l.id))).map((u) => u.id);
  const [open, setOpen] = useState<string[]>(firstOpen.length ? firstOpen : [CURRICULUM[0].id]);
  const totalLessons = CURRICULUM.reduce((n, u) => n + u.lessons.length, 0);
  const doneHere = CURRICULUM.flatMap((u) => u.lessons).filter((l) => done.includes(l.id)).length;
  const pick = (id: string) => {
    localStorage.setItem('historia-curso', id);
    setCourseId(id);
    const units = COURSES.find((c) => c.id === id)!.units;
    const o = units.filter((u) => u.lessons.some((l) => ready.includes(l.id) && !done.includes(l.id))).map((u) => u.id);
    setOpen(o.length ? o : [units[0].id]);
  };
  const ICONS: Record<string, React.ReactNode> = { mundo: <Globe2 size={16} />, ciencia: <Atom size={16} />, guerras: <Swords size={16} /> };

  return (
    <div className="absolute inset-0 z-40 overflow-y-auto bg-slate-950/95 backdrop-blur-md" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 52px)' }}>
      <div className="mx-auto max-w-xl px-4 pb-10">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300">{lang === 'es' ? 'Curso' : 'Course'}</p>
            <h2 className="text-2xl font-black text-white">{tr(course.title, lang)}</h2>
            <p className="mt-1 text-sm text-slate-400">
              {tr(course.blurb, lang)} {totalLessons} {lang === 'es' ? 'clases' : 'lessons'} · {doneHere} {lang === 'es' ? 'terminadas' : 'completed'}
            </p>
            {(() => {
              const readyAll = CURRICULUM.flatMap((u) => u.lessons).filter((l) => ready.includes(l.id)).length;
              return (
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800" title={`${doneHere}/${totalLessons}`}>
                  <div className="relative h-full" style={{ width: `${(readyAll / totalLessons) * 100}%` }}>
                    <div className="absolute inset-0 rounded-full bg-amber-400/30" />
                    <div className="absolute inset-y-0 left-0 rounded-full bg-amber-400 transition-[width] duration-700" style={{ width: readyAll ? `${(doneHere / readyAll) * 100}%` : 0 }} />
                  </div>
                </div>
              );
            })()}
          </div>
          <button onClick={onClose} className="rounded-full border border-white/15 bg-slate-900 p-2 text-white" aria-label={lang === 'es' ? 'Cerrar' : 'Close'}>
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist">
          {COURSES.map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={c.id === course.id}
              onClick={() => pick(c.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold transition-colors ${
                c.id === course.id ? 'border-amber-300 bg-amber-400 text-slate-950' : 'border-white/15 bg-slate-900 text-slate-200'
              }`}
            >
              {ICONS[c.id]} {tr(c.title, lang)}
            </button>
          ))}
        </div>

        {/* Carrusel con las clases de este curso que ya se pueden ver, con su foto. */}
        {(() => {
          const avail = CURRICULUM.flatMap((u) => u.lessons).filter((l) => ready.includes(l.id));
          if (!avail.length) return null;
          return (
            <div className="mt-5">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">{lang === 'es' ? 'Listas para ver' : 'Ready to watch'}</p>
              <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
                {avail.map((l) => {
                  const cover = lessonCover(l.id);
                  const isDone = done.includes(l.id);
                  return (
                    <button key={l.id} onClick={() => onOpen(l.id)} className="lesson-cover relative h-40 w-36 shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-amber-800/60 via-slate-800 to-sky-900/60 text-left">
                      {cover && <img src={cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')} />}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                      {isDone && <CheckCircle2 size={18} className="absolute right-2 top-2 text-emerald-400 drop-shadow" />}
                      <PlayCircle size={26} className="absolute left-2 top-2 text-amber-300 drop-shadow" />
                      <div className="absolute inset-x-0 bottom-0 p-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-300">{tr(l.region, lang)}</p>
                        <p className="text-sm font-bold leading-tight text-white">{tr(l.title, lang)}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        <div className="mt-4 space-y-3">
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
                            <span className="w-6 text-right text-xs tabular-nums text-slate-500">{CURRICULUM.flatMap((x) => x.lessons).indexOf(l) + 1}</span>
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
