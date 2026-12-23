/**
 * Chips nach Platz (DECISIONS.md „Chips nach Platz: nach Spielerzahl“). Mit `spielerzahl` gelten
 * die Anteile aus `STAFFEL` (3–4 Spieler 100/50 %, 5–7 100/60/30 %, 8–12 100/75/50/20/20 %),
 * ohne nur Platz 1. Gleich gute legen die Boni der Plätze zusammen, die sie belegen, und teilen sie
 * (DECISIONS.md „Chips: Gleichstand teilt die belegten Plätze, immer auf 5 abrunden“): zwei Erste
 * bei 8 Spielern bekommen (150 + 110) / 2 = 130. Danach geht es mit dem übernächsten Platz weiter
 * (zwei Erste, dann Platz 3). Alles wird auf 5 abgerundet. Ausnahme Joker „Antwort
 * klauen“: Liegt ein Dieb nur mit der Antwort seines Opfers gleichauf, bekommen beide den vollen
 * Bonus (wie bei `istGleichstand`).
 */
import { STAFFEL } from './scoring';
import { istGleichstand } from './siegerwette';
import type { SpielerId } from './typen';

export type Staffelwertung = {
  /** Alle mit Wert, Beste zuerst. */
  reihe: SpielerId[];
  /** Platz pro Spieler (1 = bester). */
  platz: Record<SpielerId, number>;
  /** Alle auf Platz 1 (mehrere = Gleichstand). */
  erste: SpielerId[];
  /** Alle auf Platz 2 (leer, wenn sich Erste den Platz teilen). */
  zweite: SpielerId[];
  bonus: Record<SpielerId, number>;
};

/** Auf 5 abgerundet (eine Regel für alle Chips, die geteilt oder anteilig berechnet werden). */
export const ab5 = (x: number) => Math.floor(x / 5) * 5;

/** Die Anteile pro Platz bei dieser Spielerzahl; ohne Spielerzahl nur Platz 1. */
export function anteile(spielerzahl?: number): readonly number[] {
  if (spielerzahl === undefined) return [1];
  if (spielerzahl <= 4) return STAFFEL.klein;
  if (spielerzahl <= 7) return STAFFEL.mittel;
  return STAFFEL.gross;
}

/** Bonus für Platz `index` (ab 0) bei diesem Siegerbonus und dieser Spielerzahl. */
export function platzBonus(sieger: number, index: number, spielerzahl?: number): number {
  const anteil = anteile(spielerzahl)[index];
  return anteil === undefined ? 0 : ab5(sieger * anteil);
}

/** Die Boni aller Plätze, die bei dieser Spielerzahl Chips bekommen, Platz 1 zuerst. */
export function boniProPlatz(sieger: number, spielerzahl: number): number[] {
  return anteile(spielerzahl).map((_, index) => platzBonus(sieger, index, spielerzahl));
}

/** Einen Betrag auf alle Gleichen aufteilen, abgerundet auf 5. */
export function teile(betrag: number, anzahl: number): number {
  return anzahl <= 1 ? betrag : ab5(betrag / anzahl);
}

/** Die Boni der Plätze `index` bis `index + anzahl - 1` zusammen (belegte Plätze bei Gleichstand). */
export function belegtePlaetze(
  sieger: number,
  index: number,
  anzahl: number,
  spielerzahl?: number,
): number {
  let summe = 0;
  for (let k = 0; k < anzahl; k += 1) summe += platzBonus(sieger, index + k, spielerzahl);
  return summe;
}

/**
 * Wertet eine Rangfolge. `werte`: nur, wer eine Wertung hat (z. B. Abstand, Höhe, Zeit).
 * `kleinerBesser`: kleinere Werte liegen vorn (Abstände, Zeiten).
 */
export function werteStaffel(
  werte: Readonly<Record<SpielerId, number>>,
  optionen: {
    sieger: number;
    kleinerBesser: boolean;
    /** Spieler der Runde; bestimmt, wie viele Plätze Chips bekommen. Ohne: nur Platz 1. */
    spielerzahl?: number;
    /** Liegen falsch (z. B. eine Aufgabe nicht geschafft): behalten ihren Platz, bekommen aber nichts. */
    ohneBonus?: readonly SpielerId[];
    geklaut?: Readonly<Record<SpielerId, SpielerId>>;
  },
): Staffelwertung {
  const { sieger, kleinerBesser, spielerzahl, ohneBonus = [], geklaut } = optionen;
  const eintraege = Object.entries(werte);
  const reihe = [...eintraege]
    .sort((a, b) => (kleinerBesser ? a[1] - b[1] : b[1] - a[1]))
    .map(([id]) => id);
  const platz: Record<SpielerId, number> = {};
  const bonus: Record<SpielerId, number> = {};
  let i = 0;
  while (i < reihe.length) {
    const wert = werte[reihe[i]!];
    const gleich = reihe.filter((id) => werte[id] === wert);
    // Gleichstand: die Boni aller belegten Plätze zusammenlegen und teilen. Nur durch „Antwort
    // klauen“ gleichauf: kein echter Gleichstand, jeder den vollen Bonus seines Platzes.
    const betrag = istGleichstand(gleich, geklaut)
      ? teile(belegtePlaetze(sieger, i, gleich.length, spielerzahl), gleich.length)
      : platzBonus(sieger, i, spielerzahl);
    for (const id of gleich) {
      platz[id] = i + 1;
      if (betrag > 0 && !ohneBonus.includes(id)) bonus[id] = betrag;
    }
    i += gleich.length;
  }
  const mitPlatz = (n: number) => reihe.filter((id) => platz[id] === n);
  return { reihe, platz, erste: mitPlatz(1), zweite: mitPlatz(2), bonus };
}
