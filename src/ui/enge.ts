import { createContext, useContext } from 'react';

/**
 * Wie knapp ein Spielbildschirm gesetzt ist (DECISIONS.md „Kein Scrollen: Bildschirme passen sich
 * an“): 0 normal, 1 knapp (die Fassung für kleine Handys), 2 sehr knapp. Die Partie misst, ob der
 * Inhalt auf den Bildschirm passt, und zieht die Stufe an, wenn nicht (`useEinpassen`).
 */
export type Enge = 0 | 1 | 2;

/** Knapper als das wird nichts gesetzt: Danach bleibt nur Scrollen. */
export const ENGE_MAX: Enge = 2;

const EngeKontext = createContext<Enge>(0);

/** Gibt den Bausteinen eines Bildschirms seine Stufe vor. */
export const EngeProvider = EngeKontext.Provider;

/** Stufe des Bildschirms, auf dem der Baustein steht. Ohne Partie darum: 0. */
export function useEnge(): Enge {
  return useContext(EngeKontext);
}
