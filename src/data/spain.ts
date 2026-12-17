import { City, SpainSubdivision } from '../types/geo';

// 17 Comunidades Autónomas + 2 Ciudades Autónomas (INE codes matching es-atlas/es/autonomous_regions.json)
export const SPAIN_CCAA: SpainSubdivision[] = [
  { id: 'es-ca-01', ineCode: '01', kind: 'ccaa', name: 'Andalucía', capital: 'Sevilla', capitalCoords: [-5.98, 37.39], center: [-4.58, 37.46], parentName: 'España', zone: 'centro-sur', populationM: 8.6, areaKm2: 87599 },
  { id: 'es-ca-02', ineCode: '02', kind: 'ccaa', name: 'Aragón', capital: 'Zaragoza', capitalCoords: [-0.88, 41.65], center: [-0.66, 41.52], parentName: 'España', zone: 'norte', populationM: 1.35, areaKm2: 47720 },
  { id: 'es-ca-03', ineCode: '03', kind: 'ccaa', name: 'Asturias', capital: 'Oviedo', capitalCoords: [-5.85, 43.36], center: [-5.99, 43.3], parentName: 'España', zone: 'norte', populationM: 1.01, areaKm2: 10604 },
  { id: 'es-ca-04', ineCode: '04', kind: 'ccaa', name: 'Islas Baleares', capital: 'Palma', capitalCoords: [2.65, 39.57], center: [2.95, 39.62], parentName: 'España', zone: 'centro-sur', populationM: 1.22, areaKm2: 4992 },
  { id: 'es-ca-05', ineCode: '05', kind: 'ccaa', name: 'Canarias', capital: 'Las Palmas / Santa Cruz', capitalCoords: [-15.43, 28.12], center: [-15.7, 28.25], parentName: 'España', zone: 'centro-sur', populationM: 2.23, areaKm2: 7447 },
  { id: 'es-ca-06', ineCode: '06', kind: 'ccaa', name: 'Cantabria', capital: 'Santander', capitalCoords: [-3.81, 43.46], center: [-4.03, 43.2], parentName: 'España', zone: 'norte', populationM: 0.59, areaKm2: 5321 },
  { id: 'es-ca-07', ineCode: '07', kind: 'ccaa', name: 'Castilla y León', capital: 'Valladolid', capitalCoords: [-4.72, 41.65], center: [-4.78, 41.75], parentName: 'España', zone: 'centro-sur', populationM: 2.39, areaKm2: 94224 },
  { id: 'es-ca-08', ineCode: '08', kind: 'ccaa', name: 'Castilla-La Mancha', capital: 'Toledo', capitalCoords: [-4.02, 39.86], center: [-3.0, 39.6], parentName: 'España', zone: 'centro-sur', populationM: 2.1, areaKm2: 79461 },
  { id: 'es-ca-09', ineCode: '09', kind: 'ccaa', name: 'Cataluña', capital: 'Barcelona', capitalCoords: [2.17, 41.39], center: [1.52, 41.82], parentName: 'España', zone: 'norte', populationM: 8.01, areaKm2: 32108 },
  { id: 'es-ca-10', ineCode: '10', kind: 'ccaa', name: 'Comunidad Valenciana', capital: 'Valencia', capitalCoords: [-0.38, 39.47], center: [-0.55, 39.45], parentName: 'España', zone: 'centro-sur', populationM: 5.32, areaKm2: 23255 },
  { id: 'es-ca-11', ineCode: '11', kind: 'ccaa', name: 'Extremadura', capital: 'Mérida', capitalCoords: [-6.34, 38.92], center: [-6.15, 39.18], parentName: 'España', zone: 'centro-sur', populationM: 1.05, areaKm2: 41634 },
  { id: 'es-ca-12', ineCode: '12', kind: 'ccaa', name: 'Galicia', capital: 'Santiago de Compostela', capitalCoords: [-8.54, 42.88], center: [-7.9, 42.75], parentName: 'España', zone: 'norte', populationM: 2.7, areaKm2: 29575 },
  { id: 'es-ca-13', ineCode: '13', kind: 'ccaa', name: 'Comunidad de Madrid', capital: 'Madrid', capitalCoords: [-3.7, 40.42], center: [-3.71, 40.48], parentName: 'España', zone: 'centro-sur', populationM: 7.0, areaKm2: 8028 },
  { id: 'es-ca-14', ineCode: '14', kind: 'ccaa', name: 'Región de Murcia', capital: 'Murcia', capitalCoords: [-1.13, 37.99], center: [-1.48, 38.0], parentName: 'España', zone: 'centro-sur', populationM: 1.57, areaKm2: 11314 },
  { id: 'es-ca-15', ineCode: '15', kind: 'ccaa', name: 'Navarra', capital: 'Pamplona', capitalCoords: [-1.64, 42.81], center: [-1.65, 42.66], parentName: 'España', zone: 'norte', populationM: 0.68, areaKm2: 10391 },
  { id: 'es-ca-16', ineCode: '16', kind: 'ccaa', name: 'País Vasco', capital: 'Vitoria-Gasteiz', capitalCoords: [-2.67, 42.85], center: [-2.62, 43.0], parentName: 'España', zone: 'norte', populationM: 2.23, areaKm2: 7234 },
  { id: 'es-ca-17', ineCode: '17', kind: 'ccaa', name: 'La Rioja', capital: 'Logroño', capitalCoords: [-2.45, 42.47], center: [-2.52, 42.28], parentName: 'España', zone: 'norte', populationM: 0.32, areaKm2: 5045 },
  { id: 'es-ca-18', ineCode: '18', kind: 'ccaa', name: 'Ceuta', capital: 'Ceuta', capitalCoords: [-5.32, 35.89], center: [-5.32, 35.89], parentName: 'España', zone: 'centro-sur', needsPin: true, populationM: 0.083, areaKm2: 20 },
  { id: 'es-ca-19', ineCode: '19', kind: 'ccaa', name: 'Melilla', capital: 'Melilla', capitalCoords: [-2.94, 35.29], center: [-2.94, 35.29], parentName: 'España', zone: 'centro-sur', needsPin: true, populationM: 0.085, areaKm2: 12 },
];

