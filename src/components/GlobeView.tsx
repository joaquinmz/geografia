import React, { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Compass, Globe, Map as MapIcon, MapPin, Plus, Minus } from 'lucide-react';
import {
  buildPinGeoJSON,
  EMPTY_GEOJSON,
  getCountriesGeoJSON,
  getGraticuleGeoJSON,
  getSpainCCAAGeoJSON,
  getSpainProvincesGeoJSON,
  OUTCOME_COLORS,
} from '../lib/geoUtils';
import { Country, ItemOutcome, QuizMode, RegionScope, SpainSubdivision } from '../types/geo';
import { COUNTRIES_BY_ID } from '../data/countries';
import { L, countryName } from '../lib/i18n';

export interface GlobePinItem {
  id: string;
  label: string;
  coords: [number, number];
  outcome: ItemOutcome;
  isTargetPulse?: boolean;
}

interface GlobeViewProps {
  mode: QuizMode;
  regionScope: RegionScope;
  activeCountryIds: string[];
  activeSubdivisionIds: string[];
  countryOutcomes: Record<string, ItemOutcome>;
  pinItems: GlobePinItem[];
  revealedTargetCoords: [number, number] | null;
  revealedTargetLabel: string | null;
  selectedExploreCountry: Country | null;
  selectedExploreSubdivision: SpainSubdivision | null;
  /** offset: píxeles que se desplaza el centro cuando un panel tapa parte del mapa. */
  cameraTarget: { center: [number, number]; zoom: number; seq: number; offset?: [number, number] };
  wrongFlashId: string | null;
  discoveredLabels: { id: string; label: string; coords: [number, number]; outcome: ItemOutcome }[];
  onCountryClick: (countryId: string) => void;
  onSubdivisionClick: (subdivisionId: string) => void;
  onPinClick: (pinId: string) => void;
}

/** Nombre del país en el idioma elegido. */
function hoverName(props: { countryId?: string; name?: string } | null): string {
  const c = COUNTRIES_BY_ID[props?.countryId ?? ''];
  return c ? countryName(c.name, c.iso2) : props?.name || '';
}

