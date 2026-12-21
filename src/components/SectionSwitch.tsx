import React from 'react';
import { Home } from 'lucide-react';
import { setLang, useLang } from '../lib/i18n';

/** Botones fijos arriba: volver al menú de inicio y cambiar el idioma (ES/EN) de toda la app. */
export const SectionSwitch: React.FC<{ onHome: () => void }> = ({ onHome }) => {
  const lang = useLang();
  return (
    <div
      className="app-top-switch pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center gap-1.5"
      style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 6px)' }}
    >
      <button
        onClick={onHome}
        className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/80 px-4 py-1.5 text-xs font-bold text-slate-100 shadow-lg backdrop-blur-md"
      >
        <Home size={14} /> {lang === 'es' ? 'Inicio' : 'Home'}
      </button>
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
