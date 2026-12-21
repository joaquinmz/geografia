import React, { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { tr, useLang } from '../../../lib/i18n';
import { Mascot, type MascotSpecies, type MascotState } from './Mascot';
import { MASCOT_PROFILES, pickTapLine, profileOf } from './mascotVoice';
import { sfx } from './sfx';

interface MascotCoachProps {
  species: MascotSpecies;
  onChangeSpecies?: (next: MascotSpecies) => void;
  state?: MascotState;
  message: string;
  size?: number;
  allowPicker?: boolean;
  compact?: boolean;
  soundEnabled?: boolean;
}

/**
 * Compañero interactivo con bocadillo vivo: reacciona al toque, saluda y
 * permite cambiar entre las 8 mascotas con un clic.
 */
export const MascotCoach: React.FC<MascotCoachProps> = ({
  species,
  onChangeSpecies,
  state = 'idle',
  message,
  size = 86,
  allowPicker = true,
  compact = false,
  soundEnabled = true,
}) => {
  const lang = useLang();
  const [tapCount, setTapCount] = useState(0);
  const [tapBurst, setTapBurst] = useState(false);
  const [tapLine, setTapLine] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const profile = profileOf(species);

  useEffect(() => {
    if (!tapBurst) return;
    const t = window.setTimeout(() => setTapBurst(false), 1800);
    return () => window.clearTimeout(t);
  }, [tapBurst, tapCount]);

  useEffect(() => {
    if (!tapLine) return;
    const t = window.setTimeout(() => setTapLine(null), 4200);
    return () => window.clearTimeout(t);
  }, [tapLine, tapCount]);

  const handleTap = () => {
    if (soundEnabled) sfx.chirp();
    const next = tapCount + 1;
    setTapCount(next);
    setTapBurst(true);
    setTapLine(pickTapLine(next - 1, lang));
  };

  const activeState: MascotState = tapBurst ? (tapCount % 2 === 0 ? 'cheer' : 'wave') : state;
  const shownMessage = tapLine ?? message;

  return (
    <div className="relative">
      <div className={`flex items-center ${compact ? 'gap-2.5' : 'gap-3.5'}`}>
        <button
          type="button"
          onClick={handleTap}
          className="group relative shrink-0 rounded-2xl p-0.5 transition-transform active:scale-95"
          aria-label={
            lang === 'es'
              ? `Saludar a ${profile.name}`
              : `Say hi to ${profile.name}`
          }
          title={lang === 'es' ? `Toca a ${profile.name}` : `Tap ${profile.name}`}
        >
          <Mascot species={species} state={activeState} size={size} />
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/15 bg-surface-base/95 px-2 py-0.5 text-xs font-semibold text-amber-300 shadow">
            {profile.name}
          </span>
        </button>

        {/* Bocadillo vivo con cola */}
        <div className="relative min-w-0 flex-1 rounded-2xl border border-white/15 bg-surface-base/90 px-3.5 py-2.5 shadow-lg">
          <span
            aria-hidden="true"
            className="absolute -left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 rotate-45 border-b border-l border-white/15 bg-surface-base/90"
          />
          <p className={`${compact ? 'text-xs' : 'text-sm'} leading-snug text-slate-100`}>
            {shownMessage}
          </p>
          {allowPicker && onChangeSpecies && (
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-amber-300 transition hover:text-amber-200"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              {lang === 'es' ? 'Cambiar compañero' : 'Change companion'}
            </button>
          )}
        </div>
      </div>

      {/* Selector visual de las 8 mascotas */}
      {pickerOpen && onChangeSpecies && (
        <div
          role="dialog"
          aria-label={lang === 'es' ? 'Elegir compañero' : 'Choose companion'}
          className="story-fade-up mt-3 rounded-2xl border border-white/15 bg-surface-raised p-3 shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              {lang === 'es' ? 'Elige tu compañero de viaje' : 'Choose your companion'}
            </p>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              aria-label={lang === 'es' ? 'Cerrar selector' : 'Close picker'}
              className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {MASCOT_PROFILES.map((m) => {
              const selected = m.id === species;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    if (soundEnabled) sfx.chirp();
                    onChangeSpecies(m.id);
                    setTapBurst(true);
                    setTapLine(tr(m.greeting, lang));
                    setPickerOpen(false);
                  }}
                  aria-pressed={selected}
                  className={`flex flex-col items-center rounded-xl border p-2 text-center transition ${
                    selected
                      ? 'border-amber-400 bg-amber-500/15 text-white'
                      : 'border-white/10 bg-surface-base/65 text-slate-300 hover:border-white/25 hover:bg-surface-subtle'
                  }`}
                >
                  <Mascot species={m.id} state={selected ? 'cheer' : 'idle'} size={52} />
                  <span className="mt-1 text-xs font-semibold text-white">{m.name}</span>
                  <span className="line-clamp-1 text-[11px] text-slate-400">
                    {tr(m.role, lang)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
