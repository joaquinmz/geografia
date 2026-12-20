// Preguntas que se generan solas a partir de los datos de cada lugar (país y fecha de Wikidata):
// no hace falta IA y no se puede colar ningún dato inventado.
import { COUNTRIES } from '../../data/countries';
import type { Country } from '../../types/geo';
import type { HistoryPoint } from './types';

export interface Question {
  prompt: string;
  options: string[];
  answer: number;
}

export const COUNTRY_BY_ID = new Map<string, Country>(COUNTRIES.map((c) => [c.id, c]));

const ROMAN: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
const roman = (n: number) => ROMAN.reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, '');

/** Número de siglo con signo: 1815 → 19, -480 → -5. */
export const centuryOf = (y: number) => (y > 0 ? Math.ceil(y / 100) : -Math.ceil(-y / 100) || -1);
export const centuryLabel = (c: number) => (c > 0 ? `siglo ${roman(c)}` : `siglo ${roman(-c)} a. C.`);

function shuffle<T>(a: T[], rnd: () => number): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function withOptions(prompt: string, correct: string, wrong: string[], rnd: () => number): Question {
  const options = shuffle([correct, ...wrong.slice(0, 3)], rnd);
  return { prompt, options, answer: options.indexOf(correct) };
}

/** 1 o 2 preguntas sobre un lugar: en qué país está y en qué siglo ocurrió o se construyó. */
export function questionsFor(p: HistoryPoint, rnd: () => number = Math.random): Question[] {
  const qs: Question[] = [];
  const country = p.k ? COUNTRY_BY_ID.get(p.k) : undefined;
  if (country) {
    // Distractores de la misma subregión primero, para que no sea demasiado fácil.
    const near = shuffle(COUNTRIES.filter((c) => c.id !== country.id && c.subregion === country.subregion), rnd);
    const cont = shuffle(COUNTRIES.filter((c) => c.id !== country.id && c.continent === country.continent && c.subregion !== country.subregion), rnd);
    const wrong = [...near, ...cont].slice(0, 3).map((c) => c.name);
    if (wrong.length === 3) qs.push(withOptions('¿En qué país está?', country.name, wrong, rnd));
  }
  if (p.y0 != null) {
    const c = centuryOf(p.y0);
    const all = [c - 2, c - 1, c + 1, c + 2].filter((x) => x !== 0 && centuryOf(new Date().getFullYear()) >= x);
    const wrong = shuffle(all, rnd).slice(0, 3).map(centuryLabel);
    if (wrong.length === 3) qs.push(withOptions(p.c === 'guerras' || p.c === 'hitos' ? '¿En qué siglo ocurrió?' : '¿De qué siglo es?', centuryLabel(c), wrong, rnd));
  }
  return qs;
}

// Progreso guardado en el móvil: lugares vistos, preguntas acertadas y récord del juego.
const KEY = 'historia-progreso';
export interface Progress {
  seen: string[];
  correct: string[];
  bestWhere: number;
}
export function loadProgress(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (p && Array.isArray(p.seen)) return { seen: p.seen, correct: p.correct ?? [], bestWhere: p.bestWhere ?? 0 };
  } catch {
    /* sin progreso */
  }
  return { seen: [], correct: [], bestWhere: 0 };
}
export function saveProgress(update: (p: Progress) => Progress) {
  localStorage.setItem(KEY, JSON.stringify(update(loadProgress())));
}

/** Distancia en km entre dos puntos (lat/lon en grados). */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}
