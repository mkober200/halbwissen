/** Was die Joker der laufenden Runde für die Bildschirme bedeuten (SPEC 8). */
import { createContext, useContext, useEffect } from 'react';

import { zeigeHinweis } from '@/ui/HinweisEinblendung';

import type { SpielerId } from '@/engine/typen';

export type JokerWirkung = {
  /** Wer in dieser Runde nur die halbe Zeit hat. */
  halbiert: ReadonlySet<SpielerId>;
  /** Name dessen, der die Zeit halbiert hat, je Getroffenem (für den Hinweis). */
  halbiertVon?: ReadonlyMap<SpielerId, string>;
  /** Wessen Gewinne und Verluste doppelt zählen. */
  doppelt: ReadonlySet<SpielerId>;
};

const LEER: JokerWirkung = { halbiert: new Set(), halbiertVon: new Map(), doppelt: new Set() };

export const JokerKontext = createContext<JokerWirkung>(LEER);

export function useJokerWirkung(): JokerWirkung {
  return useContext(JokerKontext);
}

/**
 * Zeigt dem Getroffenen beim Beginn seines Zugs kurz oben „Mia hat deine Zeit halbiert!“
 * (Lars 24.12.2026, DECISIONS.md „Entscheidungen nach dem Lobby-Test“). Einmal pro Zug.
 */
export function useHalbiertHinweis(spieler: SpielerId, aktiv: boolean): void {
  const { halbiert, halbiertVon } = useJokerWirkung();
  const name = aktiv && halbiert.has(spieler) ? (halbiertVon?.get(spieler) ?? null) : null;
  useEffect(() => {
    if (name) zeigeHinweis('joker.deineZeitHalbiert', { name });
  }, [name]);
}
