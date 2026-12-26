import { createContext, useContext } from 'react';

/**
 * Wie knapp ein Spielbildschirm gesetzt ist (DECISIONS.md „Kein Scrollen: Bildschirme passen sich
 * an“): 0 normal, 1 leicht gerafft (flacher Bogen, kleinere Abstände), 2 knapp (die Fassung für
 * kleine Handys), 3 sehr knapp. Die Partie misst, ob der Inhalt auf den Bildschirm passt, und zieht
 * die Stufe an, wenn nicht (`useEinpassen`).
 */
export type Enge = 0 | 1 | 2 | 3;

/** Ab dieser Stufe gilt die Fassung für kleine Handys. */
export const ENGE_KNAPP: Enge = 2;

/** Knapper als das wird nichts gesetzt: Danach bleibt nur Scrollen. */
export const ENGE_MAX: Enge = 3;

/**
 * Unter dieser nutzbaren Höhe (ohne Statusleiste und Home-Balken) gilt ein Handy als klein, z. B.
 * das iPhone SE mit 647 pt: Dort steht von Anfang an die knappe Fassung.
 */
export const KURZ_UNTER = 720;

/**
 * Unter dieser nutzbaren Höhe gilt ein Handy als winzig: ein Android-Handy mit 360 × 640, dem
 * Status- und Navigationsleiste etwa 70 pt nehmen (rund 568 pt bleiben). Dort greifen, sehr knapp
 * gesetzt, noch ein paar weitere Kürzungen (DECISIONS.md „Kleinstes Android-Handy: Knöpfe ganz im
 * Bild“).
 */
export const WINZIG_UNTER = 600;

const EngeKontext = createContext<Enge>(0);

/** Gibt den Bausteinen eines Bildschirms seine Stufe vor. */
export const EngeProvider = EngeKontext.Provider;

/** Stufe des Bildschirms, auf dem der Baustein steht. Ohne Partie darum: 0. */
export function useEnge(): Enge {
  return useContext(EngeKontext);
}