export const GlobeView: React.FC<GlobeViewProps> = ({
  mode,
  regionScope,
  activeCountryIds,
  activeSubdivisionIds,
  countryOutcomes,
  pinItems,
  revealedTargetCoords,
  revealedTargetLabel,
  selectedExploreCountry,
  selectedExploreSubdivision,
  cameraTarget,
  wrongFlashId,
  discoveredLabels,
  onCountryClick,
  onSubdivisionClick,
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

  const modeRef = useRef(mode);
  modeRef.current = mode;
  const scopeRef = useRef(regionScope);
  scopeRef.current = regionScope;
  const onCountryClickRef = useRef(onCountryClick);
  onCountryClickRef.current = onCountryClick;
  const onSubdivisionClickRef = useRef(onSubdivisionClick);
  onSubdivisionClickRef.current = onSubdivisionClick;
  const onPinClickRef = useRef(onPinClick);
  onPinClickRef.current = onPinClick;

  const countriesGeoJSON = useMemo(() => getCountriesGeoJSON(), []);
  const graticuleGeoJSON = useMemo(() => getGraticuleGeoJSON(), []);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      attributionControl: false,
      center: cameraTarget.center,
      zoom: cameraTarget.zoom,
      minZoom: 0.7,
      maxZoom: 9.0,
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
            tolerance: 0.1,
            buffer: 128,
            maxzoom: 12,
          },
          subdivisions: {
            type: 'geojson',
            data: EMPTY_GEOJSON,
            tolerance: 0.08,
            buffer: 128,
            maxzoom: 12,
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
              'fill-opacity': 1,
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
            id: 'subdivisions-fill',
            type: 'fill',
            source: 'subdivisions',
            paint: {
              'fill-color': ['get', 'atlasColor'],
              'fill-opacity': 1,
            },
          },
          {
            id: 'subdivisions-border',
            type: 'line',
            source: 'subdivisions',
            paint: {
              'line-color': '#061a2e',
              'line-width': [
                'interpolate',
                ['linear'],
                ['zoom'],
                3,
                0.9,
                5,
                1.4,
                8,
                2.0,
              ],
              'line-opacity': 0.92,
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

    map.on('click', (e) => {
      const pad = 12;
      const bbox: [maplibregl.PointLike, maplibregl.PointLike] = [
        [e.point.x - pad, e.point.y - pad],
        [e.point.x + pad, e.point.y + pad],
      ];

      // 1. Priorizar pines clicables (microestados, Ceuta/Melilla, capitales, ciudades)
      // Al explorar, un punto pequeño no le quita el toque al país vecino (Andorra a España):
      // si el dedo cae sobre un país, solo cuenta el punto que esté justo debajo.
      const onCountry =
        modeRef.current === 'explore' &&
        scopeRef.current === 'world' &&
        map.queryRenderedFeatures(e.point, { layers: ['countries-fill'] }).some((f) => f.properties?.isSovereign);
      const pinHits = map.queryRenderedFeatures(onCountry ? e.point : bbox, {
        layers: onCountry ? ['pins-circle'] : ['pins-circle', 'pins-halo'],
      });
      if (pinHits.length > 0) {
        const pinId = pinHits[0].properties?.itemId;
        if (pinId) {
          onPinClickRef.current(String(pinId));
          return;
        }
      }

      if (modeRef.current === 'cities') {
        return;
      }

      // 2. Si estamos en mapa de España (CCAA o Provincias), detectar clic en la subdivisión
      if (scopeRef.current !== 'world') {
        const subHits = map.queryRenderedFeatures(e.point, { layers: ['subdivisions-fill'] });
        if (subHits.length > 0) {
          const sid = subHits[0].properties?.subdivisionId;
          if (sid) {
            onSubdivisionClickRef.current(String(sid));
            return;
          }
        }
        return;
      }

      // 3. En modo Mundo / Continentes, detectar país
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
        setHoveredName(
          modeRef.current === 'explore' ? String(pinHits[0].properties?.label || '') : null
        );
        return;
      }

      if (scopeRef.current !== 'world') {
        const subHits = map.queryRenderedFeatures(e.point, { layers: ['subdivisions-fill'] });
        if (subHits.length > 0) {
          map.getCanvas().style.cursor = modeRef.current === 'cities' ? 'grab' : 'pointer';
          setHoveredName(
            modeRef.current === 'explore' ? String(subHits[0].properties?.name || '') : null
          );
          return;
        }
        map.getCanvas().style.cursor = 'grab';
        setHoveredName(null);
        return;
      }

      const countryHits = map.queryRenderedFeatures(e.point, { layers: ['countries-fill'] });
      if (countryHits.length > 0 && countryHits[0].properties?.isSovereign) {
        map.getCanvas().style.cursor = modeRef.current === 'cities' ? 'grab' : 'pointer';
        setHoveredName(
          modeRef.current === 'explore' ? hoverName(countryHits[0].properties) : null
        );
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

  // Cambiar entre Globo 3D y Mapa 2D
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.setProjection({ type: isGlobe ? 'globe' : 'mercator' });
  }, [isGlobe, mapReady]);

  // Cargar geometría de subdivisiones de España cuando corresponda
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('subdivisions') as maplibregl.GeoJSONSource | undefined;
    if (!src) return;

    if (regionScope === 'spain-ccaa') {
      src.setData(getSpainCCAAGeoJSON());
    } else if (regionScope === 'spain-provinces') {
      src.setData(getSpainProvincesGeoJSON());
    } else {
      src.setData(EMPTY_GEOJSON);
    }
  }, [regionScope, mapReady]);

  // Animar la cámara suavemente al cambiar de región
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.flyTo({
      center: cameraTarget.center,
      zoom: cameraTarget.zoom,
      offset: cameraTarget.offset ?? [0, 0],
      duration: 1100,
      essential: true,
    });
  }, [cameraTarget.seq, mapReady]);

  // Actualizar colores de países y subdivisiones (CCAA / Provincias de España)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const isSpainScope = regionScope !== 'world';

    // 1. Capa de países base
    if (isSpainScope) {
      map.setPaintProperty('countries-fill', 'fill-color', '#1f364b');
      map.setPaintProperty('countries-fill', 'fill-opacity', 1);
      map.setPaintProperty('countries-border', 'line-color', '#0a2238');
    } else if (mode === 'explore') {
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
        1,
        0.55,
      ]);
    } else {
      const activeSet = new Set(activeCountryIds);
      const matchArgs: string[] = [];

      for (const cid of activeSet) {
        if (wrongFlashId && cid === wrongFlashId) {
          matchArgs.push(cid, '#f43f5e');
          continue;
        }
        if (mode === 'cities') {
          matchArgs.push(cid, '#3b7c68');
        } else {
          const outcome = countryOutcomes[cid] || 'pending';
          matchArgs.push(cid, outcome === 'pending' ? '#86c88a' : OUTCOME_COLORS[outcome]);
        }
      }

      if (wrongFlashId && !activeSet.has(wrongFlashId) && !wrongFlashId.startsWith('es-')) {
        matchArgs.push(wrongFlashId, '#f43f5e');
      }

      if (matchArgs.length > 0) {
        map.setPaintProperty('countries-fill', 'fill-color', [
          'match',
          ['get', 'countryId'],
          ...matchArgs,
          '#29465b',
        ] as unknown as maplibregl.ExpressionSpecification);
      } else {
        map.setPaintProperty('countries-fill', 'fill-color', '#29465b');
      }

      map.setPaintProperty('countries-fill', 'fill-opacity', 1);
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
    }

    // 2. Capa de subdivisiones de España (CCAA / Provincias)
    if (!isSpainScope) return;

    if (mode === 'explore') {
      const selectedSubId = selectedExploreSubdivision?.id;
      if (selectedSubId) {
        map.setPaintProperty('subdivisions-fill', 'fill-color', [
          'case',
          ['==', ['get', 'subdivisionId'], selectedSubId],
          '#fef08a',
          ['get', 'atlasColor'],
        ]);
        map.setPaintProperty('subdivisions-border', 'line-color', [
          'case',
          ['==', ['get', 'subdivisionId'], selectedSubId],
          '#ffffff',
          '#061a2e',
        ]);
        map.setPaintProperty('subdivisions-border', 'line-width', [
          'case',
          ['==', ['get', 'subdivisionId'], selectedSubId],
          2.6,
          1.2,
        ]);
      } else {
        map.setPaintProperty('subdivisions-fill', 'fill-color', ['get', 'atlasColor']);
        map.setPaintProperty('subdivisions-border', 'line-color', '#061a2e');
        map.setPaintProperty('subdivisions-border', 'line-width', [
          'interpolate',
          ['linear'],
          ['zoom'],
          3,
          0.9,
          5,
          1.4,
          8,
          2.0,
        ]);
      }
      return;
    }

    const activeSubSet = new Set(activeSubdivisionIds);
    const subMatchArgs: string[] = [];

    for (const sid of activeSubSet) {
      if (wrongFlashId && sid === wrongFlashId) {
        subMatchArgs.push(sid, '#f43f5e');
        continue;
      }
      if (mode === 'cities') {
        subMatchArgs.push(sid, '#3b7c68');
      } else {
        const outcome = countryOutcomes[sid] || 'pending';
        subMatchArgs.push(sid, outcome === 'pending' ? '#86c88a' : OUTCOME_COLORS[outcome]);
      }
    }

    if (wrongFlashId && !activeSubSet.has(wrongFlashId) && wrongFlashId.startsWith('es-')) {
      subMatchArgs.push(wrongFlashId, '#f43f5e');
    }

    if (subMatchArgs.length > 0) {
      map.setPaintProperty('subdivisions-fill', 'fill-color', [
        'match',
        ['get', 'subdivisionId'],
        ...subMatchArgs,
        '#2e4d63',
      ] as unknown as maplibregl.ExpressionSpecification);
    } else {
      map.setPaintProperty('subdivisions-fill', 'fill-color', '#2e4d63');
    }

    map.setPaintProperty('subdivisions-border', 'line-color', '#061a2e');
    map.setPaintProperty('subdivisions-border', 'line-width', [
      'interpolate',
      ['linear'],
      ['zoom'],
      3,
      0.9,
      5,
      1.4,
      8,
      2.0,
    ]);
  }, [
    mode,
    regionScope,
    activeCountryIds,
    activeSubdivisionIds,
    countryOutcomes,
    selectedExploreCountry,
    selectedExploreSubdivision,
    wrongFlashId,
    mapReady,
  ]);

  // Actualizar capa de pines
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('pins') as maplibregl.GeoJSONSource | undefined;
    if (src) {
      src.setData(buildPinGeoJSON(pinItems));
    }
  }, [pinItems, mapReady]);

  // Pulso rojo animado al revelar tras 3 fallos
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
      zoom: Math.max(map.getZoom(), regionScope === 'world' ? 3.2 : 5.5),
      duration: 900,
    });
  }, [revealedTargetCoords, revealedTargetLabel, regionScope, mapReady]);

  // Etiquetas limpias para elementos descubiertos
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

  // Marcador de capital en Modo Explorar (País o CCAA/Provincia de España)
  useEffect(() => {
    const map = mapRef.current;
    exploreCapitalMarkerRef.current?.remove();
    exploreCapitalMarkerRef.current = null;

    if (!map || !mapReady || mode !== 'explore') return;

    const targetCap =
      regionScope !== 'world' && selectedExploreSubdivision
        ? {
            name: selectedExploreSubdivision.capital,
            coords: selectedExploreSubdivision.capitalCoords,
          }
        : selectedExploreCountry
        ? {
            name: selectedExploreCountry.capital,
            coords: selectedExploreCountry.capitalCoords,
          }
        : null;

    if (!targetCap) return;

    const el = document.createElement('div');
    el.className = 'pointer-events-none flex flex-col items-center';
    el.innerHTML = `
      <div class="rounded-full bg-slate-950/90 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 shadow-lg border border-amber-400/50 whitespace-nowrap mb-1">
        ★ ${targetCap.name}
      </div>
      <div class="h-3 w-3 rounded-full bg-amber-400 border-2 border-slate-950 shadow"></div>
    `;

    exploreCapitalMarkerRef.current = new maplibregl.Marker({ element: el, anchor: 'bottom' })
      .setLngLat(targetCap.coords)
      .addTo(map);
  }, [selectedExploreCountry, selectedExploreSubdivision, regionScope, mode, mapReady]);

  const handleZoom = (delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ zoom: Math.min(9.0, Math.max(0.8, map.getZoom() + delta)), duration: 280 });
  };

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: cameraTarget.center,
      zoom: cameraTarget.zoom,
      offset: cameraTarget.offset ?? [0, 0],
      duration: 750,
    });
  };

  return (
    <div className="globe-canvas-wrapper">
      <div ref={containerRef} className="h-full w-full" />

      {/* Etiqueta hover en modo Explorar */}
      {mode === 'explore' && hoveredName && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-20 -translate-x-1/2 rounded-full bg-slate-950/85 px-3.5 py-1 text-xs font-semibold text-sky-200 backdrop-blur border border-sky-400/30 shadow-lg">
          {hoveredName}
        </div>
      )}

      {/* Botón rápido de Canarias cuando estás en mapa de España */}
      {regionScope !== 'world' && (
        <div className="fixed bottom-5 left-3.5 z-20 flex items-center gap-2 sm:bottom-6 sm:left-5">
          <button
            onClick={() => {
              const map = mapRef.current;
              if (!map) return;
              map.flyTo({ center: [-15.7, 28.3], zoom: 6.2, duration: 850 });
            }}
            className="flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-surface-raised/90 px-3 py-2 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-md transition hover:bg-surface-subtle"
          >
            <MapPin className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            {L('Canarias', 'Canary Islands')}
          </button>
          <button
            onClick={handleRecenter}
            className="flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-surface-raised/90 px-3 py-2 text-xs font-semibold text-sky-200 shadow-lg backdrop-blur-md transition hover:bg-surface-subtle"
          >
            <Compass className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            {L('Península', 'Mainland')}
          </button>
        </div>
      )}

      {/* Controles del globo (3D/2D + Zoom + Centrar) */}
      <div className="fixed bottom-5 right-3.5 z-20 flex flex-col gap-2 sm:bottom-6 sm:right-5">
        <button
          onClick={() => setIsGlobe((v) => !v)}
          title={isGlobe ? L('Cambiar a Mapa 2D', 'Switch to 2D map') : L('Cambiar a Globo 3D', 'Switch to 3D globe')}
          className="flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-slate-900/90 px-3 text-xs font-semibold text-sky-200 shadow-lg backdrop-blur border border-sky-400/30 transition hover:bg-slate-800 active:scale-95"
        >
          {isGlobe ? (
            <>
              <MapIcon className="h-4 w-4 text-sky-400" />
              <span className="hidden sm:inline">{L('Mapa 2D', '2D map')}</span>
            </>
          ) : (
            <>
              <Globe className="h-4 w-4 text-emerald-400" />
              <span className="hidden sm:inline">{L('Globo 3D', '3D globe')}</span>
            </>
          )}
        </button>

        <div className="flex flex-col overflow-hidden rounded-2xl bg-slate-900/90 shadow-lg backdrop-blur border border-white/15">
          <button
            onClick={() => handleZoom(0.9)}
            aria-label={L('Acercar', 'Zoom in')}
            className="flex h-10 w-11 items-center justify-center text-slate-200 transition hover:bg-white/10 active:scale-95"
          >
            <Plus className="h-4 w-4" />
          </button>
          <div className="h-px bg-white/10" />
          <button
            onClick={() => handleZoom(-0.9)}
            aria-label={L('Alejar', 'Zoom out')}
            className="flex h-10 w-11 items-center justify-center text-slate-200 transition hover:bg-white/10 active:scale-95"
          >
            <Minus className="h-4 w-4" />
          </button>
          <div className="h-px bg-white/10" />
          <button
            onClick={handleRecenter}
            aria-label={L('Centrar región', 'Centre region')}
            title={L('Centrar región', 'Centre region')}
            className="flex h-10 w-11 items-center justify-center text-sky-300 transition hover:bg-white/10 active:scale-95"
          >
            <Compass className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Leyenda rápida de intentos en modo reto */}
      {mode !== 'explore' && regionScope === 'world' && (
        <div className="pointer-events-none fixed bottom-5 left-3.5 z-20 hidden items-center gap-3 rounded-xl border border-white/10 bg-surface-base/85 px-3 py-1.5 text-xs font-medium text-slate-300 backdrop-blur-md sm:flex">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-green-500" /> {L('1º intento', '1st try')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-yellow-400" /> {L('2º', '2nd')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-400" /> {L('3º', '3rd')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> {L('Revelado', 'Revealed')}
          </span>
        </div>
      )}
    </div>
  );
};

export { COUNTRIES_BY_ID };
