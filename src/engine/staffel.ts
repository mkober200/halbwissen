/**
 * Chips nach Platz (DECISIONS.md „Chips nach Platz: nach Spielerzahl“). Mit `spielerzahl` gelten
 * die Anteile aus `STAFFEL` (3–4 Spieler 100/50 %, 5–7 100/60/30 %, 8–12 100/75/50/20/20 %),
 * ohne nur Platz 1. Gleich gute teilen den Bonus ihres Platzes (abgerundet auf 5); danach geht
 * es mit dem übernächsten Platz weiter (zwei Erste, dann Platz 3). Ausnahme Joker „Antwort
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

/** Auf 5 gerundet. */
const rund5 = (x: number) => Math.round(x / 5) * 5;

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
  return anteil === undefined ? 0 : rund5(sieger * anteil);
}

/** Die Boni aller Plätze, die bei dieser Spielerzahl Chips bekommen, Platz 1 zuerst. */
export function boniProPlatz(sieger: number, spielerzahl: number): number[] {
  return anteile(spielerzahl).map((_, index) => platzBonus(sieger, index, spielerzahl));
}

/** Den Bonus eines Platzes auf alle Gleichen aufteilen, abgerundet auf 5. */
export function teile(betrag: number, anzahl: number): number {
  return anzahl <= 1 ? betrag : Math.floor(betrag / anzahl / 5) * 5;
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
    const voll = platzBonus(sieger, i, spielerzahl);
    // Nur durch „Antwort klauen“ gleichauf: kein echter Gleichstand, jeder den vollen Bonus.
    const betrag = istGleichstand(gleich, geklaut) ? teile(voll, gleich.length) : voll;
    for (const id of gleich) {
      platz[id] = i + 1;
      if (betrag > 0 && !ohneBonus.includes(id)) bonus[id] = betrag;
    }
    i += gleich.length;
  }
  const mitPlatz = (n: number) => reihe.filter((id) => platz[id] === n);
  return { reihe, platz, erste: mitPlatz(1), zweite: mitPlatz(2), bonus };
}
