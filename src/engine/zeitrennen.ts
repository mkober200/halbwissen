/**
 * Wertung für Zeitrennen (DECISIONS.md „Merk dir das und Buchstabensalat: 3 Aufgaben,
 * Gesamtzeit“): Nach Gesamtzeit gibt es für die Plätze 1 bis 5 +100, +75, +50, +20, +20. Sind
 * mehrere gleich schnell, teilen sie den Bonus ihres Platzes (abgerundet auf 5), die folgenden
 * Plätze rücken nach (zwei Erste, danach kommt Platz 3). Wer keine Aufgabe geschafft hat
 * (`null`), bekommt nichts.
 */
import { ZEITRENNEN } from './scoring';
import type { SpielerId } from './typen';

export type Zeitwertung = {
  /** Alle mit einer Zeit, schnellste zuerst. */
  reihe: SpielerId[];
  /** Alle auf Platz 1 (mehrere = Gleichstand). */
  erste: SpielerId[];
  /** Platz pro Spieler (1 = schnellster), nur für Spieler mit Zeit. */
  platz: Record<SpielerId, number>;
  bonus: Record<SpielerId, number>;
};

/** Den Bonus eines Platzes auf alle Gleichen aufteilen, abgerundet auf 5. */
export function teile(betrag: number, anzahl: number): number {
  return anzahl <= 1 ? betrag : Math.floor(betrag / anzahl / 5) * 5;
}

export function werteZeitrennen(zeiten: Readonly<Record<SpielerId, number | null>>): Zeitwertung {
  const mitZeit = Object.entries(zeiten).filter((e): e is [SpielerId, number] => e[1] !== null);
  const reihe = [...mitZeit].sort((a, b) => a[1] - b[1]).map(([id]) => id);
  const platz: Record<SpielerId, number> = {};
  const bonus: Record<SpielerId, number> = {};
  let i = 0;
  while (i < reihe.length) {
    const zeit = zeiten[reihe[i]!];
    const gleich = reihe.filter((id) => zeiten[id] === zeit);
    const betrag = teile(ZEITRENNEN.plaetze[i] ?? 0, gleich.length);
    for (const id of gleich) {
      platz[id] = i + 1;
      if (betrag > 0) bonus[id] = betrag;
    }
    i += gleich.length;
  }
  return { reihe, erste: reihe.filter((id) => platz[id] === 1), platz, bonus };
}
