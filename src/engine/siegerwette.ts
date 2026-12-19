/**
 * Siegerwette (DECISIONS.md): Nach der eigenen Eingabe tippt jeder geheim, wer die Runde gewinnt,
 * und setzt 0, 50, 100, 150 oder 200 Chips darauf. Ein richtiger Tipp zahlt doppelt (SPEC 5).
 * Teilen sich mehrere den Sieg, ist ein Tipp auf jeden von ihnen richtig.
 */
import { WETT_STUFEN, wettErgebnis } from './scoring';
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
  if (!(WETT_STUFEN as readonly number[]).includes(wette.einsatz)) return 'einsatz-ungueltig';
  if (wette.einsatz > chips) return 'zu-wenig-chips';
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
  const chips: Record<SpielerId, number> = {};
  for (const [id, wette] of Object.entries(wetten)) {
    if (!wette || wette.einsatz === 0 || wette.auf === null) continue;
    chips[id] = wettErgebnis(wette.einsatz, gewinner.includes(wette.auf));
  }
  return chips;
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
  const einsatz = WETT_STUFEN[Math.floor(zahl() * WETT_STUFEN.length)] ?? 0;
  const auf = teilnehmer[Math.floor(zahl() * teilnehmer.length)] ?? null;
  if (zahl() < 0.03) return { auf: 'niemand', einsatz: 50 };
  return { auf, einsatz: einsatz <= chips ? einsatz : 0 };
}