// 50 Provincias + Ceuta y Melilla (INE codes matching es-atlas/es/provinces.json)
export const SPAIN_PROVINCES: SpainSubdivision[] = [
  { id: 'es-pr-01', ineCode: '01', kind: 'province', name: 'Álava', capital: 'Vitoria-Gasteiz', capitalCoords: [-2.67, 42.85], center: [-2.72, 42.84], parentName: 'País Vasco', zone: 'norte', populationM: 0.34, areaKm2: 3037 },
  { id: 'es-pr-02', ineCode: '02', kind: 'province', name: 'Albacete', capital: 'Albacete', capitalCoords: [-1.86, 38.99], center: [-1.98, 38.83], parentName: 'Castilla-La Mancha', zone: 'centro-sur', populationM: 0.39, areaKm2: 14926 },
  { id: 'es-pr-03', ineCode: '03', kind: 'province', name: 'Alicante', capital: 'Alicante', capitalCoords: [-0.49, 38.35], center: [-0.56, 38.48], parentName: 'Comunidad Valenciana', zone: 'centro-sur', populationM: 1.99, areaKm2: 5817 },
  { id: 'es-pr-04', ineCode: '04', kind: 'province', name: 'Almería', capital: 'Almería', capitalCoords: [-2.46, 36.84], center: [-2.35, 37.2], parentName: 'Andalucía', zone: 'centro-sur', populationM: 0.76, areaKm2: 8775 },
  { id: 'es-pr-05', ineCode: '05', kind: 'province', name: 'Ávila', capital: 'Ávila', capitalCoords: [-4.7, 40.66], center: [-4.95, 40.57], parentName: 'Castilla y León', zone: 'centro-sur', populationM: 0.16, areaKm2: 8050 },
  { id: 'es-pr-06', ineCode: '06', kind: 'province', name: 'Badajoz', capital: 'Badajoz', capitalCoords: [-6.97, 38.88], center: [-6.14, 38.7], parentName: 'Extremadura', zone: 'centro-sur', populationM: 0.67, areaKm2: 21766 },
  { id: 'es-pr-07', ineCode: '07', kind: 'province', name: 'Islas Baleares', capital: 'Palma', capitalCoords: [2.65, 39.57], center: [2.95, 39.62], parentName: 'Islas Baleares', zone: 'centro-sur', populationM: 1.22, areaKm2: 4992 },
  { id: 'es-pr-08', ineCode: '08', kind: 'province', name: 'Barcelona', capital: 'Barcelona', capitalCoords: [2.17, 41.39], center: [1.98, 41.68], parentName: 'Cataluña', zone: 'norte', populationM: 5.88, areaKm2: 7728 },
  { id: 'es-pr-09', ineCode: '09', kind: 'province', name: 'Burgos', capital: 'Burgos', capitalCoords: [-3.7, 42.34], center: [-3.6, 42.37], parentName: 'Castilla y León', zone: 'centro-sur', populationM: 0.36, areaKm2: 14292 },
  { id: 'es-pr-10', ineCode: '10', kind: 'province', name: 'Cáceres', capital: 'Cáceres', capitalCoords: [-6.37, 39.48], center: [-6.16, 39.71], parentName: 'Extremadura', zone: 'centro-sur', populationM: 0.39, areaKm2: 19868 },
  { id: 'es-pr-11', ineCode: '11', kind: 'province', name: 'Cádiz', capital: 'Cádiz', capitalCoords: [-6.29, 36.53], center: [-5.77, 36.55], parentName: 'Andalucía', zone: 'centro-sur', populationM: 1.25, areaKm2: 7440 },
  { id: 'es-pr-12', ineCode: '12', kind: 'province', name: 'Castellón', capital: 'Castellón de la Plana', capitalCoords: [-0.04, 39.99], center: [-0.15, 40.23], parentName: 'Comunidad Valenciana', zone: 'centro-sur', populationM: 0.62, areaKm2: 6636 },
  { id: 'es-pr-13', ineCode: '13', kind: 'province', name: 'Ciudad Real', capital: 'Ciudad Real', capitalCoords: [-3.93, 38.99], center: [-3.83, 38.92], parentName: 'Castilla-La Mancha', zone: 'centro-sur', populationM: 0.49, areaKm2: 19813 },
  { id: 'es-pr-14', ineCode: '14', kind: 'province', name: 'Córdoba', capital: 'Córdoba', capitalCoords: [-4.78, 37.89], center: [-4.81, 37.99], parentName: 'Andalucía', zone: 'centro-sur', populationM: 0.77, areaKm2: 13771 },
  { id: 'es-pr-15', ineCode: '15', kind: 'province', name: 'La Coruña', capital: 'La Coruña', capitalCoords: [-8.41, 43.36], center: [-8.46, 43.13], parentName: 'Galicia', zone: 'norte', populationM: 1.13, areaKm2: 7950 },
  { id: 'es-pr-16', ineCode: '16', kind: 'province', name: 'Cuenca', capital: 'Cuenca', capitalCoords: [-2.14, 40.07], center: [-2.19, 39.89], parentName: 'Castilla-La Mancha', zone: 'centro-sur', populationM: 0.2, areaKm2: 17140 },
  { id: 'es-pr-17', ineCode: '17', kind: 'province', name: 'Gerona', capital: 'Gerona', capitalCoords: [2.82, 41.98], center: [2.68, 42.13], parentName: 'Cataluña', zone: 'norte', populationM: 0.82, areaKm2: 5910 },
  { id: 'es-pr-18', ineCode: '18', kind: 'province', name: 'Granada', capital: 'Granada', capitalCoords: [-3.6, 37.18], center: [-3.27, 37.31], parentName: 'Andalucía', zone: 'centro-sur', populationM: 0.94, areaKm2: 12647 },
  { id: 'es-pr-19', ineCode: '19', kind: 'province', name: 'Guadalajara', capital: 'Guadalajara', capitalCoords: [-3.16, 40.63], center: [-2.62, 40.81], parentName: 'Castilla-La Mancha', zone: 'centro-sur', populationM: 0.28, areaKm2: 12214 },
  { id: 'es-pr-20', ineCode: '20', kind: 'province', name: 'Guipúzcoa', capital: 'San Sebastián', capitalCoords: [-1.98, 43.32], center: [-2.16, 43.14], parentName: 'País Vasco', zone: 'norte', populationM: 0.73, areaKm2: 1980 },
  { id: 'es-pr-21', ineCode: '21', kind: 'province', name: 'Huelva', capital: 'Huelva', capitalCoords: [-6.94, 37.26], center: [-6.83, 37.58], parentName: 'Andalucía', zone: 'centro-sur', populationM: 0.53, areaKm2: 10128 },
  { id: 'es-pr-22', ineCode: '22', kind: 'province', name: 'Huesca', capital: 'Huesca', capitalCoords: [-0.41, 42.14], center: [-0.07, 42.2], parentName: 'Aragón', zone: 'norte', populationM: 0.23, areaKm2: 15636 },
  { id: 'es-pr-23', ineCode: '23', kind: 'province', name: 'Jaén', capital: 'Jaén', capitalCoords: [-3.79, 37.78], center: [-3.44, 38.01], parentName: 'Andalucía', zone: 'centro-sur', populationM: 0.62, areaKm2: 13496 },
  { id: 'es-pr-24', ineCode: '24', kind: 'province', name: 'León', capital: 'León', capitalCoords: [-5.57, 42.6], center: [-5.84, 42.62], parentName: 'Castilla y León', zone: 'centro-sur', populationM: 0.45, areaKm2: 15581 },
  { id: 'es-pr-25', ineCode: '25', kind: 'province', name: 'Lérida', capital: 'Lérida', capitalCoords: [0.62, 41.62], center: [1.05, 42.05], parentName: 'Cataluña', zone: 'norte', populationM: 0.45, areaKm2: 12172 },
  { id: 'es-pr-26', ineCode: '26', kind: 'province', name: 'La Rioja', capital: 'Logroño', capitalCoords: [-2.45, 42.47], center: [-2.52, 42.28], parentName: 'La Rioja', zone: 'norte', populationM: 0.32, areaKm2: 5045 },
  { id: 'es-pr-27', ineCode: '27', kind: 'province', name: 'Lugo', capital: 'Lugo', capitalCoords: [-7.56, 43.01], center: [-7.45, 43.0], parentName: 'Galicia', zone: 'norte', populationM: 0.33, areaKm2: 9856 },
  { id: 'es-pr-28', ineCode: '28', kind: 'province', name: 'Madrid', capital: 'Madrid', capitalCoords: [-3.7, 40.42], center: [-3.71, 40.48], parentName: 'Comunidad de Madrid', zone: 'centro-sur', populationM: 7.0, areaKm2: 8028 },
  { id: 'es-pr-29', ineCode: '29', kind: 'province', name: 'Málaga', capital: 'Málaga', capitalCoords: [-4.42, 36.72], center: [-4.72, 36.81], parentName: 'Andalucía', zone: 'centro-sur', populationM: 1.77, areaKm2: 7306 },
  { id: 'es-pr-30', ineCode: '30', kind: 'province', name: 'Murcia', capital: 'Murcia', capitalCoords: [-1.13, 37.99], center: [-1.48, 38.0], parentName: 'Región de Murcia', zone: 'centro-sur', populationM: 1.57, areaKm2: 11314 },
  { id: 'es-pr-31', ineCode: '31', kind: 'province', name: 'Navarra', capital: 'Pamplona', capitalCoords: [-1.64, 42.81], center: [-1.65, 42.66], parentName: 'Navarra', zone: 'norte', populationM: 0.68, areaKm2: 10391 },
  { id: 'es-pr-32', ineCode: '32', kind: 'province', name: 'Orense', capital: 'Orense', capitalCoords: [-7.86, 42.34], center: [-7.59, 42.2], parentName: 'Galicia', zone: 'norte', populationM: 0.3, areaKm2: 7273 },
  { id: 'es-pr-33', ineCode: '33', kind: 'province', name: 'Asturias', capital: 'Oviedo', capitalCoords: [-5.85, 43.36], center: [-5.99, 43.3], parentName: 'Asturias', zone: 'norte', populationM: 1.01, areaKm2: 10604 },
  { id: 'es-pr-34', ineCode: '34', kind: 'province', name: 'Palencia', capital: 'Palencia', capitalCoords: [-4.53, 42.01], center: [-4.53, 42.37], parentName: 'Castilla y León', zone: 'centro-sur', populationM: 0.16, areaKm2: 8052 },
  { id: 'es-pr-35', ineCode: '35', kind: 'province', name: 'Las Palmas', capital: 'Las Palmas de Gran Canaria', capitalCoords: [-15.43, 28.12], center: [-14.2, 28.45], parentName: 'Canarias', zone: 'centro-sur', populationM: 1.16, areaKm2: 4066 },
  { id: 'es-pr-36', ineCode: '36', kind: 'province', name: 'Pontevedra', capital: 'Pontevedra', capitalCoords: [-8.64, 42.43], center: [-8.5, 42.45], parentName: 'Galicia', zone: 'norte', populationM: 0.95, areaKm2: 4495 },
  { id: 'es-pr-37', ineCode: '37', kind: 'province', name: 'Salamanca', capital: 'Salamanca', capitalCoords: [-5.66, 40.97], center: [-6.06, 40.81], parentName: 'Castilla y León', zone: 'centro-sur', populationM: 0.33, areaKm2: 12350 },
  { id: 'es-pr-38', ineCode: '38', kind: 'province', name: 'Santa Cruz de Tenerife', capital: 'Santa Cruz de Tenerife', capitalCoords: [-16.25, 28.47], center: [-16.65, 28.29], parentName: 'Canarias', zone: 'centro-sur', populationM: 1.07, areaKm2: 3381 },
  { id: 'es-pr-39', ineCode: '39', kind: 'province', name: 'Cantabria', capital: 'Santander', capitalCoords: [-3.81, 43.46], center: [-4.03, 43.2], parentName: 'Cantabria', zone: 'norte', populationM: 0.59, areaKm2: 5321 },
  { id: 'es-pr-40', ineCode: '40', kind: 'province', name: 'Segovia', capital: 'Segovia', capitalCoords: [-4.12, 40.95], center: [-4.05, 41.17], parentName: 'Castilla y León', zone: 'centro-sur', populationM: 0.16, areaKm2: 6921 },
  { id: 'es-pr-41', ineCode: '41', kind: 'province', name: 'Sevilla', capital: 'Sevilla', capitalCoords: [-5.98, 37.39], center: [-5.68, 37.44], parentName: 'Andalucía', zone: 'centro-sur', populationM: 1.97, areaKm2: 14036 },
  { id: 'es-pr-42', ineCode: '42', kind: 'province', name: 'Soria', capital: 'Soria', capitalCoords: [-2.47, 41.76], center: [-2.58, 41.62], parentName: 'Castilla y León', zone: 'centro-sur', populationM: 0.09, areaKm2: 10306 },
  { id: 'es-pr-43', ineCode: '43', kind: 'province', name: 'Tarragona', capital: 'Tarragona', capitalCoords: [1.25, 41.12], center: [0.88, 41.13], parentName: 'Cataluña', zone: 'norte', populationM: 0.86, areaKm2: 6303 },
  { id: 'es-pr-44', ineCode: '44', kind: 'province', name: 'Teruel', capital: 'Teruel', capitalCoords: [-1.11, 40.35], center: [-0.82, 40.66], parentName: 'Aragón', zone: 'norte', populationM: 0.14, areaKm2: 14810 },
  { id: 'es-pr-45', ineCode: '45', kind: 'province', name: 'Toledo', capital: 'Toledo', capitalCoords: [-4.02, 39.86], center: [-4.14, 39.79], parentName: 'Castilla-La Mancha', zone: 'centro-sur', populationM: 0.74, areaKm2: 15370 },
  { id: 'es-pr-46', ineCode: '46', kind: 'province', name: 'Valencia', capital: 'Valencia', capitalCoords: [-0.38, 39.47], center: [-0.79, 39.36], parentName: 'Comunidad Valenciana', zone: 'centro-sur', populationM: 2.71, areaKm2: 10807 },
  { id: 'es-pr-47', ineCode: '47', kind: 'province', name: 'Valladolid', capital: 'Valladolid', capitalCoords: [-4.72, 41.65], center: [-4.77, 41.63], parentName: 'Castilla y León', zone: 'centro-sur', populationM: 0.53, areaKm2: 8110 },
  { id: 'es-pr-48', ineCode: '48', kind: 'province', name: 'Vizcaya', capital: 'Bilbao', capitalCoords: [-2.93, 43.26], center: [-2.96, 43.23], parentName: 'País Vasco', zone: 'norte', populationM: 1.16, areaKm2: 2217 },
  { id: 'es-pr-49', ineCode: '49', kind: 'province', name: 'Zamora', capital: 'Zamora', capitalCoords: [-5.74, 41.5], center: [-5.98, 41.73], parentName: 'Castilla y León', zone: 'centro-sur', populationM: 0.17, areaKm2: 10561 },
  { id: 'es-pr-50', ineCode: '50', kind: 'province', name: 'Zaragoza', capital: 'Zaragoza', capitalCoords: [-0.88, 41.65], center: [-1.09, 41.62], parentName: 'Aragón', zone: 'norte', populationM: 0.98, areaKm2: 17274 },
  { id: 'es-pr-51', ineCode: '51', kind: 'province', name: 'Ceuta', capital: 'Ceuta', capitalCoords: [-5.32, 35.89], center: [-5.32, 35.89], parentName: 'Ceuta', zone: 'centro-sur', needsPin: true, populationM: 0.083, areaKm2: 20 },
  { id: 'es-pr-52', ineCode: '52', kind: 'province', name: 'Melilla', capital: 'Melilla', capitalCoords: [-2.94, 35.29], center: [-2.94, 35.29], parentName: 'Melilla', zone: 'centro-sur', needsPin: true, populationM: 0.085, areaKm2: 12 },
];

