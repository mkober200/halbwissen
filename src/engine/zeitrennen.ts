/**
 * Wertung für Zeitrennen (DECISIONS.md „Merk dir das und Buchstabensalat: 3 Aufgaben,
 * Gesamtzeit“): kürzeste Gesamtzeit vorn, Chips nach Platz (`werteStaffel`, Siegerbonus 100).
 * Wer keine Aufgabe geschafft hat (`null`), bekommt nichts und keinen Platz.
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

/**
 * `fehlgeschlagen`: hat mindestens eine Aufgabe nicht geschafft. Wer alle geschafft hat, liegt
 * immer vorn (nach Gesamtzeit); wer eine verpasst hat, kommt dahinter und bekommt keine Chips
 * (DECISIONS.md „Merk dir das und Buchstabensalat: Erster nur, wer alles schafft“). Erster und
 * Ziel der Siegerwetten ist also der Schnellste von denen, die alles geschafft haben; hat das
 * niemand, gibt es keinen Ersten.
 */
export function werteZeitrennen(
  zeiten: Readonly<Record<SpielerId, number | null>>,
  fehlgeschlagen: readonly SpielerId[] = [],
): Zeitwertung {
  const mitZeit = Object.entries(zeiten).filter((e): e is [SpielerId, number] => e[1] !== null);
  const geschafft = Object.fromEntries(mitZeit.filter(([id]) => !fehlgeschlagen.includes(id)));
  const verpasst = Object.fromEntries(mitZeit.filter(([id]) => fehlgeschlagen.includes(id)));
  const spielerzahl = Object.keys(zeiten).length;
  const optionen = { sieger: ZEITRENNEN.sieger, kleinerBesser: true, spielerzahl };
  const vorn = werteStaffel(geschafft, optionen);
  // Dahinter nach Zeit, ohne Chips; die Plätze zählen weiter.
  const hinten = werteStaffel(verpasst, { ...optionen, ohneBonus: Object.keys(verpasst) });
  const versatz = vorn.reihe.length;
  const platz = { ...vorn.platz };
  for (const [id, p] of Object.entries(hinten.platz)) platz[id] = p + versatz;
  const reihe = [...vorn.reihe, ...hinten.reihe];
  return {
    reihe,
    platz,
    erste: vorn.erste,
    zweite: vorn.zweite,
    bonus: vorn.bonus,
  };
}
