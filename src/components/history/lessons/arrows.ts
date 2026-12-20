// Flechas animadas sobre el mapa: una curva suave que pasa por los puntos del recorrido
// y crece poco a poco, con una punta que gira según la dirección.
import type { LngLat } from './types';

/** Curva de Catmull-Rom por los puntos (en grados, sin saltar el antimeridiano). */
export function smoothPath(path: LngLat[], perSegment = 40): LngLat[] {
  if (path.length < 2) return path;
  // Desenrollar longitudes para que 170 → -170 sea un paso de 20° y no de 340°.
  const pts: LngLat[] = [path[0]];
  for (let i = 1; i < path.length; i++) {
    let lon = path[i][0];
    const prev = pts[i - 1][0];
    while (lon - prev > 180) lon -= 360;
    while (lon - prev < -180) lon += 360;
    pts.push([lon, path[i][1]]);
  }
  const out: LngLat[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    for (let s = 0; s < perSegment; s++) {
      const t = s / perSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Longitud acumulada aproximada (en grados ajustados por latitud) de cada punto. */
export function cumulative(line: LngLat[]) {
  const acc = [0];
  for (let i = 1; i < line.length; i++) {
    const [x0, y0] = line[i - 1];
    const [x1, y1] = line[i];
    const k = Math.cos((((y0 + y1) / 2) * Math.PI) / 180);
    acc.push(acc[i - 1] + Math.hypot((x1 - x0) * k, y1 - y0));
  }
  return acc;
}

/** Parte de la línea hasta la fracción f (0–1) y rumbo de la punta en grados. */
export function partial(line: LngLat[], acc: number[], f: number): { coords: LngLat[]; tip: LngLat; bearing: number } {
  const total = acc[acc.length - 1] || 1;
  const target = Math.max(0, Math.min(1, f)) * total;
  let i = 1;
  while (i < acc.length - 1 && acc[i] < target) i++;
  const seg = acc[i] - acc[i - 1] || 1;
  const t = Math.max(0, Math.min(1, (target - acc[i - 1]) / seg));
  const a = line[i - 1];
  const b = line[i];
  const tip: LngLat = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const coords = [...line.slice(0, i), tip];
  const k = Math.cos((tip[1] * Math.PI) / 180);
  const bearing = (Math.atan2((b[0] - a[0]) * k, b[1] - a[1]) * 180) / Math.PI;
  return { coords, tip, bearing };
}

export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** Punta de flecha blanca (se colorea con icon-color porque es SDF). */
export function arrowHeadImage(size = 48) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(size / 2, size * 0.08);
  ctx.lineTo(size * 0.9, size * 0.86);
  ctx.lineTo(size / 2, size * 0.66);
  ctx.lineTo(size * 0.1, size * 0.86);
  ctx.closePath();
  ctx.fill();
  return ctx.getImageData(0, 0, size, size);
}
