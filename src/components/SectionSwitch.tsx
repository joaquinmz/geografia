import React from 'react';
import { setLang, tr, useLang, type Text } from '../lib/i18n';

export type Section = 'geo' | 'history';

interface SectionSwitchProps {
  section: Section;
  onChange: (next: Section) => void;
}

const OPTIONS: { id: Section; label: Text }[] = [
  { id: 'geo', label: { es: 'Geografía', en: 'Geography' } },
  { id: 'history', label: { es: 'Historia', en: 'History' } },
];

/** Selector fijo arriba para cambiar entre las dos secciones de la app, y el idioma (ES/EN) de toda la app. */
export const SectionSwitch: React.FC<SectionSwitchProps> = ({ section, onChange }) => {
  const lang = useLang();
  return (
    <div
      className="app-top-switch pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center gap-1.5"
      style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 6px)' }}
    >
      <div
        role="tablist"
        aria-label={lang === 'es' ? 'Sección' : 'Section'}
        className="pointer-events-auto flex rounded-full border border-white/15 bg-slate-950/80 p-0.5 text-xs font-bold shadow-lg backdrop-blur-md"
      >
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            role="tab"
            aria-selected={section === o.id}
            onClick={() => onChange(o.id)}
            className={`rounded-full px-4 py-1.5 transition-colors ${
              section === o.id ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            {tr(o.label, lang)}
          </button>
        ))}
      </div>
      <button
        onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
        className="pointer-events-auto rounded-full border border-white/15 bg-slate-950/80 px-2.5 text-[11px] font-black text-slate-100 shadow-lg backdrop-blur-md"
        aria-label={lang === 'es' ? 'Cambiar a inglés' : 'Switch to Spanish'}
        title={lang === 'es' ? 'Cambiar a inglés' : 'Switch to Spanish'}
      >
        {lang === 'es' ? 'ES' : 'EN'}
      </button>
    </div>
  );
};
