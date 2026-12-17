import React, { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Compass, Globe, Map as MapIcon, Plus, Minus } from 'lucide-react';
import {
  buildPinGeoJSON,
  getCountriesGeoJSON,
  getGraticuleGeoJSON,
  OUTCOME_COLORS,
} from '../lib/geoUtils';
import { City, Country, ItemOutcome, QuizMode } from '../types/geo';
import { COUNTRIES_BY_ID } from '../data/countries';

export interface GlobePinItem {
  id: string;
  label: string;
  coords: [number, number];
  outcome: ItemOutcome;
  isTargetPulse?: boolean;
}

interface GlobeViewProps {
  mode: QuizMode;
  activeCountryIds: string[];
  countryOutcomes: Record<string, ItemOutcome>;
  pinItems: GlobePinItem[];
  revealedTargetCoords: [number, number] | null;
  revealedTargetLabel: string | null;
  selectedExploreCountry: Country | null;
  cameraTarget: { center: [number, number]; zoom: number; seq: number };
  wrongFlashCountryId: string | null;
  discoveredLabels: { id: string; label: string; coords: [number, number]; outcome: ItemOutcome }[];
  onCountryClick: (countryId: string) => void;
  onPinClick: (pinId: string) => void;
  activeCitiesForExplore?: City[];
}

