import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GlobePinItem, GlobeView } from './components/GlobeView';
import { QuizCatalog } from './components/QuizCatalog';
import { QuizHUD } from './components/QuizHUD';
import { SummaryModal } from './components/SummaryModal';
import { CountryInfoCard } from './components/CountryInfoCard';
import { CustomQuizModal } from './components/CustomQuizModal';
import { CloudSyncModal } from './components/CloudSyncModal';
import { REGION_PRESETS } from './data/regions';
import { COUNTRIES_BY_ID } from './data/countries';
import { CITIES_BY_ID } from './data/cities';
import {
  getCitiesForRegion,
  getCountriesForRegion,
  shuffleArray,
} from './lib/geoUtils';
import {
  deleteCustomQuiz,
  loadCustomQuizzes,
  loadLocalScores,
  recordScore,
  saveCustomQuiz,
} from './lib/storage';
import { isSupabaseConfigured } from './lib/supabase';
import { playCorrectSound, playVictorySound, playWrongSound } from './lib/sound';
import {
  City,
  Country,
  CustomQuiz,
  ItemOutcome,
  PlayableQuizMode,
  QuizMode,
  QuizScoreRecord,
  RegionPreset,
} from './types/geo';

interface FeedbackToast {
  id: number;
  text: string;
  kind: 'ok' | 'wrong' | 'info';
}

interface DiscoveredLabel {
  id: string;
  label: string;
  coords: [number, number];
  outcome: ItemOutcome;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DEFAULT_REGION =
  REGION_PRESETS.find((r) => r.id === 'asia-este') || REGION_PRESETS[0];

export function App() {
  // Región activa y modo actual
  const [activeRegion, setActiveRegion] = useState<RegionPreset>(DEFAULT_REGION);
  const [activeCustomQuiz, setActiveCustomQuiz] = useState<CustomQuiz | null>(null);
  const [mode, setMode] = useState<QuizMode>('countries');

  // UI overlays
  const [catalogOpen, setCatalogOpen] = useState(true);
  const [customBuilderOpen, setCustomBuilderOpen] = useState(false);
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showHintInfo, setShowHintInfo] = useState(true);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallApp = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  // Persistencia
  const [scores, setScores] = useState<QuizScoreRecord[]>(() => loadLocalScores());
  const [customQuizzes, setCustomQuizzes] = useState<CustomQuiz[]>(() =>
    loadCustomQuizzes()
  );

