import React, { Suspense, lazy, useState } from 'react';
import { Loader2 } from 'lucide-react';
import App from './App';
import { Atlas } from './components/atlas/Atlas';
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
  // Al entrar, el menú con los tres caminos: Historia, retos de geografía y Atlas 3D.
  const [screen, setScreen] = useState<Screen>('menu');
  // Cuenta las entradas en los retos: cada una abre el catálogo si no hay partida en curso.
  const [quizEntries, setQuizEntries] = useState(0);

  const open = (s: Exclude<Screen, 'menu'>) => {
    if (s === 'quiz') setQuizEntries((n) => n + 1);
    setScreen(s);
  };

  return (
    <div className="relative h-full w-full">
      {/* Geografía sigue montada (solo invisible) para no perder la partida en curso. */}
      <div className={screen === 'quiz' ? 'h-full w-full' : 'invisible absolute inset-0'}>
        <App entries={quizEntries} />
      </div>
      {screen === 'history' && (
        <Suspense fallback={<HistoryLoadingFallback />}>
          <HistoryMap />
        </Suspense>
      )}
      {/* El atlas es una sección aparte: tiene su propio globo y no comparte nada con los retos. */}
      {screen === 'globe' && <Atlas />}
      {screen === 'menu' ? <HomeMenu onPick={open} /> : <SectionSwitch onHome={() => setScreen('menu')} />}
    </div>
  );
}
