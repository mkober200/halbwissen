import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import de from './de.json';
import recht from './recht.de.json';

/** Version 1 ist nur Deutsch. Englisch folgt später als en.json (SPEC 1, 22). */
export const SPRACHEN = ['de'] as const;
export type Sprache = (typeof SPRACHEN)[number];
export const STANDARDSPRACHE: Sprache = 'de';

export const resources = {
  // Rechtstexte (Datenschutz, Impressum, Nutzungsbedingungen, Lizenzen) in eigener Datei.
  de: { translation: de, recht },
} as const;

/** Wählt die Gerätesprache, falls unterstützt, sonst Deutsch. */
export function waehleSprache(sprachcodes: readonly (string | null | undefined)[]): Sprache {
  for (const code of sprachcodes) {
    const treffer = SPRACHEN.find((sprache) => sprache === code);
    if (treffer) return treffer;
  }
  return STANDARDSPRACHE;
}

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources,
  lng: waehleSprache(getLocales().map((locale) => locale.languageCode)),
  fallbackLng: STANDARDSPRACHE,
  interpolation: { escapeValue: false },
  initAsync: false,
});

export default i18n;