export const SPAIN_SUBDIVISIONS_BY_ID: Record<string, SpainSubdivision> = Object.fromEntries(
  [...SPAIN_CCAA, ...SPAIN_PROVINCES].map((s) => [s.id, s])
);

export const SPAIN_CCAA_BY_INE: Record<string, SpainSubdivision> = Object.fromEntries(
  SPAIN_CCAA.map((s) => [s.ineCode, s])
);

export const SPAIN_PROVINCES_BY_INE: Record<string, SpainSubdivision> = Object.fromEntries(
  SPAIN_PROVINCES.map((s) => [s.ineCode, s])
);

// Principales ciudades de España para el modo Ciudades cuando se juega en España
export const SPAIN_CITIES: City[] = [
  { id: 'es-city-madrid', name: 'Madrid', countryId: '724', countryName: 'Comunidad de Madrid', iso2: 'ES', coords: [-3.7, 40.42], continent: 'europa', subregion: 'europa-sur', isCapital: true, populationM: 3.3 },
  { id: 'es-city-barcelona', name: 'Barcelona', countryId: '724', countryName: 'Cataluña', iso2: 'ES', coords: [2.17, 41.39], continent: 'europa', subregion: 'europa-sur', populationM: 1.66 },
  { id: 'es-city-valencia', name: 'Valencia', countryId: '724', countryName: 'Comunidad Valenciana', iso2: 'ES', coords: [-0.38, 39.47], continent: 'europa', subregion: 'europa-sur', populationM: 0.81 },
  { id: 'es-city-sevilla', name: 'Sevilla', countryId: '724', countryName: 'Andalucía', iso2: 'ES', coords: [-5.98, 37.39], continent: 'europa', subregion: 'europa-sur', populationM: 0.68 },
  { id: 'es-city-zaragoza', name: 'Zaragoza', countryId: '724', countryName: 'Aragón', iso2: 'ES', coords: [-0.88, 41.65], continent: 'europa', subregion: 'europa-sur', populationM: 0.68 },
  { id: 'es-city-malaga', name: 'Málaga', countryId: '724', countryName: 'Andalucía', iso2: 'ES', coords: [-4.42, 36.72], continent: 'europa', subregion: 'europa-sur', populationM: 0.59 },
  { id: 'es-city-murcia', name: 'Murcia', countryId: '724', countryName: 'Región de Murcia', iso2: 'ES', coords: [-1.13, 37.99], continent: 'europa', subregion: 'europa-sur', populationM: 0.47 },
  { id: 'es-city-palma', name: 'Palma', countryId: '724', countryName: 'Islas Baleares', iso2: 'ES', coords: [2.65, 39.57], continent: 'europa', subregion: 'europa-sur', populationM: 0.42 },
  { id: 'es-city-las-palmas', name: 'Las Palmas de Gran Canaria', countryId: '724', countryName: 'Canarias', iso2: 'ES', coords: [-15.43, 28.12], continent: 'europa', subregion: 'europa-sur', populationM: 0.38 },
  { id: 'es-city-bilbao', name: 'Bilbao', countryId: '724', countryName: 'País Vasco', iso2: 'ES', coords: [-2.93, 43.26], continent: 'europa', subregion: 'europa-sur', populationM: 0.35 },
  { id: 'es-city-alicante', name: 'Alicante', countryId: '724', countryName: 'Comunidad Valenciana', iso2: 'ES', coords: [-0.49, 38.35], continent: 'europa', subregion: 'europa-sur', populationM: 0.35 },
  { id: 'es-city-cordoba', name: 'Córdoba', countryId: '724', countryName: 'Andalucía', iso2: 'ES', coords: [-4.78, 37.89], continent: 'europa', subregion: 'europa-sur', populationM: 0.32 },
  { id: 'es-city-valladolid', name: 'Valladolid', countryId: '724', countryName: 'Castilla y León', iso2: 'ES', coords: [-4.72, 41.65], continent: 'europa', subregion: 'europa-sur', populationM: 0.3 },
  { id: 'es-city-vigo', name: 'Vigo', countryId: '724', countryName: 'Galicia', iso2: 'ES', coords: [-8.72, 42.24], continent: 'europa', subregion: 'europa-sur', populationM: 0.29 },
  { id: 'es-city-gijon', name: 'Gijón', countryId: '724', countryName: 'Asturias', iso2: 'ES', coords: [-5.66, 43.54], continent: 'europa', subregion: 'europa-sur', populationM: 0.27 },
  { id: 'es-city-granada', name: 'Granada', countryId: '724', countryName: 'Andalucía', iso2: 'ES', coords: [-3.6, 37.18], continent: 'europa', subregion: 'europa-sur', populationM: 0.23 },
  { id: 'es-city-vitoria', name: 'Vitoria-Gasteiz', countryId: '724', countryName: 'País Vasco', iso2: 'ES', coords: [-2.67, 42.85], continent: 'europa', subregion: 'europa-sur', populationM: 0.25 },
  { id: 'es-city-coruna', name: 'La Coruña', countryId: '724', countryName: 'Galicia', iso2: 'ES', coords: [-8.41, 43.36], continent: 'europa', subregion: 'europa-sur', populationM: 0.25 },
  { id: 'es-city-oviedo', name: 'Oviedo', countryId: '724', countryName: 'Asturias', iso2: 'ES', coords: [-5.85, 43.36], continent: 'europa', subregion: 'europa-sur', populationM: 0.22 },
  { id: 'es-city-tenerife', name: 'Santa Cruz de Tenerife', countryId: '724', countryName: 'Canarias', iso2: 'ES', coords: [-16.25, 28.47], continent: 'europa', subregion: 'europa-sur', populationM: 0.21 },
  { id: 'es-city-pamplona', name: 'Pamplona', countryId: '724', countryName: 'Navarra', iso2: 'ES', coords: [-1.64, 42.81], continent: 'europa', subregion: 'europa-sur', populationM: 0.21 },
  { id: 'es-city-san-sebastian', name: 'San Sebastián', countryId: '724', countryName: 'País Vasco', iso2: 'ES', coords: [-1.98, 43.32], continent: 'europa', subregion: 'europa-sur', populationM: 0.19 },
  { id: 'es-city-santander', name: 'Santander', countryId: '724', countryName: 'Cantabria', iso2: 'ES', coords: [-3.81, 43.46], continent: 'europa', subregion: 'europa-sur', populationM: 0.17 },
  { id: 'es-city-salamanca', name: 'Salamanca', countryId: '724', countryName: 'Castilla y León', iso2: 'ES', coords: [-5.66, 40.97], continent: 'europa', subregion: 'europa-sur', populationM: 0.14 },
  { id: 'es-city-toledo', name: 'Toledo', countryId: '724', countryName: 'Castilla-La Mancha', iso2: 'ES', coords: [-4.02, 39.86], continent: 'europa', subregion: 'europa-sur', populationM: 0.086 },
  { id: 'es-city-santiago', name: 'Santiago de Compostela', countryId: '724', countryName: 'Galicia', iso2: 'ES', coords: [-8.54, 42.88], continent: 'europa', subregion: 'europa-sur', populationM: 0.099 },
];

export const SPAIN_CITIES_BY_ID: Record<string, City> = Object.fromEntries(
  SPAIN_CITIES.map((c) => [c.id, c])
);
