/**
 * Siegerwette (DECISIONS.md): Jeder tippt geheim, wer die Runde gewinnt, und setzt 0 bis 300
 * Chips darauf. Abgerechnet wird doppelt oder nichts (`werteWetten` in scoring.ts): Richtig
 * getippt bringt +Einsatz, falsch getippt kostet den Einsatz. Teilen sich mehrere den Sieg, ist
 * ein Tipp auf jeden von ihnen richtig.
 */
import { pruefeEinsatz, WETT_MAX, WETT_SCHRITT, werteWetten } from './scoring';
import type { ChipAenderung, SpielerId } from './typen';

export type Siegerwette = { auf: SpielerId | null; einsatz: number };

/** Keine Wette: so zählt auch eine fehlende Eingabe (SPEC 4.7). */
export const KEINE_WETTE: Siegerwette = { auf: null, einsatz: 0 };

/** Prüft eine Wette. Gibt einen Grund zurück, wenn sie ungültig ist. */
export function pruefeSiegerwette(
  wette: Siegerwette,
  teilnehmer: readonly SpielerId[],
  chips: number,
): string | null {
  const grund = pruefeEinsatz(wette.einsatz, chips);
  if (grund) return grund;
  if (wette.einsatz > 0 && (wette.auf === null || !teilnehmer.includes(wette.auf)))
    return 'ziel-ungueltig';
  return null;
}

/** Ohne Einsatz kein Ziel: so speichert die Engine eine Wette. */
export function normalisiere(wette: Siegerwette): Siegerwette {
  return wette.einsatz > 0 ? wette : KEINE_WETTE;
}

/** Chipänderung aus allen Wetten einer Runde. */
export function werteSiegerwetten(
  wetten: Readonly<Record<SpielerId, Siegerwette | null | undefined>>,
  gewinner: readonly SpielerId[],
): ChipAenderung {
  const eintraege = Object.entries(wetten).flatMap(([id, wette]) =>
    wette && wette.einsatz > 0 && wette.auf !== null
      ? [{ spieler: id, einsatz: wette.einsatz, richtig: gewinner.includes(wette.auf) }]
      : [],
  );
  return werteWetten(eintraege);
}

/** Zwei Chipänderungen zusammenzählen. */
export function addiere(a: ChipAenderung, b: ChipAenderung): Record<SpielerId, number> {
  const summe: Record<SpielerId, number> = { ...a };
  for (const [id, betrag] of Object.entries(b)) summe[id] = (summe[id] ?? 0) + betrag;
  return summe;
}

/** Zufällige Wette für die Bot-Simulation, manchmal ungültig. */
export function zufallsWette(
  teilnehmer: readonly SpielerId[],
  chips: number,
  zahl: () => number,
): Siegerwette {
  const einsatz = zufallsEinsatz(zahl);
  const auf = teilnehmer[Math.floor(zahl() * teilnehmer.length)] ?? null;
  if (zahl() < 0.03) return { auf: 'niemand', einsatz: 50 };
  return { auf, einsatz: einsatz <= chips ? einsatz : 0 };
}

/** Zufälliger Einsatz für Bots: 0 bis 300 in Zehnerschritten, oft 0. */
export function zufallsEinsatz(zahl: () => number): number {
  if (zahl() < 0.3) return 0;
  return Math.floor(zahl() * (WETT_MAX / WETT_SCHRITT + 1)) * WETT_SCHRITT;
}
