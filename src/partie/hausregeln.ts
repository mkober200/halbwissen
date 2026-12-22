/**
 * Hausregeln (SPEC 15.2, DECISIONS.md „Hausregeln: Joker an/aus und Spiele abwählen“): welche
 * Minispiele eine Partie auslosen darf. Ohne React, damit Ein Handy und Lobby dasselbe rechnen.
 */
import { RUNDEN } from '../engine/scoring';
import type { Laenge, SpielId } from '../engine/typen';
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

/**
 * Die Länge, die zur Zahl der möglichen Spiele passt (Wunsch des Nutzers 22.12.2026): die
 * kürzeste, bei der alle ausgewählten Spiele drankommen. Die Rundenzahlen der Längen bleiben.
 * Beispiel: 12 mögliche Spiele → Lang (12 Spiele und das Finale statt 14).
 */
export function passendeLaenge(moeglich: number): Laenge {
  if (moeglich <= RUNDEN.kurz - 1) return 'kurz';
  if (moeglich <= RUNDEN.normal - 1) return 'normal';
  return 'lang';
}

/** Aktive Spiele, die bei dieser Spielerzahl nicht gehen (zu wenige Spieler). */
export function zuWenigSpieler(aktiv: readonly SpielId[], spielerzahl: number): SpielId[] {
  return aktiv.filter((id) => MINISPIELE[id].minSpieler > spielerzahl);
}