  // Estado del Quiz
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<Record<string, ItemOutcome>>({});
  const [attemptsOnCurrent, setAttemptsOnCurrent] = useState(0);
  const [totalClicks, setTotalClicks] = useState(0);
  const [correctClicks, setCorrectClicks] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);
  const [finalDurationMs, setFinalDurationMs] = useState(0);
  const [finalScorePct, setFinalScorePct] = useState(100);

  // Feedback visual sobre el globo
  const [revealedTargetCoords, setRevealedTargetCoords] = useState<[number, number] | null>(null);
  const [revealedTargetLabel, setRevealedTargetLabel] = useState<string | null>(null);
  const [wrongFlashCountryId, setWrongFlashCountryId] = useState<string | null>(null);
  const [discoveredLabels, setDiscoveredLabels] = useState<DiscoveredLabel[]>([]);
  const [toast, setToast] = useState<FeedbackToast | null>(null);
  const [selectedExploreCountry, setSelectedExploreCountry] = useState<Country | null>(null);

  // Cámara del globo
  const [cameraTarget, setCameraTarget] = useState<{
    center: [number, number];
    zoom: number;
    seq: number;
  }>({
    center: DEFAULT_REGION.camera.center,
    zoom: DEFAULT_REGION.camera.zoom,
    seq: 1,
  });

  const flashTimeoutRef = useRef<number | null>(null);

  // Países y ciudades activos para la región o quiz personalizado
  const activeCountries = useMemo(
    () => getCountriesForRegion(activeRegion, activeCustomQuiz?.countryIds),
    [activeRegion, activeCustomQuiz]
  );

  const activeCities = useMemo(
    () => getCitiesForRegion(activeRegion, activeCustomQuiz?.countryIds),
    [activeRegion, activeCustomQuiz]
  );

  const activeCountryIds = useMemo(
    () => activeCountries.map((c) => c.id),
    [activeCountries]
  );

  const activeCityMap = useMemo<Record<string, City>>(
    () => Object.fromEntries(activeCities.map((c) => [c.id, c])),
    [activeCities]
  );

  // Helper de notificación breve
  const showToast = useCallback((text: string, kind: 'ok' | 'wrong' | 'info') => {
    setToast({ id: Date.now() + Math.random(), text, kind });
  }, []);

  // Calcular cámara promedio para un quiz personalizado
  const computeCameraForCountries = useCallback((countries: Country[]) => {
    if (countries.length === 0) return { center: [12, 20] as [number, number], zoom: 1.5 };
    const avgLng = countries.reduce((acc, c) => acc + c.center[0], 0) / countries.length;
    const avgLat = countries.reduce((acc, c) => acc + c.center[1], 0) / countries.length;
    const zoom = countries.length <= 6 ? 3.4 : countries.length <= 20 ? 2.6 : 1.7;
    return { center: [avgLng, avgLat] as [number, number], zoom };
  }, []);

  // Iniciar o reiniciar sesión de quiz
  const startSession = useCallback(
    (
      region: RegionPreset,
      nextMode: QuizMode,
      customQuiz: CustomQuiz | null = null,
      onlyIds?: string[]
    ) => {
      setActiveRegion(region);
      setActiveCustomQuiz(customQuiz);
      setMode(nextMode);
      setCatalogOpen(false);
      setQuizFinished(false);
      setSelectedExploreCountry(null);
      setRevealedTargetCoords(null);
      setRevealedTargetLabel(null);
      setWrongFlashCountryId(null);
      setDiscoveredLabels([]);
      setAttemptsOnCurrent(0);
      setTotalClicks(0);
      setCorrectClicks(0);
      setElapsedMs(0);
      setIsNewBest(false);

      const countries = getCountriesForRegion(region, customQuiz?.countryIds);
      const cities = getCitiesForRegion(region, customQuiz?.countryIds);

      const cam = customQuiz ? computeCameraForCountries(countries) : region.camera;
      setCameraTarget((prev) => ({ center: cam.center, zoom: cam.zoom, seq: prev.seq + 1 }));

      if (nextMode === 'explore') {
        setQueueIds([]);
        setOutcomes({});
        setStartedAt(null);
        return;
      }

      const poolIds =
        onlyIds && onlyIds.length > 0
          ? onlyIds
          : nextMode === 'cities'
          ? cities.map((c) => c.id)
          : countries.map((c) => c.id);

      const shuffled = shuffleArray(poolIds);
      const initOutcomes: Record<string, ItemOutcome> = {};
      shuffled.forEach((id) => {
        initOutcomes[id] = 'pending';
      });

      setQueueIds(shuffled);
      setCurrentIndex(0);
      setOutcomes(initOutcomes);
      setStartedAt(Date.now());
    },
    [computeCameraForCountries]
  );

  // Temporizador en vivo mientras el quiz está activo
  useEffect(() => {
    if (mode === 'explore' || !startedAt || quizFinished || catalogOpen) return;
    const interval = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 250);
    return () => window.clearInterval(interval);
  }, [mode, startedAt, quizFinished, catalogOpen]);

  // Objetivo actual
  const currentTargetId =
    mode !== 'explore' && !quizFinished && currentIndex < queueIds.length
      ? queueIds[currentIndex]
      : null;

  const currentTargetInfo = useMemo(() => {
    if (!currentTargetId) return null;
    if (mode === 'cities') {
      const city = activeCityMap[currentTargetId] || CITIES_BY_ID[currentTargetId];
      if (!city) return null;
      return {
        id: city.id,
        title: city.name,
        subtitle: city.countryName,
        iso2: city.iso2,
        coords: city.coords,
      };
    }
    const country = COUNTRIES_BY_ID[currentTargetId];
    if (!country) return null;
    if (mode === 'capitals') {
      return {
        id: country.id,
        title: country.capital,
        subtitle: country.name,
        iso2: country.iso2,
        coords: country.capitalCoords,
      };
    }
    return {
      id: country.id,
      title: country.name,
      subtitle: null as string | null,
      iso2: country.iso2,
      coords: country.center,
    };
  }, [currentTargetId, mode, activeCityMap]);

  // Finalizar quiz y guardar puntuación
  const finishQuiz = useCallback(
    async (
      finalOutcomes: Record<string, ItemOutcome>,
      nextCorrectClicks: number,
      nextTotalClicks: number
    ) => {
      const duration = startedAt ? Date.now() - startedAt : elapsedMs;
      const pct =
        nextTotalClicks > 0
          ? Math.round((nextCorrectClicks / nextTotalClicks) * 1000) / 10
          : 100;
      const firstTryCount = Object.values(finalOutcomes).filter((v) => v === 'first').length;
      const mistakesCount = Math.max(0, nextTotalClicks - nextCorrectClicks);

      setFinalDurationMs(duration);
      setFinalScorePct(pct);
      setQuizFinished(true);
      playVictorySound(soundEnabled);

      if (mode !== 'explore') {
        const res = await recordScore({
          regionId: activeCustomQuiz ? activeCustomQuiz.id : activeRegion.id,
          mode: mode as PlayableQuizMode,
          scorePercent: pct,
          durationMs: duration,
          totalItems: queueIds.length,
          firstTryCount,
          mistakesCount,
        });
        setScores(res.scores);
        setIsNewBest(res.isNewBest);
      }
    },
    [startedAt, elapsedMs, soundEnabled, mode, activeCustomQuiz, activeRegion.id, queueIds.length]
  );

  // Evaluar respuesta (país o pin clicado)
  const evaluateGuess = useCallback(
    (clickedId: string) => {
      if (mode === 'explore' || quizFinished || !currentTargetId || !currentTargetInfo) return;

      // Si ya fue resuelto, ignoramos el clic para no penalizar al usuario
      if (outcomes[clickedId] && outcomes[clickedId] !== 'pending') {
        const label =
          mode === 'cities'
            ? (activeCityMap[clickedId] || CITIES_BY_ID[clickedId])?.name
            : COUNTRIES_BY_ID[clickedId]?.name;
        if (label) showToast(`Ya encontraste ${label}`, 'info');
        return;
      }

      const nextTotalClicks = totalClicks + 1;
      setTotalClicks(nextTotalClicks);

      if (clickedId === currentTargetId) {
        // ¡Acierto!
        const outcome: ItemOutcome =
          attemptsOnCurrent === 0
            ? 'first'
            : attemptsOnCurrent === 1
            ? 'second'
            : attemptsOnCurrent === 2
            ? 'third'
            : 'failed';

        const nextOutcomes = { ...outcomes, [currentTargetId]: outcome };
        const nextCorrectClicks = correctClicks + 1;

        setOutcomes(nextOutcomes);
        setCorrectClicks(nextCorrectClicks);
        setAttemptsOnCurrent(0);
        setRevealedTargetCoords(null);
        setRevealedTargetLabel(null);
        setWrongFlashCountryId(null);

        setDiscoveredLabels((prev) => [
          ...prev,
          {
            id: currentTargetId,
            label: currentTargetInfo.title,
            coords: currentTargetInfo.coords,
            outcome,
          },
        ]);

        playCorrectSound(soundEnabled);
        showToast(`✓ ${currentTargetInfo.title}`, 'ok');

        const nextIdx = currentIndex + 1;
        if (nextIdx >= queueIds.length) {
          finishQuiz(nextOutcomes, nextCorrectClicks, nextTotalClicks);
        } else {
          setCurrentIndex(nextIdx);
        }
      } else {
        // Error: mostramos qué tocó el usuario (estilo Seterra) y tras 3 fallos revelamos el objetivo
        playWrongSound(soundEnabled);
        const nextAttempts = attemptsOnCurrent + 1;
        setAttemptsOnCurrent(nextAttempts);

        if (mode !== 'cities') {
          setWrongFlashCountryId(clickedId);
          if (flashTimeoutRef.current) window.clearTimeout(flashTimeoutRef.current);
          flashTimeoutRef.current = window.setTimeout(() => {
            setWrongFlashCountryId(null);
          }, 420);
        }

        let clickedLabel = 'otro lugar';
        if (mode === 'cities') {
          const c = activeCityMap[clickedId] || CITIES_BY_ID[clickedId];
          if (c) clickedLabel = `${c.name} (${c.countryName})`;
        } else {
          const c = COUNTRIES_BY_ID[clickedId];
          if (c) {
            clickedLabel = mode === 'capitals' ? `${c.capital} (${c.name})` : c.name;
          }
        }

        showToast(`✗ Eso es ${clickedLabel}`, 'wrong');

        if (nextAttempts >= 3) {
          setRevealedTargetCoords(currentTargetInfo.coords);
          setRevealedTargetLabel(currentTargetInfo.title);
        }
      }
    },
    [
      mode,
      quizFinished,
      currentTargetId,
      currentTargetInfo,
      outcomes,
      activeCityMap,
      totalClicks,
      attemptsOnCurrent,
      correctClicks,
      soundEnabled,
      showToast,
      currentIndex,
      queueIds.length,
      finishQuiz,
    ]
  );

  // Handlers del globo
  const handleCountryClick = useCallback(
    (countryId: string) => {
      if (mode === 'explore') {
        const c = COUNTRIES_BY_ID[countryId];
        if (c) {
          setSelectedExploreCountry(c);
          setCameraTarget((prev) => ({
            center: c.center,
            zoom: Math.max(3.2, Math.min(5.2, prev.zoom)),
            seq: prev.seq + 1,
          }));
        }
        return;
      }
      if (mode === 'countries' || mode === 'capitals') {
        evaluateGuess(countryId);
      }
    },
    [mode, evaluateGuess]
  );

  const handlePinClick = useCallback(
    (pinId: string) => {
      if (mode === 'explore') {
        const c = COUNTRIES_BY_ID[pinId];
        if (c) setSelectedExploreCountry(c);
        return;
      }
      evaluateGuess(pinId);
    },
    [mode, evaluateGuess]
  );

  // Botón de pista manual
  const handleRevealHint = useCallback(() => {
    if (!currentTargetInfo) return;
    setAttemptsOnCurrent((prev) => Math.max(prev, 3));
    setRevealedTargetCoords(currentTargetInfo.coords);
    setRevealedTargetLabel(currentTargetInfo.title);
    showToast(`Ubicación de ${currentTargetInfo.title}`, 'info');
  }, [currentTargetInfo, showToast]);

  // Pines que renderizamos sobre el globo según el modo
  const pinItems = useMemo<GlobePinItem[]>(() => {
    if (mode === 'cities') {
      return activeCities.map((city) => ({
        id: city.id,
        label: city.name,
        coords: city.coords,
        outcome: outcomes[city.id] || 'pending',
      }));
    }
    if (mode === 'capitals') {
      return activeCountries.map((country) => ({
        id: country.id,
        label: country.capital,
        coords: country.capitalCoords,
        outcome: outcomes[country.id] || 'pending',
      }));
    }
    if (mode === 'countries') {
      // Pines clicables para microestados / islas pequeñas en modo Países
      return activeCountries
        .filter((c) => c.isMicrostate)
        .map((country) => ({
          id: country.id,
          label: country.name,
          coords: country.center,
          outcome: outcomes[country.id] || 'pending',
        }));
    }
    return [];
  }, [mode, activeCities, activeCountries, outcomes]);

  const completedCount = useMemo(
    () => Object.values(outcomes).filter((v) => v !== 'pending').length,
    [outcomes]
  );

  const accuracyPercent = useMemo(() => {
    if (totalClicks === 0) return 100;
    return Math.round((correctClicks / totalClicks) * 100);
  }, [correctClicks, totalClicks]);

  const failedIds = useMemo(
    () =>
      Object.entries(outcomes)
        .filter(([, outcome]) => outcome === 'failed' || outcome === 'third')
        .map(([id]) => id),
    [outcomes]
  );

  const activeRegionLabel = activeCustomQuiz ? activeCustomQuiz.title : activeRegion.shortName;

  const handlePlaySubregionFromAtlas = (subregionId: string) => {
    const preset = REGION_PRESETS.find((r) => r.subregion === subregionId) || REGION_PRESETS[0];
    startSession(preset, 'countries', null);
  };

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      {/* Globo 3D interactivo a pantalla completa */}
      <GlobeView
        mode={mode}
        activeCountryIds={activeCountryIds}
        countryOutcomes={outcomes}
        pinItems={pinItems}
        revealedTargetCoords={revealedTargetCoords}
        revealedTargetLabel={revealedTargetLabel}
        selectedExploreCountry={selectedExploreCountry}
        cameraTarget={cameraTarget}
        wrongFlashCountryId={wrongFlashCountryId}
        discoveredLabels={discoveredLabels}
        onCountryClick={handleCountryClick}
        onPinClick={handlePinClick}
      />

      {/* HUD superior + tarjeta de objetivo */}
      <QuizHUD
        regionName={activeRegionLabel}
        mode={mode}
        targetTitle={currentTargetInfo?.title ?? null}
        targetSubtitle={currentTargetInfo?.subtitle ?? null}
        targetIso2={currentTargetInfo?.iso2 ?? null}
        completedCount={completedCount}
        totalCount={queueIds.length}
        accuracyPercent={accuracyPercent}
        elapsedMs={elapsedMs}
        attemptsOnCurrent={attemptsOnCurrent}
        soundEnabled={soundEnabled}
        showHintInfo={showHintInfo}
        isSupabaseConnected={isSupabaseConfigured}
        canInstallApp={Boolean(installPrompt)}
        onInstallApp={handleInstallApp}
        onToggleSound={() => setSoundEnabled((v) => !v)}
        onToggleHintInfo={() => setShowHintInfo((v) => !v)}
        onOpenCatalog={() => setCatalogOpen(true)}
        onRestart={() => startSession(activeRegion, mode, activeCustomQuiz)}
        onRevealHint={handleRevealHint}
        onOpenCloud={() => setCloudModalOpen(true)}
      />

      {/* Toast flotante de acierto / fallo ("Eso es Francia") */}
      {toast && (
        <div
          key={toast.id}
          className={`feedback-pill pointer-events-none fixed left-1/2 top-40 z-30 rounded-full px-4 py-1.5 text-xs font-bold shadow-xl backdrop-blur-md border ${
            toast.kind === 'ok'
              ? 'border-emerald-400/50 bg-emerald-950/90 text-emerald-200'
              : toast.kind === 'wrong'
              ? 'border-rose-400/50 bg-rose-950/90 text-rose-200'
              : 'border-sky-400/50 bg-slate-900/90 text-sky-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Tarjeta de Atlas estilo StudyGe (Modo Explorar) */}
      {mode === 'explore' && (
        <CountryInfoCard
          country={selectedExploreCountry}
          onClose={() => setSelectedExploreCountry(null)}
          onPlaySubregion={handlePlaySubregionFromAtlas}
        />
      )}

      {/* Catálogo principal de Quizzes por Continente / Subregión */}
      <QuizCatalog
        isOpen={catalogOpen}
        onClose={() => {
          setCatalogOpen(false);
          if (mode !== 'explore' && queueIds.length === 0) {
            startSession(activeRegion, mode, activeCustomQuiz);
          }
        }}
        selectedMode={mode}
        onModeChange={(nextMode) => setMode(nextMode)}
        activeRegionId={activeCustomQuiz ? activeCustomQuiz.id : activeRegion.id}
        scores={scores}
        customQuizzes={customQuizzes}
        onStartRegion={(preset, chosenMode) => startSession(preset, chosenMode, null)}
        onStartCustomQuiz={(cq) => startSession(REGION_PRESETS[0], cq.mode, cq)}
        onDeleteCustomQuiz={(id) => setCustomQuizzes(deleteCustomQuiz(id))}
        onOpenCustomBuilder={() => setCustomBuilderOpen(true)}
      />

      {/* Creador de Quizzes Personalizados */}
      <CustomQuizModal
        isOpen={customBuilderOpen}
        onClose={() => setCustomBuilderOpen(false)}
        onSaveAndPlay={(draft) => {
          const updated = saveCustomQuiz(draft);
          setCustomQuizzes(updated);
          setCustomBuilderOpen(false);
          startSession(REGION_PRESETS[0], draft.mode, updated[0]);
        }}
      />

      {/* Resumen final al terminar un quiz */}
      {mode !== 'explore' && (
        <SummaryModal
          isOpen={quizFinished}
          regionName={activeRegionLabel}
          mode={mode as PlayableQuizMode}
          scorePercent={finalScorePct}
          durationMs={finalDurationMs}
          outcomes={outcomes}
          isNewBest={isNewBest}
          failedIds={failedIds}
          onReplay={() => startSession(activeRegion, mode, activeCustomQuiz)}
          onReviewMistakes={() =>
            startSession(activeRegion, mode, activeCustomQuiz, failedIds)
          }
          onOpenCatalog={() => {
            setQuizFinished(false);
            setCatalogOpen(true);
          }}
        />
      )}

      {/* Modal de progreso local + Supabase */}
      <CloudSyncModal
        isOpen={cloudModalOpen}
        onClose={() => setCloudModalOpen(false)}
        scores={scores}
      />
    </div>
  );
}

export default App;
