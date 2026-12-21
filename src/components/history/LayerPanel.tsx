import React from 'react';
import { Layers, X } from 'lucide-react';
import { CATEGORY_META } from './icons';
import { useLang } from '../../lib/i18n';

interface LayerPanelProps {
  open: boolean;
  onToggleOpen: () => void;
  active: string[];
  counts: Record<string, number>;
  onToggle: (cat: string) => void;
}

/** Botón «Capas» y lista de categorías que se encienden y apagan. */
export const LayerPanel: React.FC<LayerPanelProps> = ({ open, onToggleOpen, active, counts, onToggle }) => {
  const lang = useLang();
  return (
    <div className="absolute right-3 z-20" style={{ top: 'calc(env(safe-area-inset-top, 0px) + 52px)' }}>
      <button
        onClick={onToggleOpen}
        aria-expanded={open}
        className="ml-auto flex items-center gap-1.5 rounded-full border border-white/15 bg-surface-base/90 px-3.5 py-2 text-xs font-semibold text-slate-100 shadow-lg backdrop-blur-md transition hover:bg-surface-raised"
      >
        {open ? <X size={14} aria-hidden="true" /> : <Layers size={14} aria-hidden="true" />}{' '}
        {lang === 'es' ? 'Capas' : 'Layers'}
      </button>
      {open && (
        <ul className="mt-2 w-64 space-y-1 rounded-2xl border border-white/15 bg-surface-raised/95 p-2 shadow-2xl backdrop-blur-md">
          {Object.entries(CATEGORY_META).map(([cat, meta]) => {
            const on = active.includes(cat);
            return (
              <li key={cat}>
                <button
                  onClick={() => onToggle(cat)}
                  aria-pressed={on}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                    on ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border-2"
                    style={{ borderColor: meta.color, background: on ? meta.color : 'transparent' }}
                  />
                  <span className="flex-1 leading-tight">{lang === 'es' ? meta.label : meta.labelEn}</span>
                  <span className="text-xs text-slate-400 tabular-nums">{counts[cat] ?? 0}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
