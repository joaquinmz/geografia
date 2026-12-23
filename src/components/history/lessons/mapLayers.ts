import type maplibregl from 'maplibre-gl';
import { arrowHeadImage } from './arrows';
import { addBorders } from './borders';
import { adaptQuality } from './quality';
import { addRelief } from './relief';

export type Borders = ReturnType<typeof addBorders>;

const POINT_LAYERS = [1, 2, 3, 4].map((r) => `history-points-r${r}`);

const STYLES = {
  slate: { ocean: '#0b3a66', land: '#3a4f63', border: '#0a1626', grid: 'rgba(186, 230, 253, 0.10)', water: '#3d78a8', shadow: '#0b1626', light: '#9fb4c4', relief: 0.55 },
  parchment: { ocean: '#8fb3bd', land: '#e7d3a4', border: '#8a6a3c', grid: 'rgba(120, 85, 40, 0.18)', water: '#6f9fae', shadow: '#7a5426', light: '#fff6dc', relief: 0.55 },
  night: { ocean: '#020617', land: '#253247', border: '#475569', grid: 'rgba(148, 163, 184, 0.08)', water: '#2b5583', shadow: '#01040c', light: '#6b7f99', relief: 0.6 },
} as const;

/** Convierte el globo en el mapa de las clases (relieve, fronteras, flechas). `remove` lo deja como estaba. */
export function setupLessonMap(map: maplibregl.Map, style: keyof typeof STYLES, oldBorders: boolean) {
  if (!map.hasImage('lesson-head')) map.addImage('lesson-head', arrowHeadImage(), { sdf: true, pixelRatio: 2 });
  const empty: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
  map.addSource('lesson-arrows', { type: 'geojson', data: empty });
  map.addSource('lesson-heads', { type: 'geojson', data: empty });
  map.addSource('lesson-pulse', { type: 'geojson', data: empty });
  const before = map.getLayer('countries-border') ? 'countries-border' : undefined;
  map.addLayer(
    {
      id: 'lesson-highlight',
      type: 'fill',
      source: 'countries',
      filter: ['in', ['get', 'countryId'], ['literal', []]],
      paint: { 'fill-color': '#f59e0b', 'fill-opacity': 0.85, 'fill-opacity-transition': { duration: 0 } },
    },
    before,
  );
  map.addLayer({
    id: 'lesson-arrows-glow',
    type: 'line',
    source: 'lesson-arrows',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': ['get', 'color'], 'line-width': 12, 'line-blur': 8, 'line-opacity': ['*', 0.5, ['get', 'o']] },
  });
  map.addLayer({
    id: 'lesson-arrows-line',
    type: 'line',
    source: 'lesson-arrows',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    filter: ['!=', ['get', 'dashed'], true],
    paint: { 'line-color': ['get', 'color'], 'line-width': 3.8, 'line-opacity': ['get', 'o'] },
  });
  map.addLayer({
    id: 'lesson-arrows-dash',
    type: 'line',
    source: 'lesson-arrows',
    layout: { 'line-cap': 'butt', 'line-join': 'round' },
    filter: ['==', ['get', 'dashed'], true],
    paint: { 'line-color': ['get', 'color'], 'line-width': 3, 'line-opacity': ['get', 'o'], 'line-dasharray': [2, 1.5] },
  });
  map.addLayer({
    id: 'lesson-pulse',
    type: 'circle',
    source: 'lesson-pulse',
    paint: {
      'circle-color': '#fffbeb',
      'circle-radius': ['+', 1.5, ['*', 2.8, ['get', 'o']]],
      'circle-blur': 0.5,
      'circle-opacity': ['get', 'o'],
      'circle-pitch-alignment': 'map',
    },
  });
  map.addLayer({
    id: 'lesson-heads',
    type: 'symbol',
    source: 'lesson-heads',
    layout: {
      'icon-image': 'lesson-head',
      'icon-size': 0.8,
      'icon-rotate': ['get', 'rot'],
      'icon-rotation-alignment': 'map',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
    paint: { 'icon-color': ['get', 'color'], 'icon-opacity': ['get', 'o'] },
  });
  for (const l of POINT_LAYERS) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', 'none');
  const st = STYLES[style];
  const saved = {
    fill: map.getPaintProperty('countries-fill', 'fill-color'),
    ocean: map.getPaintProperty('ocean', 'background-color'),
    border: map.getPaintProperty('countries-border', 'line-color'),
    grid: map.getPaintProperty('graticule', 'line-color'),
  };
  map.setPaintProperty('countries-fill', 'fill-color', st.land);
  map.setPaintProperty('ocean', 'background-color', st.ocean);
  map.setPaintProperty('countries-border', 'line-color', st.border);
  map.setPaintProperty('graticule', 'line-color', st.grid);
  map.addLayer(
    {
      id: 'lesson-zones',
      type: 'fill',
      source: 'countries',
      filter: ['in', ['get', 'countryId'], ['literal', []]],
      paint: { 'fill-color': '#f59e0b', 'fill-opacity': 0.72 },
    },
    before,
  );
  const removeRelief = addRelief(map, { ...st, oldBorders });
  const borders = addBorders(map, st.shadow === STYLES.parchment.shadow ? '#6b4a1e' : '#cbd5e1');
  const restoreQuality = adaptQuality(map);
  const remove = () => {
    restoreQuality();
    borders.remove();
    removeRelief();
    map.setPaintProperty('countries-fill', 'fill-color', saved.fill ?? ['get', 'atlasColor']);
    map.setPaintProperty('ocean', 'background-color', saved.ocean ?? '#0b4b83');
    map.setPaintProperty('countries-border', 'line-color', saved.border ?? '#07223e');
    map.setPaintProperty('graticule', 'line-color', saved.grid ?? 'rgba(186, 230, 253, 0.13)');
    if (map.getLayer('lesson-zones')) map.removeLayer('lesson-zones');
    for (const l of ['lesson-heads', 'lesson-pulse', 'lesson-arrows-dash', 'lesson-arrows-line', 'lesson-arrows-glow', 'lesson-highlight'])
      if (map.getLayer(l)) map.removeLayer(l);
    for (const s of ['lesson-arrows', 'lesson-heads', 'lesson-pulse']) if (map.getSource(s)) map.removeSource(s);
    for (const l of POINT_LAYERS) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', 'visible');
  };
  return { borders, remove };
}
