import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { ArrowRight, Languages, Pause, Play, RotateCcw, RotateCw, X } from 'lucide-react';
import { L, tr, useLang, type Lang, type Text } from '../../../lib/i18n';
import { cumulative, easeInOut, partial, smoothPath } from './arrows';
import { BORDERS_CREDITS, bordersOf } from './borders';
import { clamp, clockText, frameTransform, glide, mapFrame, type Film, type FilmShot } from './film';
import { setupLessonMap, type Borders } from './mapLayers';
import { RELIEF_CREDITS } from './relief';
import type { Lesson, LngLat } from './types';

const FADE = 0.7;
const SUBS_KEY = 'historia-subtitulos';
const ROUTE = '#b91c1c';

interface Props {
  map: maplibregl.Map;
  film: Film;
  lesson: Lesson;
  onClose: () => void;
  onDone: () => void;
  next?: { title: Text; open: () => void };
}

/**
 * Clase en formato documental. Todo lo que se ve se calcula a partir del reloj del audio (cámara, cuadros, mapa,
 * rutas y subtítulos), así que la imagen va siempre con la voz y pausar o saltar no necesita nada especial.
 * Se narra en inglés; los subtítulos y rótulos, en inglés o en español.
 */
export const FilmPlayer: React.FC<Props> = ({ map, film, lesson, onClose, onDone, next }) => {
  useLang();
  const [subs, setSubs] = useState<Lang>(() => (localStorage.getItem(SUBS_KEY) === 'es' ? 'es' : 'en'));
  const say = (t: Text) => tr(t, subs);
  const audio = useRef<HTMLAudioElement>(null);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [paused, setPaused] = useState(true);
  const [ui, setUi] = useState(false);
  const [idx, setIdx] = useState(0);
  const [line, setLine] = useState<FilmShot['lines'][number] | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const [choice, setChoice] = useState<{ shot: number; option: number } | null>(null);
  const answered = useRef(new Set<number>());
  const { shots } = film;
  const shot = shots[idx];
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  // ---------- Mapa ----------
  const borders = useRef<Borders | null>(null);
  const marks = useRef<{ el: HTMLElement; label?: Text; shot: number; at: number }[]>([]);
  useEffect(() => {
    document.body.classList.add('lesson-open', 'lesson-parchment');
    map.stop();
    const layers = setupLessonMap(map, 'parchment', true);
    borders.current = layers.borders;
    const pins = shots.flatMap((s, i) =>
      (s.map?.marks ?? []).map((m, j, all) => {
        const el = document.createElement('div');
        el.innerHTML = '<div class="lesson-marker"><span class="lesson-marker-dot"></span><span class="lesson-marker-label"></span></div>';
        el.style.display = 'none';
        marks.current.push({ el, label: m.label, shot: i, at: (j + 1) / all.length });
        return new maplibregl.Marker({ element: el, anchor: 'left', offset: [-7, 0] }).setLngLat(m.at).addTo(map);
      }),
    );
    return () => {
      pins.forEach((p) => p.remove());
      marks.current = [];
      borders.current = null;
      layers.remove();
      document.body.classList.remove('lesson-open', 'lesson-parchment');
    };
  }, [map, shots]);
  useEffect(() => {
    localStorage.setItem(SUBS_KEY, subs);
    for (const m of marks.current) m.el.querySelector('.lesson-marker-label')!.textContent = m.label ? tr(m.label, subs) : '';
  }, [map, shots, subs]);

  const routes = useMemo(
    () =>
      shots.flatMap((s, i) => {
        const route = s.map?.route;
        if (!route) return [];
        const all = Array.isArray(route[0][0]) ? (route as LngLat[][]) : [route as LngLat[]];
        return all.map((points) => {
          const path = smoothPath(points);
          return { shot: i, path, acc: cumulative(path) };
        });
      }),
    [shots],
  );

  // ---------- Cada fotograma ----------
  const images = useRef<Record<number, HTMLImageElement | null>>({});
  const videos = useRef<Record<number, HTMLVideoElement | null>>({});
  const layers = useRef<Record<number, HTMLDivElement | null>>({});
  const bar = useRef<HTMLDivElement>(null);
  const shownYear = useRef<number | null>(null);
  const drawn = useRef('');
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const a = audio.current;
      if (!a) return;
      const t = a.currentTime;
      let i = shots.findIndex((s) => t < s.t1);
      if (i < 0) i = shots.length - 1;

      // La pregunta se hace al final de su plano, y el audio espera.
      const q = shots[i].ask && !answered.current.has(i) && t > shots[i].t1 - 0.12 ? i : null;
      if (q != null && !a.paused) {
        a.pause();
        setAsking(q);
      }
      setIdx(i);
      setLine(shots[i].lines.find((l) => t >= l.t0 - 0.05 && t < l.t1 + 0.3)?? null);
      if (bar.current) bar.current.style.transform = `scaleX(${t / film.duration})`;

      const view = { w: window.innerWidth, h: window.innerHeight };
      for (const [key, el] of Object.entries(layers.current)) {
        const n = Number(key);
        const s = shots[n];
        if (!el || !s) continue;
        const img = images.current[n];
        const hard = (m: number) => shots[m]?.cut === 'hit';
        const fadeIn = n === 0 || hard(n) ? Number(t >= s.t0) : clamp((t - s.t0 + FADE / 2) / FADE);
        // Bajo un cuadro nuevo el anterior se queda entero: si se fundieran los dos se vería el mapa por debajo.
        const covered = shots[n + 1] && !shots[n + 1].map;
        const out = hard(n + 1) ? Number(t < s.t1) : covered ? Number(t < s.t1 + FADE / 2) : clamp((s.t1 + FADE / 2 - t) / FADE);
        const o = Math.min(fadeIn, out);
        el.style.opacity = String(o);
        el.style.visibility = o ? 'visible' : 'hidden';
        if (o && img?.naturalWidth && s.from) {
          const k = calm ? 0.5 : glide(clamp((t - s.t0 + FADE / 2) / (s.t1 - s.t0 + FADE)));
          img.style.transform = frameTransform(s.from, s.to ?? s.from, k, { w: img.naturalWidth, h: img.naturalHeight }, view);
        }
      }

      for (const [key, v] of Object.entries(videos.current)) {
        const s = shots[Number(key)];
        if (!v || !s) continue;
        const on = t > s.t0 - FADE / 2 && t < s.t1 + FADE / 2;
        const at = (s.start ?? 0) + Math.max(0, t - s.t0 + FADE / 2);
        // Solo se corrige si se separa de la voz: saltar a cada fotograma lo haría ir a tirones.
        if (v.readyState && Math.abs(v.currentTime - at) > 0.5 && !v.seeking) v.currentTime = at;
        if (on && !a.paused && v.paused) void v.play().catch(() => {});
        if ((!on || a.paused) && !v.paused) v.pause();
      }

      // El mapa se coloca mientras aún lo tapa el cuadro anterior, para que llegue ya cargado.
      const m = shots[i].map && t > shots[i].t0 - 1 ? i : shots[i + 1]?.map && t > shots[i].t0 + FADE ? i + 1 : null;
      if (m == null) return;
      const s = shots[m];
      const spec = s.map!;
      const k = calm ? 1 : clamp((t - s.t0) / (s.t1 - s.t0));
      const [lon, lat, zoom] = mapFrame(spec.from, spec.to, easeInOut(k));
      // En pantallas anchas cabe más mundo: se acerca un poco.
      const wide = view.w > view.h ? 0.7 : 0;
      if (shownYear.current !== spec.year) {
        shownYear.current = spec.year;
        void bordersOf(spec.year, film.heroes).then((b) => {
          if (shownYear.current !== spec.year) return;
          borders.current?.neighbours(b.rest, true);
          borders.current?.heroes(b.heroes);
        });
      }
      const go = clamp((k - 0.04) / 0.56);
      const state = `${m}|${go.toFixed(4)}|${lon.toFixed(4)}|${lat.toFixed(4)}|${zoom.toFixed(3)}|${view.w}|${view.h}`;
      if (state === drawn.current) return;
      drawn.current = state;
      map.jumpTo({ center: [lon, lat], zoom: zoom + wide, bearing: 0, pitch: 0, padding: { top: view.h * 0.08, bottom: view.h * 0.26, left: 0, right: 0 } });
      const lines: GeoJSON.Feature[] = [];
      const heads: GeoJSON.Feature[] = [];
      let since = m;
      while (since > 0 && !shots[since].map?.clear) since--;
      for (const r of routes) {
        if (r.shot < since) continue;
        const f = r.shot < m ? 1 : r.shot === m ? easeInOut(go) : 0;
        if (!f) continue;
        const p = partial(r.path, r.acc, f);
        // Lo ya andado se queda dibujado, más tenue: al final se ve el viaje entero.
        const properties = { color: ROUTE, o: r.shot === m ? 1 : 0.5, rot: p.bearing };
        lines.push({ type: 'Feature', properties, geometry: { type: 'LineString', coordinates: p.coords } });
        if (r.shot === m) heads.push({ type: 'Feature', properties, geometry: { type: 'Point', coordinates: p.tip } });
      }
      (map.getSource('lesson-arrows') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: lines });
      (map.getSource('lesson-heads') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: heads });
      for (const p of marks.current) p.el.style.display = p.shot === m && easeInOut(go) >= p.at - 0.02 ? '' : 'none';
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [map, shots, routes, film, calm]);

  // ---------- Controles ----------
  const play = useCallback(() => {
    setStarted(true);
    void audio.current?.play().catch(() => setPaused(true));
  }, []);
  const toggle = useCallback(() => {
    if (asking != null) return;
    if (audio.current?.paused) play();
    else audio.current?.pause();
  }, [asking, play]);
  const seek = useCallback((to: number) => {
    const a = audio.current;
    if (!a) return;
    a.currentTime = clamp(to, 0, film.duration - 0.1);
    setAsking(null);
    setEnded(false);
  }, [film.duration]);
  const answer = (option: number) => {
    if (asking == null) return;
    answered.current.add(asking);
    setChoice({ shot: asking, option });
    setAsking(null);
    play();
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = audio.current?.currentTime ?? 0;
      if (e.key === 'Escape') onClose();
      else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        toggle();
      } else if (e.key === 'ArrowRight') seek(t + 10);
      else if (e.key === 'ArrowLeft') seek(t - 10);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose, toggle, seek]);
  // Los controles se esconden solos mientras se ve.
  useEffect(() => {
    if (!ui || paused) return;
    const id = setTimeout(() => setUi(false), 3000);
    return () => clearTimeout(id);
  }, [ui, paused, idx]);

  const chapter = [...shots.slice(0, idx + 1)].reverse().find((s) => s.chapter);
  const chapterNew = chapter === shot;
  const source = shot.video ? film.videos?.[shot.video] : shot.image ? film.images[shot.image] : null;
  const big = shot.quote && line?.en.startsWith('“');
  const echo = choice?.shot === idx - 1 ? shots[choice.shot].ask?.options[choice.option].echo : null;
  const near = shots.map((s, n) => ({ s, n })).filter(({ s, n }) => !s.map && Math.abs(n - idx) <= 2);
  const btn = 'pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-950/70 text-white transition hover:bg-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300';

  return (
    <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden" role="dialog" aria-label={tr(lesson.title)}>
      <audio
        ref={audio}
        src={`/history/films/${film.id}.mp3`}
        preload="auto"
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onEnded={() => {
          setEnded(true);
          onDone();
        }}
      />

      {near.map(({ s, n }) => (
        <div key={n} ref={(el) => void (layers.current[n] = el)} className="absolute inset-0 overflow-hidden bg-black" style={{ opacity: 0, zIndex: n + 1 }}>
          {s.image && (
            <img ref={(el) => void (images.current[n] = el)} src={film.images[s.image].url} alt="" className="absolute left-0 top-0 max-w-none origin-top-left will-change-transform" />
          )}
          {s.video && film.videos?.[s.video] && (
            <video
              ref={(el) => void (videos.current[n] = el)}
              src={film.videos[s.video].url}
              muted
              playsInline
              preload="auto"
              className="absolute inset-0 h-full w-full object-cover"
              onError={(e) => (e.currentTarget.style.display = 'none')}
            />
          )}
          {s.title && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 px-6 text-center">
              <h2 className="font-serif text-5xl font-bold leading-tight text-white sm:text-7xl">{say(s.title)}</h2>
              <p className="mt-4 font-serif text-xl italic text-amber-200 sm:text-2xl">{s.subtitle && say(s.subtitle)}</p>
            </div>
          )}
        </div>
      ))}

      <div className="absolute inset-0" style={{ zIndex: 60 }}>
        <div className="lesson-vignette absolute inset-0" />
        <div className="doc-subs-bg absolute inset-x-0 bottom-0 h-[38%]" />
        {!calm && <div className="film-grain absolute inset-0" />}

        <button type="button" aria-label={L('Mostrar los mandos', 'Show controls')} className="pointer-events-auto absolute inset-0 h-full w-full cursor-default" onClick={() => setUi((u) => !u)} />

        {/* Dónde y cuándo estamos */}
        {started && !ended && !shot.title && (
          <div className="absolute inset-x-5 top-0" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 18px)' }}>
            {chapterNew && (
              <p key={`c${shot.t0}`} className="film-line font-serif text-2xl font-semibold text-white [text-shadow:0_0_3px_rgba(0,0,0,0.95),0_2px_14px_rgba(0,0,0,0.95)]">{say(shot.chapter!)}</p>
            )}
            {shot.map?.date && (
              <p key={shot.t0} className="film-line w-fit rounded-lg bg-slate-950/70 px-3 py-1 font-serif text-xl font-semibold text-amber-200">{say(shot.map.date)}</p>
            )}
            {source && !chapterNew && <p key={source.file} className="film-line w-fit max-w-[80%] rounded-lg bg-slate-950/60 px-2.5 py-1 text-xs leading-snug text-white">{say(source.caption)}</p>}
          </div>
        )}

        {/* Lo que se dice */}
        {started && !ended && line && asking == null && (
          <div className="absolute inset-x-0 bottom-0 px-6 text-center" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 72px)' }}>
            {echo && !big && <p className="mb-2 text-sm font-semibold text-amber-200">{say(echo)}</p>}
            <p key={line.t0} lang={subs} className={`film-line doc-sub mx-auto max-w-xl text-balance text-white ${big ? 'font-serif text-3xl font-semibold italic leading-snug' : 'text-lg font-medium leading-snug sm:text-xl'}`}>{say(line)}</p>
          </div>
        )}

        {/* Portada */}
        {!started && (
          <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center gap-6 bg-slate-950/70 px-6 text-center">
            <div>
              <h2 className="font-serif text-4xl font-bold text-white sm:text-6xl">{tr(lesson.title)}</h2>
              <p className="mt-2 text-base text-slate-200">{L('Documental en inglés', 'Documentary in English')}, {Math.round(film.duration / 60)} {L('minutos', 'minutes')}</p>
            </div>
            <button type="button" autoFocus onClick={play} className="flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3.5 text-base font-bold text-slate-950 transition hover:bg-amber-300">
              <Play size={18} aria-hidden="true" /> {L('Ver', 'Watch')}
            </button>
            <div className="flex gap-2" role="group" aria-label={L('Subtítulos', 'Subtitles')}>
              {(['en', 'es'] as const).map((l) => (
                <button key={l} type="button" aria-pressed={subs === l} onClick={() => setSubs(l)} className={`min-h-11 rounded-xl border px-4 text-sm font-semibold transition ${subs === l ? 'border-amber-300 text-amber-200' : 'border-white/25 text-slate-200 hover:border-white/50'}`}>
                  {l === 'en' ? L('Subtítulos en inglés', 'English subtitles') : L('En español', 'Spanish')}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Decisión */}
        {asking != null && (
          <div className="pointer-events-auto absolute inset-0 flex flex-col justify-end bg-slate-950/60 px-5" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 64px)' }}>
            <div className="film-line mx-auto w-full max-w-md">
              <p className="mb-4 text-center font-serif text-3xl font-semibold text-white">{say(shots[asking].ask!.q)}</p>
              <div className="grid gap-3">
                {shots[asking].ask!.options.map((o, k) => (
                  <button key={o.text.en} type="button" onClick={() => answer(k)} className="rounded-xl border border-white/25 bg-slate-900 px-5 py-4 text-base font-semibold text-white transition hover:border-amber-300 hover:bg-slate-800">
                    {say(o.text)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Final */}
        {ended && (
          <div className="pointer-events-auto absolute inset-0 overflow-y-auto bg-slate-950/90 px-6 py-16">
            <div className="mx-auto max-w-lg">
              <h2 className="font-serif text-3xl font-bold text-white">{tr(lesson.title)}</h2>
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" onClick={() => { answered.current.clear(); setChoice(null); seek(0); play(); }} className="flex items-center gap-2 rounded-xl border border-white/25 bg-slate-900 px-4 py-3 text-sm font-semibold text-white">
                  <RotateCcw size={16} aria-hidden="true" /> {L('Volver a verla', 'Watch again')}
                </button>
                {next && (
                  <button type="button" onClick={next.open} className="flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950">
                    {tr(next.title)} <ArrowRight size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
              <h3 className="mt-8 text-sm font-semibold text-slate-200">{L('De dónde sale', 'Sources')}</h3>
              <ul className="mt-2 space-y-1 text-sm text-slate-300">
                {lesson.sources.map((s) => (
                  <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="underline">{s.title}</a> (Wikipedia, {s.lang === 'es' ? L('español', 'Spanish') : L('inglés', 'English')})</li>
                ))}
              </ul>
              <h3 className="mt-6 text-sm font-semibold text-slate-200">{L('Imágenes', 'Images')}</h3>
              <ul className="mt-2 space-y-1 text-sm text-slate-300">
                {[...Object.values(film.images), ...Object.values(film.videos ?? {})].map((im) => (
                  <li key={im.url}><a href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(im.file)}`} target="_blank" rel="noreferrer" className="underline">{tr(im.caption)}</a>. {im.author}, {im.license}</li>
                ))}
              </ul>
              {film.music && (
                <>
                  <h3 className="mt-6 text-sm font-semibold text-slate-200">{L('Música', 'Music')}</h3>
                  <ul className="mt-2 space-y-1 text-sm text-slate-300">
                    {film.music.map((m) => (
                      <li key={m.url}><a href={m.url} target="_blank" rel="noreferrer" className="underline">{m.title}</a>. {m.author}, {m.license}</li>
                    ))}
                  </ul>
                </>
              )}
              <p className="mt-6 text-sm text-slate-400">
                {L('Voz sintética. Mapa: ', 'Synthetic voice. Map: ')}<a href={BORDERS_CREDITS} target="_blank" rel="noreferrer" className="underline">{L('fronteras de Cliopatria (CC BY 4.0)', 'Cliopatria borders (CC BY 4.0)')}</a> {L('y', 'and')} <a href={RELIEF_CREDITS} target="_blank" rel="noreferrer" className="underline">{L('relieve', 'relief')}</a>. {L('Las fronteras antiguas son una reconstrucción.', 'Ancient borders are a reconstruction.')}
              </p>
            </div>
          </div>
        )}

        {/* Mandos */}
        {(ui || paused || ended) && (
          <button type="button" onClick={onClose} aria-label={L('Cerrar', 'Close')} className={`${btn} absolute right-4`} style={{ top: 'calc(env(safe-area-inset-top, 0px) + 14px)' }}>
            <X size={20} aria-hidden="true" />
          </button>
        )}
        {started && !ended && asking == null && (ui || paused) && (
          <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center justify-center gap-8">
            <button type="button" onClick={() => seek((audio.current?.currentTime ?? 0) - 10)} aria-label={L('10 segundos atrás', 'Back 10 seconds')} className={btn}><RotateCcw size={20} aria-hidden="true" /></button>
            <button type="button" onClick={toggle} aria-label={paused ? L('Seguir', 'Play') : L('Pausa', 'Pause')} className={`${btn} !h-16 !w-16`}>{paused ? <Play size={28} aria-hidden="true" /> : <Pause size={28} aria-hidden="true" />}</button>
            <button type="button" onClick={() => seek((audio.current?.currentTime ?? 0) + 10)} aria-label={L('10 segundos adelante', 'Forward 10 seconds')} className={btn}><RotateCw size={20} aria-hidden="true" /></button>
          </div>
        )}
        {started && !ended && (
          <div className="absolute inset-x-5 flex items-center gap-3" style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 14px)' }}>
            <div
              className="pointer-events-auto relative flex h-8 flex-1 cursor-pointer items-center"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                seek(((e.clientX - r.left) / r.width) * film.duration);
              }}
            >
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/25">
                <div ref={bar} className="h-full w-full origin-left bg-amber-400" style={{ transform: 'scaleX(0)' }} />
              </div>
            </div>
            {(ui || paused) && <span className="text-xs tabular-nums text-white/80">{clockText(shot.t0)} / {clockText(film.duration)}</span>}
            <button
              type="button"
              onClick={() => setSubs(subs === 'en' ? 'es' : 'en')}
              aria-label={subs === 'en' ? L('Subtítulos en español', 'Spanish subtitles') : L('Subtítulos en inglés', 'English subtitles')}
              className="pointer-events-auto flex h-11 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-white/90 transition hover:text-white"
            >
              <Languages size={16} aria-hidden="true" /> {subs.toUpperCase()}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
