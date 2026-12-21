// Idioma de toda la app (español o inglés), guardado en el móvil.
import { useSyncExternalStore } from 'react';

export type Lang = 'es' | 'en';
export type Text = { es: string; en: string };

const KEY = 'app-idioma';
let lang: Lang = (() => {
  try {
    return localStorage.getItem(KEY) === 'en' ? 'en' : 'es';
  } catch {
    return 'es';
  }
})();
const listeners = new Set<() => void>();

export const getLang = () => lang;
export function setLang(next: Lang) {
  lang = next;
  localStorage.setItem(KEY, next);
  document.documentElement.lang = next;
  listeners.forEach((l) => l());
}

/** Idioma actual; el componente se vuelve a pintar al cambiarlo. */
export function useLang(): Lang {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => lang,
  );
}

/** Elige el texto del idioma actual (o el español si falta el inglés). */
export const tr = (t: Text | string | undefined, l: Lang = lang) => (t == null ? '' : typeof t === 'string' ? t : t[l] || t.es);

/** Texto corto en los dos idiomas, para la interfaz: L('Salir', 'Exit'). */
export const L = (es: string, en: string) => (lang === 'en' ? en : es);

// Nombres de país en inglés: vienen del propio navegador (datos CLDR de Unicode), no inventados.
let regionNames: Intl.DisplayNames | null = null;
/** Nombre del país en el idioma actual, a partir de su código ISO de dos letras. */
export function countryName(esName: string, iso2?: string): string {
  if (lang === 'es' || !iso2) return esName;
  try {
    regionNames ??= new Intl.DisplayNames(['en'], { type: 'region' });
    return regionNames.of(iso2) || esName;
  } catch {
    return esName;
  }
}
