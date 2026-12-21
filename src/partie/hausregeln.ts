/**
 * Hausregeln (SPEC 15.2, DECISIONS.md „Hausregeln: Joker an/aus und Spiele abwählen“): welche
 * Minispiele eine Partie auslosen darf. Ohne React, damit Ein Handy und Lobby dasselbe rechnen.
 */
import type { SpielId } from '../engine/typen';
import { MINISPIELE } from '../games';

/** Die Spiele aus `alle`, die nicht abgewählt sind, in der Reihenfolge von `alle`. */
export function aktiveSpiele(alle: readonly SpielId[], abgewaehlt: readonly string[]): SpielId[] {
  const aus = new Set(abgewaehlt);
  return alle.filter((id) => !aus.has(id));
}

/**
 * Wie viele Minispiele die Partie höchstens auslosen kann: aktive Spiele, deren
 * Mindestspielerzahl erfüllt ist (SPEC 4.3 Punkt 1).
 */
export function moeglicheSpiele(aktiv: readonly SpielId[], spielerzahl: number): number {
  return aktiv.filter((id) => MINISPIELE[id].minSpieler <= spielerzahl).length;
}

/**
 * Schaltet ein Spiel an oder aus und liefert die neue Liste der abgewählten Spiele. Das letzte
 * aktive Spiel lässt sich nicht abwählen (sonst gäbe es nur noch das Finale): dann null.
 */
export function schalteSpiel(
  alle: readonly SpielId[],
  abgewaehlt: readonly string[],
  id: SpielId,
  an: boolean,
): string[] | null {
  const ohne = abgewaehlt.filter((x) => x !== id);
  if (an) return ohne;
  const neu = [...ohne, id];
  return aktiveSpiele(alle, neu).length === 0 ? null : neu;
}

/** Schaltet mehrere Spiele (z. B. eine ganze Säule) gemeinsam; null wie bei `schalteSpiel`. */
export function schalteSpiele(
  alle: readonly SpielId[],
  abgewaehlt: readonly string[],
  ids: readonly SpielId[],
  an: boolean,
): string[] | null {
  const ohne = abgewaehlt.filter((x) => !ids.includes(x as SpielId));
  if (an) return ohne;
  const neu = [...ohne, ...ids];
  return aktiveSpiele(alle, neu).length === 0 ? null : neu;
}
