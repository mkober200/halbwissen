/**
 * Wertung für Zeitrennen (DECISIONS.md „Merk dir das und Buchstabensalat: 3 Aufgaben,
 * Gesamtzeit“): kürzeste Gesamtzeit vorn, Chips nach Platz (`werteStaffel`, Siegerbonus 100).
 * Wer keine Aufgabe geschafft hat (`null`), bekommt nichts.
 */
import { ZEITRENNEN } from './scoring';
import { type Staffelwertung, werteStaffel } from './staffel';
import type { Modus, SpielerId } from './typen';

/** Aufgaben pro Spieler: am einen Handy ab 6 Spielern 2, sonst 3. */
export function zeitrennenAufgaben(spielerzahl: number, modus: Modus): number {
  return modus === 'einHandy' && spielerzahl >= 6 ? ZEITRENNEN.aufgabenViele : ZEITRENNEN.aufgaben;
}

/** Wie viele Aufgaben diese Partie hat (steht in den Aufgaben selbst). */
export function aufgabenInPartie(
  aufgaben: Readonly<Record<SpielerId, readonly unknown[]>>,
): number {
  const laengen = Object.values(aufgaben).map((a) => a.length);
  return laengen.length > 0 ? Math.max(...laengen) : ZEITRENNEN.aufgaben;
}

export type Zeitwertung = Staffelwertung;

/** `fehlgeschlagen`: hat mindestens eine Aufgabe nicht geschafft, bekommt keine Chips. */
export function werteZeitrennen(
  zeiten: Readonly<Record<SpielerId, number | null>>,
  fehlgeschlagen: readonly SpielerId[] = [],
): Zeitwertung {
  const mitZeit = Object.fromEntries(
    Object.entries(zeiten).filter((e): e is [SpielerId, number] => e[1] !== null),
  );
  return werteStaffel(mitZeit, {
    sieger: ZEITRENNEN.sieger,
    kleinerBesser: true,
    spielerzahl: Object.keys(zeiten).length,
    ohneBonus: fehlgeschlagen,
  });
}
