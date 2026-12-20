/**
 * Chips nach Platz (DECISIONS.md „Chips nach Platz: 100/75/50/20/20 %“): Platz 1 bis 5 bekommen
 * 100 %, 75 %, 50 %, 20 % und 20 % des Siegerbonus (auf 5 gerundet). Gleich gute teilen den
 * Bonus ihres Platzes (abgerundet auf 5); danach geht es mit dem übernächsten Platz weiter (zwei
 * Erste, dann Platz 3). Ausnahme Joker „Antwort klauen“: Liegt ein Dieb nur mit der Antwort
 * seines Opfers gleichauf, bekommen beide den vollen Bonus (wie bei `istGleichstand`).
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

/** Bonus für Platz `index` (ab 0) bei diesem Siegerbonus. */
export function platzBonus(sieger: number, index: number): number {
  const anteil = STAFFEL[index];
  return anteil === undefined ? 0 : rund5(sieger * anteil);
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
    geklaut?: Readonly<Record<SpielerId, SpielerId>>;
  },
): Staffelwertung {
  const { sieger, kleinerBesser, geklaut } = optionen;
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
    const voll = platzBonus(sieger, i);
    // Nur durch „Antwort klauen“ gleichauf: kein echter Gleichstand, jeder den vollen Bonus.
    const betrag = istGleichstand(gleich, geklaut) ? teile(voll, gleich.length) : voll;
    for (const id of gleich) {
      platz[id] = i + 1;
      if (betrag > 0) bonus[id] = betrag;
    }
    i += gleich.length;
  }
  const mitPlatz = (n: number) => reihe.filter((id) => platz[id] === n);
  return { reihe, platz, erste: mitPlatz(1), zweite: mitPlatz(2), bonus };
}
