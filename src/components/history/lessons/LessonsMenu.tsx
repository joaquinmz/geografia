import React, { useEffect, useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Compass,
  Flame,
  Globe2,
  Landmark,
  Lock,
  Play,
  Search,
  Star,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { tr, useLang } from '../../../lib/i18n';
import { COURSES } from './curriculum';
import { lessonCover } from './data';
import { hasFilm } from './film';
import { MascotCoach } from './MascotCoach';
import type { MascotSpecies } from './Mascot';
import type { HistoryProgress } from './progress';
import { pickHubGreeting } from './mascotVoice';

interface Props {
  ready: string[];
  done: string[];
  initialCourseId?: string;
  progress: HistoryProgress;
  mascot: MascotSpecies;
  onChangeMascot: (next: MascotSpecies) => void;
  onOpen: (id: string) => void;
  onClose: () => void;
}

type FilterMode = 'all' | 'films' | 'pending' | 'done';

/** Temario completo de clases de Historia con progreso, estrellas, buscador y compañero interactivo. */
export const LessonsMenu: React.FC<Props> = ({
  ready,
  done,
  initialCourseId,
  progress,
  mascot,
  onChangeMascot,
  onOpen,
  onClose,
}) => {
  const lang = useLang();
  const [courseId, setCourseId] = useState(
    () => initialCourseId ?? localStorage.getItem('historia-curso') ?? 'mundo',
  );
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const course = COURSES.find((c) => c.id === courseId) ?? COURSES[0];
  const CURRICULUM = course.units;
  const firstOpen = CURRICULUM.filter((u) =>
    u.lessons.some((l) => ready.includes(l.id) && !done.includes(l.id)),
  ).map((u) => u.id);
  const [open, setOpen] = useState<string[]>(firstOpen.length ? firstOpen : [CURRICULUM[0].id]);

  const allInCourse = useMemo(() => CURRICULUM.flatMap((u) => u.lessons), [CURRICULUM]);
  const totalLessons = allInCourse.length;
  const readyAll = allInCourse.filter((l) => ready.includes(l.id)).length;
  const doneHere = allInCourse.filter((l) => done.includes(l.id)).length;
  const pending = allInCourse.filter((l) => ready.includes(l.id) && !done.includes(l.id));
  const nextPending = pending.find((l) => hasFilm(l.id)) ?? pending[0] ?? null;
  const totalStars = Object.values(progress.stars).reduce((a, b) => a + b, 0);

  const pickCourse = (id: string) => {
    localStorage.setItem('historia-curso', id);
    setCourseId(id);
    const units = COURSES.find((c) => c.id === id)!.units;
    const o = units
      .filter((u) => u.lessons.some((l) => ready.includes(l.id) && !done.includes(l.id)))
      .map((u) => u.id);
    setOpen(o.length ? o : [units[0].id]);
  };

  const ICONS: Record<string, React.ReactNode> = {
    espana: <Landmark size={16} aria-hidden="true" />,
    guerras: <Swords size={16} aria-hidden="true" />,
    regiones: <Compass size={16} aria-hidden="true" />,
    mundo: <Globe2 size={16} aria-hidden="true" />,
    ciencia: <Atom size={16} aria-hidden="true" />,
    atlas: <BookOpen size={16} aria-hidden="true" />,
  };

  const q = search.trim().toLowerCase();
  const matchesFilter = (id: string, titleEs: string, titleEn: string, regEs: string, regEn: string) => {
    if (filter === 'films' && !hasFilm(id)) return false;
    if (filter === 'done' && !done.includes(id)) return false;
    if (filter === 'pending' && (!ready.includes(id) || done.includes(id))) return false;
    if (q) {
      return (
        titleEs.toLowerCase().includes(q) ||
        titleEn.toLowerCase().includes(q) ||
        regEs.toLowerCase().includes(q) ||
        regEn.toLowerCase().includes(q)
      );
    }
    return true;
  };

  const featured = useMemo(() => {
    const avail = allInCourse.filter((l) => ready.includes(l.id));
    // Primero lo pendiente y, dentro de eso, los documentales (sort es estable: respeta el orden del curso).
    const rank = (id: string) => (done.includes(id) ? 2 : 0) + (hasFilm(id) ? 0 : 1);
    return avail.sort((a, b) => rank(a.id) - rank(b.id)).slice(0, 12);
  }, [allInCourse, ready, done]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lessons-menu-title"
      className="absolute inset-0 z-40 overflow-y-auto bg-surface-base"
      style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 52px)' }}
    >
      <div className="mx-auto max-w-3xl px-4 pb-14">
        {/* Cabecera + estadísticas */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
              {lang === 'es' ? 'Academia de Historia' : 'History Academy'}
            </p>
            <h2 id="lessons-menu-title" className="mt-1 font-serif text-3xl font-bold text-white">
              {tr(course.title, lang)}
            </h2>
            <p className="mt-1 text-sm text-slate-300">{tr(course.blurb, lang)}</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-surface-raised text-slate-200 transition hover:bg-surface-subtle hover:text-white"
            aria-label={lang === 'es' ? 'Volver al mapa' : 'Back to map'}
          >
            <X size={20} />
          </button>
        </div>

        {/* Barra de racha, XP y estrellas */}
        <div className="mt-4 flex flex-wrap items-center gap-2 tabular-nums">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-200">
            <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            {progress.streakDays} {lang === 'es' ? (progress.streakDays === 1 ? 'día de racha' : 'días de racha') : 'day streak'}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-200">
            <Zap className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            {progress.xp} XP
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-surface-raised px-3 py-1 text-xs font-semibold text-slate-200">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
            {totalStars} {lang === 'es' ? 'estrellas' : 'stars'}
          </span>
          <span className="ml-auto text-xs font-medium text-slate-400">
            {doneHere}/{readyAll} {lang === 'es' ? 'completadas' : 'completed'}
          </span>
        </div>

        {/* Progreso del curso */}
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface-raised" title={`${doneHere}/${totalLessons}`}>
          <div className="relative h-full" style={{ width: `${(readyAll / Math.max(1, totalLessons)) * 100}%` }}>
            <div className="absolute inset-0 rounded-full bg-amber-400/25" />
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-amber-400 transition-[width] duration-700"
              style={{ width: readyAll ? `${(doneHere / readyAll) * 100}%` : 0 }}
            />
          </div>
        </div>

        {/* Mascota viva con bocadillo y selector */}
        <div className="mt-4 rounded-2xl border border-white/12 bg-surface-raised/85 p-3.5">
          <MascotCoach
            species={mascot}
            onChangeSpecies={onChangeMascot}
            state={progress.streakDays >= 2 ? 'streak' : 'wave'}
            size={78}
            compact
            message={pickHubGreeting(
              mascot,
              done.length,
              progress.streakDays,
              nextPending ? tr(nextPending.title, lang) : null,
              lang,
            )}
          />
        </div>

        {/* Selector de cursos */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist">
          {COURSES.map((c) => {
            const cLessons = c.units.flatMap((u) => u.lessons);
            const cDone = cLessons.filter((l) => done.includes(l.id)).length;
            const active = c.id === course.id;
            return (
              <button
                key={c.id}
                role="tab"
                aria-selected={active}
                onClick={() => pickCourse(c.id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-amber-400 bg-amber-500 text-slate-950'
                    : 'border-white/12 bg-surface-raised text-slate-200 hover:border-white/25 hover:bg-surface-subtle'
                }`}
              >
                {ICONS[c.id]}
                <span>{tr(c.title, lang)}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs tabular-nums ${
                    active ? 'bg-slate-950/15 text-slate-950' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {cDone}/{cLessons.length}
                </span>
              </button>
            );
          })}
        </div>

        {/* Libros de referencia del curso */}
        {course.books && course.books.length > 0 && (
          <details className="mt-3 rounded-2xl border border-white/10 bg-surface-raised/70 px-3.5 py-2.5 text-xs text-slate-300">
            <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-amber-200">
              <BookOpen size={14} className="shrink-0 text-amber-400" aria-hidden="true" />
              <span>
                {lang === 'es'
                  ? `Libros de referencia de este curso (${course.books.length})`
                  : `Reference books for this course (${course.books.length})`}
              </span>
              <ChevronDown size={14} className="ml-auto text-slate-400" aria-hidden="true" />
            </summary>
            <ul className="mt-2.5 grid gap-1.5 border-t border-white/10 pt-2.5 sm:grid-cols-2">
              {course.books.map((b, i) => (
                <li key={i} className="rounded-lg bg-surface-base/70 px-2.5 py-1.5">
                  <p className="font-serif text-xs font-semibold text-white">{b.title}</p>
                  <p className="text-xs text-slate-400">{b.author}</p>
                </li>
              ))}
            </ul>
          </details>
        )}

        {/* Carrusel de portadas grandes */}
        {!q && filter === 'all' && featured.length > 0 && (
          <div className="mt-5">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-widest text-slate-400">
              {lang === 'es' ? 'Listas para ver ahora' : 'Ready to watch now'}
            </p>
            <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
              {featured.map((l) => {
                const cover = lessonCover(l.id);
                const isDone = done.includes(l.id);
                const stars = progress.stars[l.id] ?? 0;
                return (
                  <button
                    key={l.id}
                    onClick={() => onOpen(l.id)}
                    className="lesson-cover group relative h-48 w-44 shrink-0 snap-start overflow-hidden rounded-2xl border border-white/12 bg-surface-raised text-left shadow-lg transition hover:border-amber-400/60"
                  >
                    {cover && (
                      <img
                        src={cover}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                        onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-slate-950/15" />
                    <span className="absolute left-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-slate-950 shadow transition group-hover:scale-105">
                      <Play size={15} fill="currentColor" aria-hidden="true" />
                    </span>
                    {isDone && (
                      <span className="absolute right-2.5 top-2.5 flex items-center gap-0.5 rounded-full bg-slate-950/80 px-2 py-0.5">
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            size={11}
                            className={n <= stars ? 'fill-amber-400 text-amber-400' : 'text-slate-600'}
                            aria-hidden="true"
                          />
                        ))}
                      </span>
                    )}
                    <div className="absolute inset-x-0 bottom-0 p-3">
                      <p className="text-xs font-medium text-amber-300">
                        {hasFilm(l.id) ? (lang === 'es' ? 'Documental en inglés' : 'Documentary') : tr(l.region, lang)}
                      </p>
                      <p className="mt-0.5 line-clamp-2 font-serif text-sm font-bold leading-snug text-white">
                        {tr(l.title, lang)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Buscador y filtros */}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <label htmlFor="lessons-search" className="sr-only">
              {lang === 'es' ? 'Buscar clase' : 'Search lessons'}
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="lessons-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'es' ? 'Buscar clase, época o región…' : 'Search lesson, era or region…'}
              className="w-full rounded-xl border border-white/15 bg-surface-raised py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-amber-400"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', es: 'Todas', en: 'All' },
                { id: 'films', es: 'Documentales', en: 'Documentaries' },
                { id: 'pending', es: 'Por ver', en: 'To watch' },
                { id: 'done', es: 'Completadas', en: 'Completed' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  filter === f.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-white/12 bg-surface-raised text-slate-300 hover:bg-surface-subtle'
                }`}
              >
                {lang === 'es' ? f.es : f.en}
              </button>
            ))}
          </div>
        </div>

        {/* Unidades con camino visual de progreso */}
        <div className="mt-4 space-y-3">
          {CURRICULUM.map((u, ui) => {
            const visibleLessons = u.lessons.filter((l) =>
              matchesFilter(l.id, l.title.es, l.title.en, l.region.es, l.region.en),
            );
            if ((q || filter !== 'all') && visibleLessons.length === 0) return null;
            const isOpen = q || filter !== 'all' ? true : open.includes(u.id);
            const readyHere = u.lessons.filter((l) => ready.includes(l.id)).length;
            const doneUnit = u.lessons.filter((l) => done.includes(l.id)).length;
            return (
              <section
                key={u.id}
                className="overflow-hidden rounded-2xl border border-white/12 bg-surface-raised/85"
              >
                <button
                  onClick={() =>
                    setOpen((o) => (isOpen ? o.filter((x) => x !== u.id) : [...o, u.id]))
                  }
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-white/[0.03]"
                  aria-expanded={isOpen}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold tabular-nums ${
                      doneUnit === u.lessons.length && u.lessons.length > 0
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {doneUnit === u.lessons.length && u.lessons.length > 0 ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      ui + 1
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-serif text-base font-bold text-white">
                      {tr(u.title, lang)}
                    </span>
                    <span className="block text-xs text-slate-400 tabular-nums">
                      {tr(u.period, lang)} · {doneUnit}/{u.lessons.length}{' '}
                      {lang === 'es' ? 'completadas' : 'completed'}
                      {readyHere < u.lessons.length
                        ? ` · ${readyHere} ${lang === 'es' ? 'listas' : 'ready'}`
                        : ''}
                    </span>
                  </span>
                  <ChevronDown
                    size={18}
                    className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && (
                  <ol className="divide-y divide-white/5 border-t border-white/10">
                    {visibleLessons.map((l) => {
                      const ok = ready.includes(l.id);
                      const isDone = done.includes(l.id);
                      const stars = progress.stars[l.id] ?? 0;
                      const cover = lessonCover(l.id);
                      const globalNum = allInCourse.indexOf(l) + 1;
                      return (
                        <li key={l.id}>
                          <button
                            disabled={!ok}
                            onClick={() => onOpen(l.id)}
                            className="flex w-full items-center gap-3 px-4 py-3 text-left transition enabled:hover:bg-white/[0.04] disabled:opacity-45"
                          >
                            <span className="w-6 text-right text-xs font-semibold tabular-nums text-slate-400">
                              {globalNum}
                            </span>
                            <div className="relative h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-surface-base">
                              {cover && (
                                <img
                                  src={cover}
                                  alt=""
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                  onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                                />
                              )}
                              {!cover && (
                                <span className="flex h-full w-full items-center justify-center text-slate-500">
                                  {ok ? <Play size={14} /> : <Lock size={14} />}
                                </span>
                              )}
                            </div>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold text-slate-100">
                                {tr(l.title, lang)}
                              </span>
                              <span className="block text-xs text-slate-400">
                                {tr(l.region, lang)}
                                {hasFilm(l.id) && <span className="text-amber-300"> · {lang === 'es' ? 'Documental en inglés' : 'Documentary'}</span>}
                                {!ok && ` · ${lang === 'es' ? 'Próximamente' : 'Coming soon'}`}
                              </span>
                            </span>
                            {isDone ? (
                              <span className="flex shrink-0 items-center gap-1.5">
                                <span className="flex gap-0.5" aria-hidden="true">
                                  {[1, 2, 3].map((n) => (
                                    <Star
                                      key={n}
                                      size={13}
                                      className={n <= stars ? 'fill-amber-400 text-amber-400' : 'text-slate-600'}
                                    />
                                  ))}
                                </span>
                                <CheckCircle2 size={18} className="text-emerald-400" />
                              </span>
                            ) : ok ? (
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-300">
                                <Play size={15} fill="currentColor" aria-hidden="true" />
                              </span>
                            ) : (
                              <Lock size={15} className="shrink-0 text-slate-500" />
                            )}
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