export const GlobeView: React.FC<GlobeViewProps> = ({
  mode,
  activeCountryIds,
  countryOutcomes,
  pinItems,
  revealedTargetCoords,
  revealedTargetLabel,
  selectedExploreCountry,
  cameraTarget,
  wrongFlashCountryId,
  discoveredLabels,
  onCountryClick,
  onPinClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const pulseMarkerRef = useRef<maplibregl.Marker | null>(null);
  const discoveredMarkersRef = useRef<maplibregl.Marker[]>([]);
  const exploreCapitalMarkerRef = useRef<maplibregl.Marker | null>(null);

  const [isGlobe, setIsGlobe] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  // Refs para callbacks actualizados dentro de listeners de MapLibre
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const onCountryClickRef = useRef(onCountryClick);
  onCountryClickRef.current = onCountryClick;
  const onPinClickRef = useRef(onPinClick);
  onPinClickRef.current = onPinClick;

  const countriesGeoJSON = useMemo(() => getCountriesGeoJSON(), []);
  const graticuleGeoJSON = useMemo(() => getGraticuleGeoJSON(), []);

  // Inicializar mapa MapLibre con proyección Globo 3D
  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      attributionControl: false,
      center: cameraTarget.center,
      zoom: cameraTarget.zoom,
      minZoom: 0.7,
      maxZoom: 8.5,
      pitch: 0,
      dragRotate: false,
      renderWorldCopies: true,
      style: {
        version: 8,
        projection: { type: 'globe' },
        sky: {
          'atmosphere-blend': [
            'interpolate',
            ['linear'],
            ['zoom'],
            0,
            0.9,
            4.5,
            0.45,
            7,
            0,
          ],
        },
        sources: {
          graticule: {
            type: 'geojson',
            data: graticuleGeoJSON,
          },
          countries: {
            type: 'geojson',
            data: countriesGeoJSON,
          },
          pins: {
            type: 'geojson',
            data: buildPinGeoJSON([]),
          },
        },
        layers: [
          {
            id: 'ocean-background',
            type: 'background',
            paint: {
              'background-color': '#0b4b83',
            },
          },
          {
            id: 'graticule-lines',
            type: 'line',
            source: 'graticule',
            paint: {
              'line-color': [
                'match',
                ['get', 'kind'],
                'equator',
                'rgba(125, 211, 252, 0.34)',
                'prime',
                'rgba(125, 211, 252, 0.24)',
                'rgba(186, 230, 253, 0.13)',
              ],
              'line-width': [
                'match',
                ['get', 'kind'],
                'equator',
                1.2,
                0.7,
              ],
            },
          },
          {
            id: 'countries-fill',
            type: 'fill',
            source: 'countries',
            paint: {
              'fill-color': ['get', 'atlasColor'],
              'fill-opacity': 0.92,
            },
          },
          {
            id: 'countries-border',
            type: 'line',
            source: 'countries',
            paint: {
              'line-color': '#07223e',
              'line-width': [
                'interpolate',
                ['linear'],
                ['zoom'],
                1,
                0.65,
                4,
                1.25,
                7,
                1.8,
              ],
              'line-opacity': 0.85,
            },
          },
          {
            id: 'pins-halo',
            type: 'circle',
            source: 'pins',
            paint: {
              'circle-radius': [
                'interpolate',
                ['linear'],
                ['zoom'],
                1,
                8.5,
                4,
                11,
                7,
                13,
              ],
              'circle-color': [
                'match',
                ['get', 'outcome'],
                'first',
                'rgba(34, 197, 94, 0.35)',
                'second',
                'rgba(250, 204, 21, 0.35)',
                'third',
                'rgba(251, 146, 60, 0.35)',
                'failed',
                'rgba(239, 68, 68, 0.45)',
                'rgba(56, 189, 248, 0.28)',
              ],
              'circle-stroke-width': 0,
            },
          },
          {
            id: 'pins-circle',
            type: 'circle',
            source: 'pins',
            paint: {
              'circle-radius': [
                'interpolate',
                ['linear'],
                ['zoom'],
                1,
                5,
                4,
                6.5,
                7,
                8,
              ],
              'circle-color': [
                'match',
                ['get', 'outcome'],
                'first',
                OUTCOME_COLORS.first,
                'second',
                OUTCOME_COLORS.second,
                'third',
                OUTCOME_COLORS.third,
                'failed',
                OUTCOME_COLORS.failed,
                '#f8fafc',
              ],
              'circle-stroke-color': '#061529',
              'circle-stroke-width': 2,
            },
          },
        ],
      },
    });

    map.on('load', () => {
      setMapReady(true);
    });

    // Click inteligente: priorizamos pins (microestados / capitales / ciudades) con un área táctil generosa para móvil
    map.on('click', (e) => {
      const pad = 12;
      const bbox: [maplibregl.PointLike, maplibregl.PointLike] = [
        [e.point.x - pad, e.point.y - pad],
        [e.point.x + pad, e.point.y + pad],
      ];

      const pinHits = map.queryRenderedFeatures(bbox, { layers: ['pins-circle', 'pins-halo'] });
      if (pinHits.length > 0) {
        const pinId = pinHits[0].properties?.itemId;
        if (pinId) {
          onPinClickRef.current(String(pinId));
          return;
        }
      }

      // En modo ciudades solo se seleccionan pines de ciudades
      if (modeRef.current === 'cities') {
        return;
      }

      const countryHits = map.queryRenderedFeatures(e.point, { layers: ['countries-fill'] });
      if (countryHits.length > 0) {
        const cid = countryHits[0].properties?.countryId;
        const isSovereign = countryHits[0].properties?.isSovereign;
        if (cid && isSovereign) {
          onCountryClickRef.current(String(cid));
        }
      }
    });

    map.on('mousemove', (e) => {
      const pinHits = map.queryRenderedFeatures(e.point, { layers: ['pins-circle', 'pins-halo'] });
      if (pinHits.length > 0) {
        map.getCanvas().style.cursor = 'pointer';
        if (modeRef.current === 'explore') {
          setHoveredName(String(pinHits[0].properties?.label || ''));
        } else {
          setHoveredName(null);
        }
        return;
      }

      const countryHits = map.queryRenderedFeatures(e.point, { layers: ['countries-fill'] });
      if (countryHits.length > 0 && countryHits[0].properties?.isSovereign) {
        map.getCanvas().style.cursor = modeRef.current === 'cities' ? 'grab' : 'pointer';
        if (modeRef.current === 'explore') {
          setHoveredName(String(countryHits[0].properties?.name || ''));
        } else {
          setHoveredName(null);
        }
      } else {
        map.getCanvas().style.cursor = 'grab';
        setHoveredName(null);
      }
    });

    map.on('mouseleave', 'countries-fill', () => {
      setHoveredName(null);
    });

    mapRef.current = map;

    return () => {
      pulseMarkerRef.current?.remove();
      exploreCapitalMarkerRef.current?.remove();
      discoveredMarkersRef.current.forEach((m) => m.remove());
      discoveredMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [countriesGeoJSON, graticuleGeoJSON]);

  // Cambiar entre Globo 3D y Mapa 2D (como StudyGe)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.setProjection({ type: isGlobe ? 'globe' : 'mercator' });
  }, [isGlobe, mapReady]);

  // Animar la cámara suavemente al cambiar de región o cuando se revela un objetivo
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.flyTo({
      center: cameraTarget.center,
      zoom: cameraTarget.zoom,
      duration: 1100,
      essential: true,
    });
  }, [cameraTarget.seq, mapReady]);

  // Actualizar colores de los países en el globo según modo y progreso del quiz
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const activeSet = new Set(activeCountryIds);

    if (mode === 'explore') {
      // Estilo StudyGe Atlas: colores vivos + país seleccionado destacado
      const selectedId = selectedExploreCountry?.id;
      if (selectedId) {
        map.setPaintProperty('countries-fill', 'fill-color', [
          'case',
          ['==', ['get', 'countryId'], selectedId],
          '#fef08a',
          ['get', 'atlasColor'],
        ]);
        map.setPaintProperty('countries-border', 'line-color', [
          'case',
          ['==', ['get', 'countryId'], selectedId],
          '#ffffff',
          '#07223e',
        ]);
        map.setPaintProperty('countries-border', 'line-width', [
          'case',
          ['==', ['get', 'countryId'], selectedId],
          2.6,
          1.0,
        ]);
      } else {
        map.setPaintProperty('countries-fill', 'fill-color', ['get', 'atlasColor']);
        map.setPaintProperty('countries-border', 'line-color', '#07223e');
        map.setPaintProperty('countries-border', 'line-width', [
          'interpolate',
          ['linear'],
          ['zoom'],
          1,
          0.65,
          4,
          1.25,
          7,
          1.8,
        ]);
      }
      map.setPaintProperty('countries-fill', 'fill-opacity', [
        'case',
        ['==', ['get', 'isSovereign'], true],
        0.92,
        0.35,
      ]);
      return;
    }

    // En modo Quiz (Países / Capitales / Ciudades)
    const matchArgs: (string | string[])[] = [];

    for (const cid of activeSet) {
      if (wrongFlashCountryId && cid === wrongFlashCountryId) {
        matchArgs.push(cid, '#f43f5e');
        continue;
      }
      if (mode === 'cities') {
        // En modo ciudades resaltamos suavemente los países de la región como contexto geográfico
        matchArgs.push(cid, '#3b7c68');
      } else {
        const outcome = countryOutcomes[cid] || 'pending';
        if (outcome === 'pending') {
          matchArgs.push(cid, '#86c88a'); // Verde Seterra limpio para países activos por responder
        } else {
          matchArgs.push(cid, OUTCOME_COLORS[outcome]);
        }
      }
    }

    if (wrongFlashCountryId && !activeSet.has(wrongFlashCountryId)) {
      matchArgs.push(wrongFlashCountryId, '#f43f5e');
    }

    if (matchArgs.length > 0) {
      map.setPaintProperty('countries-fill', 'fill-color', [
        'match',
        ['get', 'countryId'],
        ...matchArgs,
        '#29465b', // Países fuera de la región del quiz (azul-gris tenue)
      ]);
    } else {
      map.setPaintProperty('countries-fill', 'fill-color', '#29465b');
    }

    map.setPaintProperty('countries-fill', 'fill-opacity', 0.94);
    map.setPaintProperty('countries-border', 'line-color', '#082035');
    map.setPaintProperty('countries-border', 'line-width', [
      'interpolate',
      ['linear'],
      ['zoom'],
      1,
      0.7,
      4,
      1.3,
      7,
      1.9,
    ]);
  }, [
    mode,
    activeCountryIds,
    countryOutcomes,
    selectedExploreCountry,
    wrongFlashCountryId,
    mapReady,
  ]);

  // Actualizar capa de pines (microestados en Países, capitales en Capitales, ciudades en Ciudades)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('pins') as maplibregl.GeoJSONSource | undefined;
    if (src) {
      src.setData(buildPinGeoJSON(pinItems));
    }
  }, [pinItems, mapReady]);

  // Pulso rojo animado cuando se revela el objetivo tras 3 fallos (estilo Seterra)
  useEffect(() => {
    const map = mapRef.current;
    pulseMarkerRef.current?.remove();
    pulseMarkerRef.current = null;

    if (!map || !mapReady || !revealedTargetCoords) return;

    const el = document.createElement('div');
    el.className = 'relative pointer-events-none';
    el.innerHTML = `
      <div class="target-pulse-ring"></div>
      <div style="transform: translate(-50%, -145%);" class="whitespace-nowrap rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white shadow-lg border border-white/70">
        ${revealedTargetLabel || ''}
      </div>
    `;

    pulseMarkerRef.current = new maplibregl.Marker({ element: el, anchor: 'center' })
      .setLngLat(revealedTargetCoords)
      .addTo(map);

    map.flyTo({
      center: revealedTargetCoords,
      zoom: Math.max(map.getZoom(), 3.2),
      duration: 900,
    });
  }, [revealedTargetCoords, revealedTargetLabel, mapReady]);

  // Etiquetas limpias para elementos recién descubiertos (mostramos las últimas 18 para mantener el globo nítido)
  useEffect(() => {
    const map = mapRef.current;
    discoveredMarkersRef.current.forEach((m) => m.remove());
    discoveredMarkersRef.current = [];

    if (!map || !mapReady || mode === 'explore' || discoveredLabels.length === 0) return;

    const recent = discoveredLabels.slice(-18);
    discoveredMarkersRef.current = recent.map((item) => {
      const el = document.createElement('div');
      el.className =
        'pointer-events-none select-none rounded-md bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow border border-white/20 whitespace-nowrap';
      el.textContent = item.label;
      return new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -8] })
        .setLngLat(item.coords)
        .addTo(map);
    });
  }, [discoveredLabels, mode, mapReady]);

  // Marcador de capital en Modo Explorar cuando se selecciona un país
  useEffect(() => {
    const map = mapRef.current;
    exploreCapitalMarkerRef.current?.remove();
    exploreCapitalMarkerRef.current = null;

    if (!map || !mapReady || mode !== 'explore' || !selectedExploreCountry) return;

    const el = document.createElement('div');
    el.className = 'pointer-events-none flex flex-col items-center';
    el.innerHTML = `
      <div class="rounded-full bg-slate-950/90 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 shadow-lg border border-amber-400/50 whitespace-nowrap mb-1">
        ★ ${selectedExploreCountry.capital}
      </div>
      <div class="h-3 w-3 rounded-full bg-amber-400 border-2 border-slate-950 shadow"></div>
    `;

    exploreCapitalMarkerRef.current = new maplibregl.Marker({ element: el, anchor: 'bottom' })
      .setLngLat(selectedExploreCountry.capitalCoords)
      .addTo(map);
  }, [selectedExploreCountry, mode, mapReady]);

  const handleZoom = (delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ zoom: Math.min(8.5, Math.max(0.8, map.getZoom() + delta)), duration: 280 });
  };

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: cameraTarget.center,
      zoom: cameraTarget.zoom,
      duration: 750,
    });
  };

  return (
    <div className="globe-canvas-wrapper">
      <div ref={containerRef} className="h-full w-full" />

      {/* Etiqueta hover en modo Explorar (escritorio) */}
      {mode === 'explore' && hoveredName && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-20 -translate-x-1/2 rounded-full bg-slate-950/85 px-3.5 py-1 text-xs font-semibold text-sky-200 backdrop-blur border border-sky-400/30 shadow-lg">
          {hoveredName}
        </div>
      )}

      {/* Controles del globo (estilo StudyGe: 3D/2D + Zoom + Centrar) */}
      <div className="fixed bottom-5 right-3.5 z-20 flex flex-col gap-2 sm:bottom-6 sm:right-5">
        <button
          onClick={() => setIsGlobe((v) => !v)}
          title={isGlobe ? 'Cambiar a Mapa 2D' : 'Cambiar a Globo 3D'}
          className="flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-slate-900/90 px-3 text-xs font-semibold text-sky-200 shadow-lg backdrop-blur border border-sky-400/30 transition hover:bg-slate-800 active:scale-95"
        >
          {isGlobe ? (
            <>
              <MapIcon className="h-4 w-4 text-sky-400" />
              <span className="hidden sm:inline">Mapa 2D</span>
            </>
          ) : (
            <>
              <Globe className="h-4 w-4 text-emerald-400" />
              <span className="hidden sm:inline">Globo 3D</span>
            </>
          )}
        </button>

        <div className="flex flex-col overflow-hidden rounded-2xl bg-slate-900/90 shadow-lg backdrop-blur border border-white/15">
          <button
            onClick={() => handleZoom(0.9)}
            aria-label="Acercar"
            className="flex h-10 w-11 items-center justify-center text-slate-200 transition hover:bg-white/10 active:scale-95"
          >
            <Plus className="h-4 w-4" />
          </button>
          <div className="h-px bg-white/10" />
          <button
            onClick={() => handleZoom(-0.9)}
            aria-label="Alejar"
            className="flex h-10 w-11 items-center justify-center text-slate-200 transition hover:bg-white/10 active:scale-95"
          >
            <Minus className="h-4 w-4" />
          </button>
          <div className="h-px bg-white/10" />
          <button
            onClick={handleRecenter}
            aria-label="Centrar región"
            title="Centrar región"
            className="flex h-10 w-11 items-center justify-center text-sky-300 transition hover:bg-white/10 active:scale-95"
          >
            <Compass className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Leyenda rápida de intentos en modo quiz */}
      {mode !== 'explore' && (
        <div className="pointer-events-none fixed bottom-5 left-3.5 z-20 hidden items-center gap-2.5 rounded-2xl bg-slate-950/75 px-3 py-1.5 text-[11px] font-medium text-slate-300 backdrop-blur border border-white/10 sm:flex">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-green-500" /> 1º intento
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-yellow-400" /> 2º
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-400" /> 3º
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Revelado
          </span>
        </div>
      )}
    </div>
  );
};

// Re-export helper so callers can check country existence cleanly
export { COUNTRIES_BY_ID };
