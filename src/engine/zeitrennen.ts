/**
 * Wertung für Zeitrennen (DECISIONS.md „Merk dir das und Buchstabensalat: 3 Aufgaben,
 * Gesamtzeit“): mehr geschaffte Aufgaben vorn, dann kürzeste Gesamtzeit, Chips nach Platz
 * (`werteStaffel`, Siegerbonus 150). Ohne Zeit (`null`) gibt es keinen Platz.
 */
import { ZEITRENNEN } from './scoring';
import { anteile, type Staffelwertung, werteStaffel } from './staffel';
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
 * `fehlgeschlagen`: hat mindestens eine Aufgabe nicht geschafft. Vorn liegt, wer mehr Aufgaben
 * geschafft hat (`geschafft`; wer nicht in `fehlgeschlagen` steht, hat alle), bei gleich vielen der
 * Schnellere. Chips nach Platz bekommen alle, die mindestens eine Aufgabe geschafft haben; wer
 * keine geschafft hat, steht dahinter und bekommt nichts (Lars 24.12.2026, DECISIONS.md
 * „Buchstabensalat und Was fehlt?: Chips auch ohne alle Aufgaben“).
 */
export function werteZeitrennen(
  zeiten: Readonly<Record<SpielerId, number | null>>,
  fehlgeschlagen: readonly SpielerId[] = [],
  geschafft: Readonly<Record<SpielerId, number>> = {},
): Zeitwertung {
  const mitZeit = Object.entries(zeiten).filter((e): e is [SpielerId, number] => e[1] !== null);
  const stufe = (id: SpielerId) =>
    fehlgeschlagen.includes(id) ? (geschafft[id] ?? 0) : ALLE_GESCHAFFT;
  // Mehr geschaffte Aufgaben zählen vor der Zeit: je geschaffte Aufgabe weit nach vorn.
  const werte = Object.fromEntries(
    mitZeit.map(([id, zeit]) => [id, zeit - stufe(id) * AUFGABE_VOR_ZEIT]),
  );
  const ohneAufgabe = mitZeit.map(([id]) => id).filter((id) => stufe(id) === 0);
  const w = werteStaffel(werte, {
    sieger: ZEITRENNEN.sieger,
    kleinerBesser: true,
    spielerzahl: Object.keys(zeiten).length,
    ohneBonus: ohneAufgabe,
  });
  // Ohne geschaffte Aufgabe ist niemand Erster (auch nicht für die Siegerwetten).
  const mitAufgabe = (ids: readonly SpielerId[]) => ids.filter((id) => !ohneAufgabe.includes(id));
  return { ...w, erste: mitAufgabe(w.erste), zweite: mitAufgabe(w.zweite) };
}

/** Wer alles geschafft hat, liegt vor jedem, der eine Aufgabe verpasst hat. */
const ALLE_GESCHAFFT = 1_000;

/** Eine geschaffte Aufgabe wiegt mehr als jede Zeit (eine Stunde in ms). */
const AUFGABE_VOR_ZEIT = 3_600_000;

/**
 * Ob dieser Platz in der Auflösung als „Platz N“ erscheint: nur, wenn er Chips bringt und der
 * Spieler mindestens eine Aufgabe geschafft hat. Sonst zählt allein „x von y geschafft“.
 */
export function zeigePlatz(
  platz: number | undefined,
  geschafft: number,
  spielerzahl: number,
): platz is number {
  return platz !== undefined && geschafft > 0 && platz <= anteile(spielerzahl).length;
}
