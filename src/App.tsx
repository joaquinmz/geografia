import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { GlobePinItem, GlobeView } from './components/GlobeView';
import { QuizCatalog } from './components/QuizCatalog';
import { QuizHUD } from './components/QuizHUD';
import { SummaryModal } from './components/SummaryModal';
import { CountryInfoCard } from './components/CountryInfoCard';
import { CustomQuizModal } from './components/CustomQuizModal';
import { CloudSyncModal } from './components/CloudSyncModal';
import { REGION_PRESETS, regionName } from './data/regions';
import { L, countryName, useLang } from './lib/i18n';
import { COUNTRIES_BY_ID } from './data/countries';
import { CITIES_BY_ID } from './data/cities';
import { SPAIN_CITIES_BY_ID, SPAIN_SUBDIVISIONS_BY_ID } from './data/spain';
import {
  getCitiesForRegion,
  getCountriesForRegion,
  getSpainSubdivisionsForRegion,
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
  RegionScope,
  SpainSubdivision,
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
  REGION_PRESETS.find((r) => r.id === 'es-ccaa') || REGION_PRESETS[0];

interface AppProps {
  /** Desde el menú de inicio: abrir los tests (catálogo) o el globo libre. */
  launch?: { kind: 'quiz' | 'globe'; seq: number } | null;
}

export function App({ launch }: AppProps = {}) {
  const lang = useLang();
  const [activeRegion, setActiveRegion] = useState<RegionPreset>(DEFAULT_REGION);
  const [activeCustomQuiz, setActiveCustomQuiz] = useState<CustomQuiz | null>(null);
  const [mode, setMode] = useState<QuizMode>('countries');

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

  // Botón atrás del móvil / navegador vuelve al menú en lugar de cerrar la app
  useEffect(() => {
    if (!catalogOpen && window.history.state?.view !== 'map') {
      window.history.pushState({ view: 'map' }, '');
    }
  }, [catalogOpen]);

  useEffect(() => {
    const onPopState = () => {
      setCatalogOpen(true);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleInstallApp = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  const [scores, setScores] = useState<QuizScoreRecord[]>(() => loadLocalScores());
  const [customQuizzes, setCustomQuizzes] = useState<CustomQuiz[]>(() =>
    loadCustomQuizzes()
  );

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

  const [revealedTargetCoords, setRevealedTargetCoords] = useState<[number, number] | null>(null);
  const [revealedTargetLabel, setRevealedTargetLabel] = useState<string | null>(null);
  const [wrongFlashId, setWrongFlashId] = useState<string | null>(null);
  const [discoveredLabels, setDiscoveredLabels] = useState<DiscoveredLabel[]>([]);
  const [toast, setToast] = useState<FeedbackToast | null>(null);
  const [selectedExploreCountry, setSelectedExploreCountry] = useState<Country | null>(null);
  const [selectedExploreSubdivision, setSelectedExploreSubdivision] =
    useState<SpainSubdivision | null>(null);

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

  const regionScope: RegionScope = activeCustomQuiz
    ? 'world'
    : activeRegion.scope || 'world';

  const activeCountries = useMemo(
    () => getCountriesForRegion(activeRegion, activeCustomQuiz?.countryIds),
    [activeRegion, activeCustomQuiz]
  );

  const activeSubdivisions = useMemo(
    () => (activeCustomQuiz ? [] : getSpainSubdivisionsForRegion(activeRegion)),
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

  const activeSubdivisionIds = useMemo(
    () => activeSubdivisions.map((s) => s.id),
    [activeSubdivisions]
  );

  const activeCityMap = useMemo<Record<string, City>>(
    () => Object.fromEntries(activeCities.map((c) => [c.id, c])),
    [activeCities]
  );

  const showToast = useCallback((text: string, kind: 'ok' | 'wrong' | 'info') => {
    setToast({ id: Date.now() + Math.random(), text, kind });
  }, []);

  const computeCameraForCountries = useCallback((countries: Country[]) => {
    if (countries.length === 0) return { center: [12, 20] as [number, number], zoom: 1.5 };
    const avgLng = countries.reduce((acc, c) => acc + c.center[0], 0) / countries.length;
    const avgLat = countries.reduce((acc, c) => acc + c.center[1], 0) / countries.length;
    const zoom = countries.length <= 6 ? 3.4 : countries.length <= 20 ? 2.6 : 1.7;
    return { center: [avgLng, avgLat] as [number, number], zoom };
  }, []);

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
      setSelectedExploreSubdivision(null);
      setRevealedTargetCoords(null);
      setRevealedTargetLabel(null);
      setWrongFlashId(null);
      setDiscoveredLabels([]);
      setAttemptsOnCurrent(0);
      setTotalClicks(0);
      setCorrectClicks(0);
      setElapsedMs(0);
      setIsNewBest(false);

      const countries = getCountriesForRegion(region, customQuiz?.countryIds);
      const subdivisions = customQuiz ? [] : getSpainSubdivisionsForRegion(region);
      const cities = getCitiesForRegion(region, customQuiz?.countryIds);
      const nextScope: RegionScope = customQuiz ? 'world' : region.scope || 'world';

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
          : nextScope !== 'world'
          ? subdivisions.map((s) => s.id)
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

  useEffect(() => {
    if (!launch) return;
    if (launch.kind === 'globe') startSession(REGION_PRESETS.find((r) => r.id === 'world') || REGION_PRESETS[0], 'explore');
    else if (mode === 'explore' || quizFinished || queueIds.length === 0) setCatalogOpen(true);
    // Solo al pulsar en el menú (cambia seq), no cuando cambia la partida.
  }, [launch?.seq]);

  useEffect(() => {
    if (mode === 'explore' || !startedAt || quizFinished || catalogOpen) return;
    const interval = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 250);
    return () => window.clearInterval(interval);
  }, [mode, startedAt, quizFinished, catalogOpen]);

  const currentTargetId =
    mode !== 'explore' && !quizFinished && currentIndex < queueIds.length
      ? queueIds[currentIndex]
      : null;

  const currentTargetInfo = useMemo(() => {
    if (!currentTargetId) return null;

    if (mode === 'cities') {
      const city =
        activeCityMap[currentTargetId] ||
        SPAIN_CITIES_BY_ID[currentTargetId] ||
        CITIES_BY_ID[currentTargetId];
      if (!city) return null;
      return {
        id: city.id,
        title: city.name,
        subtitle: countryName(city.countryName, city.iso2),
        iso2: city.iso2,
        coords: city.coords,
      };
    }

    if (regionScope !== 'world') {
      const sub = SPAIN_SUBDIVISIONS_BY_ID[currentTargetId];
      if (!sub) return null;
      if (mode === 'capitals') {
        return {
          id: sub.id,
          title: sub.capital,
          subtitle: sub.name,
          iso2: 'ES',
          coords: sub.capitalCoords,
        };
      }
      return {
        id: sub.id,
        title: sub.name,
        subtitle: sub.kind === 'province' ? sub.parentName : null,
        iso2: 'ES',
        coords: sub.center,
      };
    }

    const country = COUNTRIES_BY_ID[currentTargetId];
    if (!country) return null;
    if (mode === 'capitals') {
      return {
        id: country.id,
        title: country.capital,
        subtitle: countryName(country.name, country.iso2),
        iso2: country.iso2,
        coords: country.capitalCoords,
      };
    }
    return {
      id: country.id,
      title: countryName(country.name, country.iso2),
      subtitle: null as string | null,
      iso2: country.iso2,
      coords: country.center,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTargetId, mode, regionScope, activeCityMap, lang]);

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

  const evaluateGuess = useCallback(
    (clickedId: string) => {
      if (mode === 'explore' || quizFinished || !currentTargetId || !currentTargetInfo) return;

      if (outcomes[clickedId] && outcomes[clickedId] !== 'pending') {
        const label =
          mode === 'cities'
            ? (activeCityMap[clickedId] || SPAIN_CITIES_BY_ID[clickedId] || CITIES_BY_ID[clickedId])
                ?.name
            : regionScope !== 'world'
            ? SPAIN_SUBDIVISIONS_BY_ID[clickedId]?.name
            : COUNTRIES_BY_ID[clickedId] && countryName(COUNTRIES_BY_ID[clickedId].name, COUNTRIES_BY_ID[clickedId].iso2);
        if (label) showToast(L(`Ya encontraste ${label}`, `You already found ${label}`), 'info');
        return;
      }

      const nextTotalClicks = totalClicks + 1;
      setTotalClicks(nextTotalClicks);

      if (clickedId === currentTargetId) {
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
        setWrongFlashId(null);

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
        showToast(currentTargetInfo.title, 'ok');

        const nextIdx = currentIndex + 1;
        if (nextIdx >= queueIds.length) {
          finishQuiz(nextOutcomes, nextCorrectClicks, nextTotalClicks);
        } else {
          setCurrentIndex(nextIdx);
        }
      } else {
        playWrongSound(soundEnabled);
        const nextAttempts = attemptsOnCurrent + 1;
        setAttemptsOnCurrent(nextAttempts);

        if (mode !== 'cities') {
          setWrongFlashId(clickedId);
          if (flashTimeoutRef.current) window.clearTimeout(flashTimeoutRef.current);
          flashTimeoutRef.current = window.setTimeout(() => {
            setWrongFlashId(null);
          }, 420);
        }

        let clickedLabel = L('otro lugar', 'somewhere else');
        if (mode === 'cities') {
          const c =
            activeCityMap[clickedId] || SPAIN_CITIES_BY_ID[clickedId] || CITIES_BY_ID[clickedId];
          if (c) clickedLabel = `${c.name} (${c.countryName})`;
        } else if (regionScope !== 'world') {
          const s = SPAIN_SUBDIVISIONS_BY_ID[clickedId];
          if (s) {
            clickedLabel = mode === 'capitals' ? `${s.capital} (${s.name})` : s.name;
          }
        } else {
          const c = COUNTRIES_BY_ID[clickedId];
          if (c) {
            clickedLabel = mode === 'capitals' ? `${c.capital} (${countryName(c.name, c.iso2)})` : countryName(c.name, c.iso2);
          }
        }

        showToast(L(`Eso es ${clickedLabel}`, `That's ${clickedLabel}`), 'wrong');

        if (nextAttempts >= 3) {
          setRevealedTargetCoords(currentTargetInfo.coords);
          setRevealedTargetLabel(currentTargetInfo.title);
        }
      }
    },
    [
      mode,
      regionScope,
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

  const handleCountryClick = useCallback(
    (countryId: string) => {
      if (mode === 'explore') {
        const c = COUNTRIES_BY_ID[countryId];
        if (c) {
          setSelectedExploreSubdivision(null);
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

  const handleSubdivisionClick = useCallback(
    (subdivisionId: string) => {
      if (mode === 'explore') {
        const s = SPAIN_SUBDIVISIONS_BY_ID[subdivisionId];
        if (s) {
          setSelectedExploreCountry(null);
          setSelectedExploreSubdivision(s);
          setCameraTarget((prev) => ({
            center: s.center,
            zoom: Math.max(5.2, Math.min(6.6, prev.zoom)),
            seq: prev.seq + 1,
          }));
        }
        return;
      }
      if (mode === 'countries' || mode === 'capitals') {
        evaluateGuess(subdivisionId);
      }
    },
    [mode, evaluateGuess]
  );

  const handlePinClick = useCallback(
    (pinId: string) => {
      if (mode === 'explore') {
        if (regionScope !== 'world') {
          const s = SPAIN_SUBDIVISIONS_BY_ID[pinId];
          if (s) {
            setSelectedExploreCountry(null);
            setSelectedExploreSubdivision(s);
          }
          return;
        }
        const c = COUNTRIES_BY_ID[pinId];
        if (c) {
          setSelectedExploreSubdivision(null);
          setSelectedExploreCountry(c);
        }
        return;
      }
      evaluateGuess(pinId);
    },
    [mode, regionScope, evaluateGuess]
  );

  const handleRevealHint = useCallback(() => {
    if (!currentTargetInfo) return;
    setAttemptsOnCurrent((prev) => Math.max(prev, 3));
    setRevealedTargetCoords(currentTargetInfo.coords);
    setRevealedTargetLabel(currentTargetInfo.title);
    showToast(L(`Ubicación de ${currentTargetInfo.title}`, `Location of ${currentTargetInfo.title}`), 'info');
  }, [currentTargetInfo, showToast]);

  const pinItems = useMemo<GlobePinItem[]>(() => {
    if (mode === 'cities') {
      return activeCities.map((city) => ({
        id: city.id,
        label: city.name,
        coords: city.coords,
        outcome: outcomes[city.id] || 'pending',
      }));
    }

    if (regionScope !== 'world') {
      if (mode === 'capitals') {
        return activeSubdivisions.map((sub) => ({
          id: sub.id,
          label: sub.capital,
          coords: sub.capitalCoords,
          outcome: outcomes[sub.id] || 'pending',
        }));
      }
      if (mode === 'countries' || mode === 'explore') {
        // Pines para Ceuta y Melilla para que sean facilísimos de tocar en móvil
        return activeSubdivisions
          .filter((s) => s.needsPin)
          .map((sub) => ({
            id: sub.id,
            label: sub.name,
            coords: sub.center,
            outcome: outcomes[sub.id] || 'pending',
          }));
      }
      return [];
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
  }, [mode, regionScope, activeCities, activeCountries, activeSubdivisions, outcomes]);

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

  const activeRegionLabel = activeCustomQuiz ? activeCustomQuiz.title : lang === 'en' ? regionName(activeRegion) : activeRegion.shortName;

  const handlePlaySubregionFromAtlas = (subregionId: string) => {
    const preset = REGION_PRESETS.find((r) => r.subregion === subregionId) || REGION_PRESETS[0];
    startSession(preset, 'countries', null);
  };

  const handlePlaySpainPresetFromAtlas = (presetId: 'es-ccaa' | 'es-provinces') => {
    const preset = REGION_PRESETS.find((r) => r.id === presetId) || REGION_PRESETS[0];
    startSession(preset, 'countries', null);
  };

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      <GlobeView
        mode={mode}
        regionScope={regionScope}
        activeCountryIds={activeCountryIds}
        activeSubdivisionIds={activeSubdivisionIds}
        countryOutcomes={outcomes}
        pinItems={pinItems}
        revealedTargetCoords={revealedTargetCoords}
        revealedTargetLabel={revealedTargetLabel}
        selectedExploreCountry={selectedExploreCountry}
        selectedExploreSubdivision={selectedExploreSubdivision}
        cameraTarget={cameraTarget}
        wrongFlashId={wrongFlashId}
        discoveredLabels={discoveredLabels}
        onCountryClick={handleCountryClick}
        onSubdivisionClick={handleSubdivisionClick}
        onPinClick={handlePinClick}
      />

      <QuizHUD
        regionName={activeRegionLabel}
        mode={mode}
        regionScope={regionScope}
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

      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`feedback-pill pointer-events-none fixed left-1/2 top-48 z-30 flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-xl backdrop-blur-md ${
            toast.kind === 'ok'
              ? 'border-emerald-400/50 bg-emerald-950/95 text-emerald-200'
              : toast.kind === 'wrong'
              ? 'border-rose-400/50 bg-rose-950/95 text-rose-200'
              : 'border-sky-400/50 bg-surface-raised/95 text-sky-200'
          }`}
        >
          {toast.kind === 'ok' && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
          {toast.kind === 'wrong' && <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
          <span>{toast.text}</span>
        </div>
      )}

      {mode === 'explore' && (
        <CountryInfoCard
          country={selectedExploreCountry}
          subdivision={selectedExploreSubdivision}
          onClose={() => {
            setSelectedExploreCountry(null);
            setSelectedExploreSubdivision(null);
          }}
          onPlaySubregion={handlePlaySubregionFromAtlas}
          onPlaySpainPreset={handlePlaySpainPresetFromAtlas}
        />
      )}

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
        onStartCustomQuiz={(cq) =>
          startSession(REGION_PRESETS.find((r) => r.id === 'world') || REGION_PRESETS[0], cq.mode, cq)
        }
        onDeleteCustomQuiz={(id) => setCustomQuizzes(deleteCustomQuiz(id))}
        onOpenCustomBuilder={() => setCustomBuilderOpen(true)}
      />

      <CustomQuizModal
        isOpen={customBuilderOpen}
        onClose={() => setCustomBuilderOpen(false)}
        onSaveAndPlay={(draft) => {
          const updated = saveCustomQuiz(draft);
          setCustomQuizzes(updated);
          setCustomBuilderOpen(false);
          startSession(
            REGION_PRESETS.find((r) => r.id === 'world') || REGION_PRESETS[0],
            draft.mode,
            updated[0]
          );
        }}
      />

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

      <CloudSyncModal
        isOpen={cloudModalOpen}
        onClose={() => setCloudModalOpen(false)}
        scores={scores}
      />
    </div>
  );
}

export default App;
