/**
 * Wertung für Zeitrennen (DECISIONS.md „Merk dir das und Buchstabensalat: 3 Aufgaben,
 * Gesamtzeit“): kürzeste Gesamtzeit vorn, Chips nach Platz (`werteStaffel`, Siegerbonus 150).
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
 * immer vorn (nach Gesamtzeit, Chips nach Platz); wer eine verpasst hat, kommt dahinter (DECISIONS.md
 * „Merk dir das und Buchstabensalat: Erster nur, wer alles schafft“), geordnet nach geschafften
 * Aufgaben (`geschafft`), dann nach Zeit. Hat niemand alles geschafft, gewinnt, wer die meisten
 * Aufgaben geschafft hat (bei Gleichstand der Schnellere): Er bekommt die Chips von Platz 1, und
 * Siegerwetten auf ihn gewinnen; die anderen bekommen nichts (Lars 24.12.2026, DECISIONS.md
 * „Entscheidungen nach dem Lobby-Test“).
 */
export function werteZeitrennen(
  zeiten: Readonly<Record<SpielerId, number | null>>,
  fehlgeschlagen: readonly SpielerId[] = [],
  geschafft: Readonly<Record<SpielerId, number>> = {},
): Zeitwertung {
  const mitZeit = Object.entries(zeiten).filter((e): e is [SpielerId, number] => e[1] !== null);
  const geschaffteAlle = Object.fromEntries(mitZeit.filter(([id]) => !fehlgeschlagen.includes(id)));
  // Mehr geschaffte Aufgaben zählen vor der Zeit: je geschaffte Aufgabe weit nach vorn.
  const verpasst = Object.fromEntries(
    mitZeit
      .filter(([id]) => fehlgeschlagen.includes(id))
      .map(([id, zeit]) => [id, zeit - (geschafft[id] ?? 0) * AUFGABE_VOR_ZEIT]),
  );
  const spielerzahl = Object.keys(zeiten).length;
  const optionen = { sieger: ZEITRENNEN.sieger, kleinerBesser: true, spielerzahl };
  const vorn = werteStaffel(geschaffteAlle, optionen);
  if (vorn.reihe.length === 0) {
    // Niemand hat alles geschafft: Nur Platz 1 bekommt Chips (ohne Spielerzahl nur der Erste).
    const hinten = werteStaffel(verpasst, { sieger: ZEITRENNEN.sieger, kleinerBesser: true });
    return hinten;
  }
  // Dahinter ohne Chips; die Plätze zählen weiter.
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

/** Eine geschaffte Aufgabe wiegt mehr als jede Zeit (eine Stunde in ms). */
const AUFGABE_VOR_ZEIT = 3_600_000;
