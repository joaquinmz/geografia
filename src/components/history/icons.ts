// Iconos de los puntos de Historia: un dibujo blanco por tipo sobre un círculo del color de la categoría.
// Se dibujan en un canvas al cargar el mapa (sin archivos de imagen que descargar).

export const CATEGORY_META: Record<string, { label: string; labelEn: string; color: string }> = {
  monumentos: { label: 'Monumentos y patrimonio', labelEn: 'Monuments and heritage', color: '#d97706' },
  guerras: { label: 'Guerras y batallas', labelEn: 'Wars and battles', color: '#dc2626' },
  ciencia: { label: 'Ciencia', labelEn: 'Science', color: '#0891b2' },
  hitos: { label: 'Hitos históricos', labelEn: 'Historic milestones', color: '#7c3aed' },
  ingenieria: { label: 'Ingeniería', labelEn: 'Engineering', color: '#475569' },
  arte: { label: 'Arte, exploraciones y descubrimientos', labelEn: 'Art, exploration and discovery', color: '#db2777' },
};

// Trazos en una caja de 24×24 (líneas blancas).
const P: Record<string, string> = {
  torre: 'M12 2v3M9 21l3-16 3 16M7 21h10M9.5 13h5M10.7 8h2.6',
  ruinas: 'M3 20h18M3 9h18M5 9v11M9 9v11M13 9v11M17 9v11M7 9a2 2 0 0 1 2-3h6a2 2 0 0 1 2 3',
  piramide: 'M2 20h20L12 4zM7 20l5-8 5 8',
  templo: 'M3 21h18M4 10h16M12 3l9 7H3zM6 10v11M10 10v11M14 10v11M18 10v11',
  iglesia: 'M12 2v6M10 4h4M6 21V12l6-4 6 4v9M4 21h16M10 21v-4a2 2 0 0 1 4 0v4',
  mezquita: 'M4 21h16M6 21v-7a6 6 0 0 1 12 0v7M12 5v3M19 21V9M19 6v2M5 21V9M5 6v2',
  castillo: 'M3 21h18M5 21V8h2v2h2V8h2v2h2V8h2v2h2V8h2v13M10 21v-4h4v4',
  palacio: 'M2 21h20M4 21V11h16v10M12 3l8 5H4zM8 14v4M12 14v4M16 14v4',
  estatua: 'M8 21h8M9 21l1-8h4l1 8M12 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4M10 13l-2-4 4-2 3 1',
  muralla: 'M2 20h20M2 12h20M4 12V9h3v3M10.5 12V9h3v3M17 12V9h3v3M2 16h20',
  monumento: 'M12 2l2 4v13H10V6zM8 21h8M10 19h4',
  batalla: 'M5 3l14 14M19 3L5 17M3 19l3 2M21 19l-3 2M7 15l-2 2M17 15l2 2',
  naval: 'M12 3v12M8 6h8M5 15h14l-2 5H7zM12 3l5 9h-5',
  bombardeo: 'M12 3a4 4 0 0 1 4 4c3 0 5 2 5 5H3c0-3 2-5 5-5a4 4 0 0 1 4-4M10 12v9M14 12v9M8 21h8',
  campo: 'M3 21V7h18v14M3 11h18M7 7V3M17 7V3M7 21v-6M12 21v-6M17 21v-6',
  memorial: 'M12 3c-2 3-2 5 0 7 2-2 2-4 0-7M9 21V13h6v8M7 21h10',
  casa: 'M3 11l9-7 9 7M5 9.5V21h14V9.5M10 21v-6h4v6',
  observatorio: 'M3 21h18M5 21v-6a7 7 0 0 1 14 0v6M12 8l5-5M14 13v-3',
  laboratorio: 'M9 3h6M10 3v6L5 19a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7.5 15h9',
  universidad: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6',
  cohete: 'M12 2c3 3 4 7 4 11h-8c0-4 1-8 4-11M8 13l-3 4h3M16 13l3 4h-3M10 17l2 4 2-4M12 7v2',
  presa: 'M3 5h18M5 5l2 16h10l2-16M8 10h8M9 15h6',
  puente: 'M2 17h20M2 13h20M4 13a8 8 0 0 1 16 0M6 13v4M18 13v4M12 5v8',
  canal: 'M3 6h18M3 18h18M3 10c3-2 6 2 9 0s6-2 9 0M3 14c3-2 6 2 9 0s6-2 9 0',
  ferrocarril: 'M6 3h12v12H6zM6 9h12M9 15l-3 6M15 15l3 6M8 18h8',
  faro: 'M10 21l1-12h2l1 12M8 21h8M10 9V6h4v3M12 3v1M5 6l2 1M19 6l-2 1',
  museo: 'M3 21h18M5 10h14M12 3l8 5H4zM7 10v8M12 10v8M17 10v8M4 18h16',
  cueva: 'M2 20c1-9 5-15 10-15s9 6 10 15M8 20c0-4 2-7 4-7s4 3 4 7M7 9l2 1',
  barco: 'M12 2v13M12 3l6 9h-6M12 5l-5 7h5M3 16h18l-3 5H6z',
};

const SIZE = 40; // px lógicos; se dibuja a 2x para pantallas retina.

export function iconKey(cat: string, type: string) {
  return `${cat}:${P[type] ? type : 'monumento'}`;
}

/** Dibuja el icono y devuelve los datos de imagen que espera map.addImage. */
export function renderIcon(cat: string, type: string): ImageData {
  const ratio = 2;
  const px = SIZE * ratio;
  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(ratio, ratio);
  const color = CATEGORY_META[cat]?.color ?? '#334155';
  ctx.beginPath();
  ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 2, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.save();
  ctx.translate(8, 8); // caja de 24 en el centro de 40
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(new Path2D(P[type] ?? P.monumento));
  ctx.restore();
  return ctx.getImageData(0, 0, px, px);
}

export const ICON_PIXEL_RATIO = 2;
