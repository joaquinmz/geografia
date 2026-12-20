import React from 'react';

export type Section = 'geo' | 'history';

interface SectionSwitchProps {
  section: Section;
  onChange: (next: Section) => void;
}

const OPTIONS: { id: Section; label: string }[] = [
  { id: 'geo', label: 'Geografía' },
  { id: 'history', label: 'Historia' },
];

/** Selector fijo arriba para cambiar entre las dos secciones de la app. */
export const SectionSwitch: React.FC<SectionSwitchProps> = ({ section, onChange }) => (
  <div
    className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center"
    style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 6px)' }}
  >
    <div
      role="tablist"
      aria-label="Sección"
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
          {o.label}
        </button>
      ))}
    </div>
  </div>
);
