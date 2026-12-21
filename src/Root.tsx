import React, { Suspense, lazy, useState } from 'react';
import App from './App';
import { HomeMenu, type Screen } from './components/HomeMenu';
import { SectionSwitch } from './components/SectionSwitch';

// Historia se descarga solo la primera vez que se abre, para no pesar en Geografía.
const HistoryMap = lazy(() => import('./components/history/HistoryMap'));

export function Root() {
  // Al entrar, el menú con los tres caminos: Historia, tests de geografía y globo libre.
  const [screen, setScreen] = useState<Screen>('menu');
  // Cada vez que se entra en tests o en el globo, la parte de geografía arranca en ese modo.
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
        <Suspense fallback={null}>
          <HistoryMap />
        </Suspense>
      )}
      {screen === 'menu' ? <HomeMenu onPick={open} /> : <SectionSwitch onHome={() => setScreen('menu')} />}
    </div>
  );
}
