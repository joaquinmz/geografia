import React, { useEffect, useMemo, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { getCountriesGeoJSON, getGraticuleGeoJSON } from '../../lib/geoUtils';
import { SATELLITE_ATTRIBUTION, SATELLITE_ENABLED, satelliteSource } from '../../lib/satellite';

/** Mapa de la sección Historia: mismo globo que Geografía, pero con zoom hasta nivel de calle. */
const HistoryMap: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const countries = useMemo(() => getCountriesGeoJSON(), []);
  const graticule = useMemo(() => getGraticuleGeoJSON(), []);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      attributionControl: false,
      center: [10, 40],
      zoom: 1.6,
      minZoom: 0.7,
      maxZoom: SATELLITE_ENABLED ? 18 : 12,
      dragRotate: false,
      style: {
        version: 8,
        projection: { type: 'globe' },
        sources: {
          graticule: { type: 'geojson', data: graticule },
          countries: { type: 'geojson', data: countries, tolerance: 0.1, buffer: 128, maxzoom: 12 },
          ...(SATELLITE_ENABLED ? { satellite: satelliteSource } : {}),
        },
        layers: [
          { id: 'ocean', type: 'background', paint: { 'background-color': '#0b4b83' } },
          {
            id: 'graticule',
            type: 'line',
            source: 'graticule',
            paint: { 'line-color': 'rgba(186, 230, 253, 0.13)', 'line-width': 0.7 },
          },
          {
            id: 'countries-fill',
            type: 'fill',
            source: 'countries',
            paint: { 'fill-color': ['get', 'atlasColor'], 'fill-opacity': 1 },
          },
          // El satélite aparece con fundido entre z12 y z15; antes no se descarga ninguna tesela.
          ...(SATELLITE_ENABLED
            ? [
                {
                  id: 'satellite',
                  type: 'raster' as const,
                  source: 'satellite',
                  minzoom: 11,
                  paint: {
                    'raster-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0, 15, 1] as maplibregl.ExpressionSpecification,
                  },
                },
              ]
            : []),
          {
            id: 'countries-border',
            type: 'line',
            source: 'countries',
            paint: {
              'line-color': '#07223e',
              'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.65, 4, 1.25, 7, 1.8],
              'line-opacity': [
                'interpolate', ['linear'], ['zoom'], 11, 0.85, 14, 0.15,
              ],
            },
          },
        ],
      },
    });

    return () => map.remove();
  }, [countries, graticule]);

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="globe-canvas-wrapper" />
      <div
        className="pointer-events-none absolute inset-x-0 flex justify-center px-4"
        style={{ top: 'calc(env(safe-area-inset-top, 0px) + 52px)' }}
      >
        <p className="rounded-full border border-white/10 bg-slate-950/70 px-3 py-1 text-[11px] text-slate-300 backdrop-blur-md">
          Historia · los puntos llegan en el siguiente paso
        </p>
      </div>
      {SATELLITE_ENABLED && (
        <p
          className="pointer-events-none absolute bottom-0 right-0 max-w-[80%] bg-slate-950/60 px-2 py-0.5 text-[10px] text-slate-300"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 2px)' }}
        >
          {SATELLITE_ATTRIBUTION}
        </p>
      )}
    </div>
  );
};

export default HistoryMap;
