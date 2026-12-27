import React, { useMemo, useState } from 'react';
import { ArrowRight, Flame, Zap } from 'lucide-react';
import { setLang, tr, useLang, type Text } from '../lib/i18n';
import { loadLocalScores } from '../lib/storage';
import { loadDone } from './history/lessons/data';
import { loadFavoriteMascot, loadHistoryProgress } from './history/lessons/progress';
import { Mascot, type MascotSpecies } from './history/lessons/Mascot';
import { profileOf } from './history/lessons/mascotVoice';

export type Screen = 'menu' | 'history' | 'quiz' | 'globe';

interface Option {
  id: Exclude<Screen, 'menu'>;
  mascot: MascotSpecies;
  title: Text;
  blurb: Text;
  eyebrow: Text;
  accentBar: string;
  eyebrowColor: string;
  hoverBorder: string;
}

const OPTIONS: Option[] = [
  {
    id: 'history',
    mascot: 'guacamayo',
    eyebrow: { es: 'Documental y línea temporal', en: 'Documentary & timeline' },
    title: { es: 'Historia', en: 'History' },
    blurb: {
      es: '95 clases narradas en 4 cursos, 5.000 lugares históricos y viaje en el tiempo.',
      en: '95 narrated lessons across 4 courses, 5,000 historical places and time travel.',
    },
    accentBar: 'bg-amber-500',
    eyebrowColor: 'text-amber-300',
    hoverBorder: 'hover:border-amber-400/50',
  },
  {
    id: 'quiz',
    mascot: 'lemur',
    eyebrow: { es: 'Práctica interactiva', en: 'Interactive practice' },
    title: { es: 'Retos de geografía', en: 'Geography quizzes' },
    blurb: { es: 'Países, capitales y ciudades, del mundo entero a las provincias de España.', en: 'Countries, capitals and cities, from the whole world to Spain’s provinces.' },
    accentBar: 'bg-emerald-500',
    eyebrowColor: 'text-emerald-300',
    hoverBorder: 'hover:border-emerald-400/50',
  },
  {
    id: 'globe',
    mascot: 'pinguino',
    eyebrow: { es: 'Exploración libre', en: 'Free exploration' },
    title: { es: 'Atlas 3D', en: '3D Atlas' },
    blurb: { es: 'Gira el globo y toca un país: sus idiomas, cómo está hoy, su historia y un hito.', en: 'Spin the globe and tap a country: its languages, how it is today, its history and a milestone.' },
    accentBar: 'bg-sky-500',
    eyebrowColor: 'text-sky-300',
    hoverBorder: 'hover:border-sky-400/50',
  },
];

const UI: Record<string, Text> = {
  hello: { es: 'Elige por dónde empezar', en: 'Choose where to begin' },
  subtitle: {
    es: 'Un atlas interactivo para recorrer el mundo y su historia.',
    en: 'An interactive atlas to explore the world and its history.',
  },
  app: { es: 'Geografía e Historia', en: 'Geography & History' },
  lessons: { es: 'clases completadas', en: 'lessons completed' },
  quizzes: { es: 'partidas jugadas', en: 'sessions played' },
};

/** Pantalla de inicio: tres rutas principales con sus mascotas. */
export const HomeMenu: React.FC<{ onPick: (s: Exclude<Screen, 'menu'>) => void }> = ({ onPick }) => {
  const lang = useLang();
  const [chosen, setChosen] = useState<Screen | null>(null);
  const favMascot = useMemo(() => loadFavoriteMascot('guacamayo'), []);
  const progress = useMemo(() => loadHistoryProgress(), []);
  const stats = useMemo(() => ({ lessons: loadDone().length, quizzes: loadLocalScores().length }), []);
  const extra = (id: Option['id']) =>
    id === 'history' && stats.lessons > 0
      ? `${stats.lessons} ${tr(UI.lessons, lang)}`
      : id === 'quiz' && stats.quizzes > 0
        ? `${stats.quizzes} ${tr(UI.quizzes, lang)}`
        : null;

  const pick = (id: Option['id']) => {
    if (chosen) return;
    setChosen(id);
    setTimeout(() => onPick(id), 180);
  };

  return (
    <div className="home-menu absolute inset-0 z-[80] flex flex-col overflow-y-auto">
      <div className="home-stars pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="home-planet pointer-events-none absolute" aria-hidden="true" />

      <div className="relative mx-auto flex w-full max-w-2xl flex-1 flex-col">
        <header
          className="flex items-center justify-between px-5"
          style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 20px)' }}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-300">
            {tr(UI.app, lang)}
          </p>
          <button
            onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
            className="rounded-full border border-white/15 bg-surface-raised/90 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-white/30 hover:bg-surface-subtle"
            aria-label={lang === 'es' ? 'Cambiar a inglés' : 'Switch to Spanish'}
          >
            {lang === 'es' ? 'ES' : 'EN'}
          </button>
        </header>

        <div className="home-rise mt-7 flex flex-wrap items-end justify-between gap-3 px-5">
          <div>
            <h1 className="font-serif text-3xl font-bold leading-tight text-white sm:text-4xl">
              {tr(UI.hello, lang)}
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              {progress.xp > 0
                ? `${profileOf(favMascot).name}: ${tr(profileOf(favMascot).greeting, lang)}`
                : tr(UI.subtitle, lang)}
            </p>
          </div>
          {(progress.streakDays > 0 || progress.xp > 0) && (
            <div className="flex shrink-0 items-center gap-2">
              {progress.streakDays > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200 tabular-nums">
                  <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  {progress.streakDays}d
                </span>
              )}
              {progress.xp > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-200 tabular-nums">
                  <Zap className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  {progress.xp} XP
                </span>
              )}
            </div>
          )}
        </div>

        <nav
          aria-label={lang === 'es' ? 'Secciones principales' : 'Main sections'}
          className="mt-6 flex flex-1 flex-col gap-3.5 px-5"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 24px)' }}
        >
          {OPTIONS.map((o, i) => (
            <button
              key={o.id}
              onClick={() => pick(o.id)}
              className={`home-card group relative flex min-h-[136px] items-center overflow-hidden rounded-2xl border border-white/12 bg-surface-raised/90 p-5 pr-3 text-left shadow-lg transition hover:bg-surface-subtle/90 ${o.hoverBorder} ${chosen === o.id ? 'border-white/35 bg-surface-subtle' : ''}`}
              style={{ animationDelay: `${0.08 + i * 0.08}s` }}
            >
              <span className={`absolute inset-y-0 left-0 w-1.5 ${o.accentBar}`} aria-hidden="true" />
              <div className="min-w-0 flex-1 pl-2">
                <p className={`text-xs font-semibold uppercase tracking-wider ${o.eyebrowColor}`}>
                  {tr(o.eyebrow, lang)}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-white">{tr(o.title, lang)}</h2>
                <p className="mt-1 text-sm leading-snug text-slate-300">{tr(o.blurb, lang)}</p>
                <div className="mt-3 flex items-center gap-3">
                  {extra(o.id) && (
                    <span className="inline-block rounded-full border border-white/10 bg-surface-base/80 px-2.5 py-0.5 text-xs font-medium text-slate-200 tabular-nums">
                      {extra(o.id)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-white">
                    {lang === 'es' ? 'Entrar' : 'Open'}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
              <div className="-my-3 shrink-0">
                <Mascot
                  species={o.id === 'history' ? favMascot : o.mascot}
                  state={chosen === o.id ? 'cheer' : o.id === 'history' && progress.streakDays >= 2 ? 'streak' : 'idle'}
                  size={108}
                  flip
                />
              </div>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
};
