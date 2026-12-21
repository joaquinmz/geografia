import React, { Suspense, lazy, useState } from 'react';
import { Loader2 } from 'lucide-react';
import App from './App';
import { HomeMenu, type Screen } from './components/HomeMenu';
import { SectionSwitch } from './components/SectionSwitch';
import { useLang } from './lib/i18n';

// Historia se descarga solo la primera vez que se abre, para no pesar en Geografía.
const HistoryMap = lazy(() => import('./components/history/HistoryMap'));

function HistoryLoadingFallback() {
  const lang = useLang();
  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface-base text-slate-200"
    >
      <Loader2 className="h-7 w-7 animate-spin text-amber-400" aria-hidden="true" />
      <p className="text-sm font-medium text-slate-300">
        {lang === 'es' ? 'Cargando atlas de Historia…' : 'Loading History atlas…'}
      </p>
    </div>
  );
}

export function Root() {
  // Al entrar, el menú con los tres caminos: Historia, retos de geografía y globo libre.
  const [screen, setScreen] = useState<Screen>('menu');
  // Cada vez que se entra en retos o en el globo, la parte de geografía arranca en ese modo.
  const [launch, setLaunch] = useState<{ kind: 'quiz' | 'globe'; seq: number } | null>(null);
  const geo = screen === 'quiz' || screen === 'globe';

  const open = (s: Exclude<Screen, 'menu'>) => {
    if (s === 'quiz' || s === 'globe') setLaunch((l) => ({ kind: s, seq: (l?.seq ?? 0) + 1 }));
    setScreen(s);
  };

  return (
    <div className="relative h-full w-full">
      {/* Geografía sigue montada (solo invisible) para no perder la partida en curso. */}
      <div className={geo ? 'h-full w-full' : 'invisible absolute inset-0'}>
        <App launch={launch} />
      </div>
      {screen === 'history' && (
        <Suspense fallback={<HistoryLoadingFallback />}>
          <HistoryMap />
        </Suspense>
      )}
      {screen === 'menu' ? <HomeMenu onPick={open} /> : <SectionSwitch onHome={() => setScreen('menu')} />}
    </div>
  );
}
