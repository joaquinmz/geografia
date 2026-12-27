// Fichas del Atlas 3D: un archivo por país en public/atlas/<ISO2>.json, que se pide al tocarlo.
import type { Text } from '../../lib/i18n';

export interface AtlasLanguage {
  name: Text;
  /** official = en todo el país; regional = oficial en una parte; spoken = se habla sin ser oficial. */
  status: 'official' | 'regional' | 'spoken';
  /** Porcentaje aproximado de hablantes, si hay dato. */
  share?: number;
}

export interface AtlasCountry {
  languages: AtlasLanguage[];
  languagesNote?: Text;
  now: Text;
  history: Text;
  milestone: { year: Text | string; title: Text; text: Text };
  wikipedia: { es?: string; en: string };
  /** Mes en que se redactó, AAAA-MM. */
  updated: string;
}

const cache = new Map<string, Promise<AtlasCountry>>();

export function loadAtlasCountry(iso2: string): Promise<AtlasCountry> {
  let p = cache.get(iso2);
  if (!p) {
    p = fetch(`/atlas/${iso2}.json`).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<AtlasCountry>;
    });
    // Un fallo de red no se guarda: al volver a tocar el país se intenta otra vez.
    p.catch(() => cache.delete(iso2));
    cache.set(iso2, p);
  }
  return p;
}
