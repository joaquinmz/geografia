import React, { useMemo, useState } from 'react';
import { setLang, tr, useLang, type Text } from '../lib/i18n';
import { loadLocalScores } from '../lib/storage';
import { loadDone } from './history/lessons/data';
import { Mascot, type MascotSpecies } from './history/lessons/Mascot';

export type Screen = 'menu' | 'history' | 'quiz' | 'globe';

interface Option {
  id: Exclude<Screen, 'menu'>;
  mascot: MascotSpecies;
  title: Text;
  blurb: Text;
  /** Degradado de la tarjeta (de → a). */
  from: string;
  to: string;
}

const OPTIONS: Option[] = [
  {
    id: 'history',
    mascot: 'guacamayo',
    title: { es: 'Historia', en: 'History' },
    blurb: { es: 'Clases como una peli, 5000 lugares y la máquina del tiempo.', en: 'Lessons like a movie, 5,000 places and a time machine.' },
    from: '#7c2d12',
    to: '#b45309',
  },
  {
    id: 'quiz',
    mascot: 'lemur',
    title: { es: 'Tests de geografía', en: 'Geography quizzes' },
    blurb: { es: 'Países, capitales y ciudades, del mundo entero a las provincias de España.', en: 'Countries, capitals and cities, from the whole world to Spain’s provinces.' },
    from: '#064e3b',
    to: '#0f766e',
  },
  {
    id: 'globe',
    mascot: 'pinguino',
    title: { es: 'Globo terráqueo', en: 'Globe' },
    blurb: { es: 'Gira el planeta a tu aire y toca cualquier país para ver su ficha.', en: 'Spin the planet freely and tap any country to see its card.' },
    from: '#1e3a8a',
    to: '#0369a1',
  },
];

const UI: Record<string, Text> = {
  hello: { es: '¿Qué te apetece hoy?', en: 'What do you feel like today?' },
  app: { es: 'Geografía e Historia', en: 'Geography & History' },
  lessons: { es: 'clases vistas', en: 'lessons watched' },
  quizzes: { es: 'tests jugados', en: 'quizzes played' },
};

/** Pantalla de inicio: tres caminos grandes, cada uno con su mascota. */
export const HomeMenu: React.FC<{ onPick: (s: Exclude<Screen, 'menu'>) => void }> = ({ onPick }) => {
  const lang = useLang();
  const [chosen, setChosen] = useState<Screen | null>(null);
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
    // Un instante para ver a la mascota celebrar antes de entrar.
    setTimeout(() => onPick(id), 450);
  };

  return (
    <div className="home-menu absolute inset-0 z-[80] flex flex-col overflow-y-auto">
      <div className="home-stars pointer-events-none absolute inset-0" aria-hidden />
      <div className="home-planet pointer-events-none absolute" aria-hidden />

      <header className="relative flex items-center justify-between px-5" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 18px)' }}>
        <p className="text-[11px] font-black uppercase tracking-[0.3em] text-sky-300/90">{tr(UI.app, lang)}</p>
        <button
          onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
          className="rounded-full border border-white/15 bg-slate-950/60 px-3 py-1 text-[11px] font-black text-slate-100 backdrop-blur-md"
          aria-label={lang === 'es' ? 'Cambiar a inglés' : 'Switch to Spanish'}
        >
          {lang === 'es' ? 'ES → EN' : 'EN → ES'}
        </button>
      </header>

      <h1 className="home-rise relative mt-6 px-5 text-[32px] font-black leading-tight text-white">{tr(UI.hello, lang)}</h1>

      <div className="relative mt-6 flex flex-1 flex-col gap-4 px-4" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 20px)' }}>
        {OPTIONS.map((o, i) => (
          <button
            key={o.id}
            onClick={() => pick(o.id)}
            className={`home-card relative flex min-h-[150px] items-center overflow-hidden rounded-[28px] border border-white/10 p-5 pr-2 text-left shadow-[0_18px_40px_rgba(0,0,0,0.45)] transition-transform active:scale-[0.97] ${chosen === o.id ? 'scale-[1.03]' : ''}`}
            style={{ background: `linear-gradient(135deg, ${o.from}, ${o.to})`, animationDelay: `${0.15 + i * 0.12}s` }}
          >
            <span className="home-shine pointer-events-none absolute inset-0" aria-hidden />
            <div className="relative min-w-0 flex-1">
              <h2 className="text-2xl font-black text-white">{tr(o.title, lang)}</h2>
              <p className="mt-1 text-[13px] leading-snug text-white/85">{tr(o.blurb, lang)}</p>
              {extra(o.id) && (
                <span className="mt-2 inline-block rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-bold text-white/90">{extra(o.id)}</span>
              )}
            </div>
            <div className="relative -my-4 shrink-0">
              <Mascot species={o.mascot} state={chosen === o.id ? 'cheer' : 'idle'} size={118} flip />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
