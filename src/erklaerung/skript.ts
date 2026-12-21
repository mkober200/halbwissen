/**
 * Erklärvideos (DECISIONS.md „Erklärvideos zu den Spielen“): Sprechtexte, Zeiten und die
 * Rechnung, welche Szene gerade läuft. Ohne React, damit Skript und Tests dasselbe nutzen.
 */
import { z } from 'zod';

const szene = z.object({
  /** Dateiname in `assets/erklaerungen/<spiel>/`. */
  bild: z.string().regex(/^[a-z0-9-]+\.jpg$/),
  /** Was Ela sagt; steht zugleich als Untertitel unter dem Bild. */
  text: z.string().min(1),
});

export type Szene = z.infer<typeof szene>;

export const erklaerSkripte = z.object({
  stimme: z.object({ id: z.string().min(1), name: z.string().min(1) }),
  modell: z.string().min(1),
  einstellungen: z.record(z.string(), z.number()),
  spiele: z.record(z.string(), z.object({ szenen: z.array(szene).min(1) })),
});

export const erklaerZeiten = z.record(
  z.string(),
  z.object({
    pruefsumme: z.string(),
    /** Sekunde, ab der jede Szene läuft (die erste bei 0). */
    ab: z.array(z.number().min(0)),
    /** Länge der Tonspur in Sekunden. */
    dauer: z.number().positive(),
  }),
);

export type Erklaerzeiten = z.infer<typeof erklaerZeiten>;

/** Der ganze Sprechtext: die Szenen hintereinander, mit Leerzeichen getrennt. */
export function sprechtext(szenen: readonly Szene[]): string {
  return szenen.map((s) => s.text).join(' ');
}

/** An welcher Stelle des Sprechtexts jede Szene beginnt (Zeichenindex). */
export function szenenStarts(szenen: readonly Szene[]): number[] {
  const starts: number[] = [];
  let pos = 0;
  for (const s of szenen) {
    starts.push(pos);
    pos += s.text.length + 1;
  }
  return starts;
}

/** Welche Szene zur Sekunde `zeit` läuft: die letzte, deren Start erreicht ist. */
export function szeneZu(ab: readonly number[], zeit: number): number {
  let index = 0;
  for (let i = 0; i < ab.length; i++) {
    if (zeit + 1e-6 >= (ab[i] ?? 0)) index = i;
  }
  return index;
}
