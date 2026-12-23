import type maplibregl from 'maplibre-gl';

/**
 * Relieve, ríos y lagos para el mapa de las clases: a esta escala el satélite no se ve (entra en el
 * zoom 11) y sin ellos el mapa es un color plano. No necesita clave ni cuenta:
 * - Alturas: Terrain Tiles, conjunto de datos abierto en AWS (Mapzen y otros, formato terrarium).
 * - Ríos y lagos: Natural Earth 1:50m, dominio público (scripts/history/water.mjs).
 * Si algo no carga, el mapa se queda como antes.
 */
const DEM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';

export interface ReliefStyle {
  water: string;
  shadow: string;
  light: string;
  relief: number;
  /** La clase ocurre antes de que existieran estas fronteras. */
  oldBorders?: boolean;
}

export const RELIEF_CREDITS = 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md';

const LAYERS = ['lesson-relief', 'lesson-lakes', 'lesson-rivers'];
const SOURCES = ['lesson-dem', 'lesson-water'];

/** Añade las capas por debajo de las fronteras y devuelve la función que las quita. */
export function addRelief(map: maplibregl.Map, st: ReliefStyle) {
  // El orden importa: tierra → países en color → sombras → agua → fronteras → flechas.
  const before = map.getLayer('countries-border') ? 'countries-border' : undefined;
  map.addSource('lesson-dem', {
    type: 'raster-dem',
    tiles: [DEM],
    encoding: 'terrarium',
    // Miden 256, pero así se piden de un nivel menos: la cuarta parte de teselas, y a esta escala no se nota.
    tileSize: 512,
    maxzoom: 10,
  });
  map.addSource('lesson-water', { type: 'geojson', data: '/history/water.json' });
  map.addLayer(
    {
      id: 'lesson-relief',
      type: 'hillshade',
      source: 'lesson-dem',
      paint: {
        'hillshade-exaggeration': st.relief,
        'hillshade-shadow-color': st.shadow,
        'hillshade-highlight-color': st.light,
        'hillshade-accent-color': st.shadow,
        'hillshade-illumination-direction': 315,
      },
    },
    before,
  );
  map.addLayer(
    {
      id: 'lesson-lakes',
      type: 'fill',
      source: 'lesson-water',
      filter: ['==', ['get', 't'], 'lake'],
      paint: { 'fill-color': st.water },
    },
    before,
  );
  map.addLayer(
    {
      id: 'lesson-rivers',
      type: 'line',
      source: 'lesson-water',
      // De lejos solo los grandes ríos; los demás aparecen al acercarse.
      filter: ['all', ['==', ['get', 't'], 'river'], ['<=', ['get', 'r'], ['step', ['zoom'], 2, 3, 4, 4.5, 6]]],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': st.water,
        'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.6, 5, 1.6, 8, 3],
        // De cerca se notan los trazos rectos de un mapa hecho para verse de lejos.
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 7.5, 0.85, 8.8, 0],
      },
    },
    before,
  );
  // Las fronteras son las de hoy: en una clase anterior a 1900 se quedan en segundo plano.
  const border = map.getPaintProperty('countries-border', 'line-opacity');
  if (st.oldBorders) map.setPaintProperty('countries-border', 'line-opacity', 0.28);
  return () => {
    if (map.getLayer('countries-border')) map.setPaintProperty('countries-border', 'line-opacity', border);
    for (const l of LAYERS) if (map.getLayer(l)) map.removeLayer(l);
    for (const s of SOURCES) if (map.getSource(s)) map.removeSource(s);
  };
}
