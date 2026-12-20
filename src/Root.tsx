import React, { Suspense, lazy, useState } from 'react';
import App from './App';
import { Section, SectionSwitch } from './components/SectionSwitch';

// Historia se descarga solo la primera vez que se abre, para no pesar en Geografía.
const HistoryMap = lazy(() => import('./components/history/HistoryMap'));

export function Root() {
  const [section, setSection] = useState<Section>('geo');

  return (
    <div className="relative h-full w-full">
      {/* Geografía sigue montada (solo invisible) para no perder la partida en curso. */}
      <div className={section === 'geo' ? 'h-full w-full' : 'invisible absolute inset-0'}>
        <App />
      </div>
      {section === 'history' && (
        <Suspense fallback={null}>
          <HistoryMap />
        </Suspense>
      )}
      <SectionSwitch section={section} onChange={setSection} />
    </div>
  );
}
