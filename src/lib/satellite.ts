import type { RasterSourceSpecification } from 'maplibre-gl';

/**
 * Imágenes de satélite (Esri World Imagery) para el zoom máximo de Historia.
 * Necesita una clave de ArcGIS restringida por dominio en VITE_ESRI_API_KEY.
 * Sin clave la sección funciona igual, solo que sin capa de satélite.
 */
const KEY = import.meta.env.VITE_ESRI_API_KEY as string | undefined;

export const SATELLITE_ENABLED = Boolean(KEY);

export const SATELLITE_ATTRIBUTION =
  'Imágenes: Esri, Maxar, Earthstar Geographics y la comunidad de usuarios de GIS';

export const satelliteSource: RasterSourceSpecification = {
  type: 'raster',
  tiles: [
    `https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=${KEY ?? ''}`,
  ],
  tileSize: 256,
  maxzoom: 18,
};
