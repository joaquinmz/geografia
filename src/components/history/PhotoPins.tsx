import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { CATEGORY_META } from './icons';
import type { HistoryPoint } from './types';

// Pines con foto de los lugares más importantes que se ven en pantalla: el globo parece un álbum.
// Se eligen por importancia y sin solaparse; al mover el mapa se recalculan.

const MAX_PINS = 14;
const MIN_GAP = 74; // px entre pines

interface Props {
  map: maplibregl.Map;
  points: HistoryPoint[];
  visible: (p: HistoryPoint) => boolean;
  onSelect: (p: HistoryPoint) => void;
}

export function PhotoPins({ map, points, visible, onSelect }: Props) {
  const markers = useRef(new Map<string, maplibregl.Marker>());
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const updateRef = useRef<() => void>(() => {});

  useEffect(() => {
    const candidates = points.filter((p) => p.p && p.r <= 2);
    const current = markers.current;

    const make = (p: HistoryPoint) => {
      // El contenedor lo mueve MapLibre (con transform); la animación va en el hijo para no pisarlo.
      const el = document.createElement('button');
      el.className = 'photo-pin-wrap';
      const inner = document.createElement('span');
      inner.className = p.r === 1 ? 'photo-pin photo-pin-top' : 'photo-pin';
      inner.style.setProperty('--glow-delay', `${(Math.random() * 3).toFixed(2)}s`);
      inner.style.setProperty('--pin-color', CATEGORY_META[p.c]?.color ?? '#0ea5e9');
      el.setAttribute('aria-label', p.n);
      const img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.src = p.p!;
      img.onerror = () => img.replaceWith(Object.assign(document.createElement('span'), { className: 'photo-pin-fallback', textContent: p.n.slice(0, 1) }));
      const label = document.createElement('span');
      label.className = 'photo-pin-label';
      label.textContent = p.n;
      inner.append(img, label);
      el.append(inner);
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectRef.current(p);
      });
      return new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([p.lon, p.lat]);
    };

    const update = () => {
      const zoom = map.getZoom();
      const { width, height } = map.getCanvas().getBoundingClientRect();
      const center = map.getCenter();
      const chosen: { p: HistoryPoint; x: number; y: number }[] = [];
      // Lejos solo los de rango 1; de cerca también los de rango 2.
      const maxRank = zoom < 2.6 ? 1 : 2;
      for (const p of candidates) {
        if (chosen.length >= MAX_PINS) break;
        if (p.r > maxRank || !visibleRef.current(p)) continue;
        // En el globo, descartar lo que queda en la cara oculta.
        const dLon = ((p.lon - center.lng + 540) % 360) - 180;
        const cosAng = Math.sin((p.lat * Math.PI) / 180) * Math.sin((center.lat * Math.PI) / 180) + Math.cos((p.lat * Math.PI) / 180) * Math.cos((center.lat * Math.PI) / 180) * Math.cos((dLon * Math.PI) / 180);
        if (cosAng < 0.25) continue;
        const { x, y } = map.project([p.lon, p.lat]);
        if (x < 30 || y < 90 || x > width - 30 || y > height - 20) continue;
        if (chosen.some((c) => Math.hypot(c.x - x, c.y - y) < MIN_GAP)) continue;
        chosen.push({ p, x, y });
      }
      const keep = new Set(chosen.map((c) => c.p.id));
      for (const [id, m] of current) if (!keep.has(id)) { m.remove(); current.delete(id); }
      for (const { p } of chosen) if (!current.has(p.id)) current.set(p.id, make(p).addTo(map));
    };

    updateRef.current = update;
    update();
    map.on('moveend', update);
    return () => {
      map.off('moveend', update);
      for (const m of current.values()) m.remove();
      current.clear();
    };
  }, [map, points]);

  // Al cambiar el filtro (capas o año), recalcular como mucho 4 veces por segundo.
  const pending = useRef(0);
  useEffect(() => {
    if (pending.current) return;
    pending.current = window.setTimeout(() => {
      pending.current = 0;
      updateRef.current();
    }, 250);
  }, [visible]);
  useEffect(() => () => clearTimeout(pending.current), []);

  return null;
}
