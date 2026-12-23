import type maplibregl from 'maplibre-gl';

/**
 * Ajusta el mapa a lo que aguanta el móvil. Lo que pesa es dibujar píxeles, no el código:
 *   0 · hasta 2 píxeles por punto (en pantallas de 3 no se aprecia la diferencia y son menos de la mitad)
 *   1 · menos nitidez
 *   2 · además, sin relieve
 * Se mira cuánto tarda cada fotograma con la cámara en marcha y se baja un nivel si
 * dos tramos seguidos de segundo y medio no llegan a 30 por segundo (uno suelto puede ser una descarga).
 * Con el ahorro de datos del móvil activado no se baja el relieve.
 */
const KEY = 'historia-mapa-nivel';
const SLOW_MS = 34;
const WINDOW_MS = 1500;

export function adaptQuality(map: maplibregl.Map) {
  const own = map.getPixelRatio();
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  let level = saveData ? 2 : Number(sessionStorage.getItem(KEY)) || 0;
  const apply = () => {
    map.setPixelRatio(Math.min(own, level ? 1.3 : 2));
    if (map.getLayer('lesson-relief')) map.setLayoutProperty('lesson-relief', 'visibility', level > 1 ? 'none' : 'visible');
  };
  apply();

  let raf = 0;
  let last = 0;
  let deltas: number[] = [];
  let time = 0;
  let slow = 0;
  const tick = (t: number) => {
    const d = t - last;
    last = t;
    // Con la cámara quieta no se redibuja, y un salto enorme es la pestaña en segundo plano.
    if (map.isMoving() && d < 1000) {
      deltas.push(d);
      time += d;
    }
    if (time >= WINDOW_MS && deltas.length > 5) {
      const median = deltas.sort((a, b) => a - b)[deltas.length >> 1];
      slow = median > SLOW_MS ? slow + 1 : 0;
      deltas = [];
      time = 0;
      if (slow > 1) {
        slow = 0;
        level++;
        sessionStorage.setItem(KEY, String(level));
        apply();
      }
    }
    if (level < 2) raf = requestAnimationFrame(tick);
  };
  if (level < 2) raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    map.setPixelRatio(own);
  };
}
