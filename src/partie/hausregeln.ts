/**
 * Hausregeln (SPEC 15.2, DECISIONS.md „Hausregeln: Joker an/aus und Spiele abwählen“): welche
 * Minispiele eine Partie auslosen darf. Ohne React, damit Ein Handy und Lobby dasselbe rechnen.
 */
import { RUNDEN, SPIELER_MIN } from '../engine/scoring';
import type { Laenge, SpielId } from '../engine/typen';
import { MINISPIELE } from '../games';

/**
 * So viele Minispiele müssen immer spielbar bleiben, egal wie wenige mitspielen (Wunsch des
 * Nutzers 22.12.2026: „es muss immer möglich sein, 4 Spiele plus Finale spielen zu können“).
 */
export const MINDEST_SPIELE = 4;

/** Spiele, die schon mit der kleinsten Runde gehen: Nur sie sichern die Mindestzahl. */
function immerSpielbar(ids: readonly SpielId[]): SpielId[] {
  return ids.filter((id) => MINISPIELE[id].minSpieler <= SPIELER_MIN);
}

/** Wie viele immer spielbare Spiele mindestens an sein müssen (höchstens so viele, wie es gibt). */
function mindestens(alle: readonly SpielId[]): number {
  return Math.min(MINDEST_SPIELE, immerSpielbar(alle).length);
}

/**
 * Die Spiele aus `alle`, die nicht abgewählt sind, in der Reihenfolge von `alle`. Sind (aus einer
 * älteren Version) zu viele abgewählt, kommen die ersten immer spielbaren Spiele wieder dazu, bis
 * `MINDEST_SPIELE` erreicht sind.
 */
export function aktiveSpiele(alle: readonly SpielId[], abgewaehlt: readonly string[]): SpielId[] {
  const aus = new Set(abgewaehlt);
  const an = new Set(alle.filter((id) => !aus.has(id)));
  let fehlen = mindestens(alle) - immerSpielbar([...an]).length;
  for (const id of immerSpielbar(alle)) {
    if (fehlen <= 0) break;
    if (an.has(id)) continue;
    an.add(id);
    fehlen -= 1;
  }
  return alle.filter((id) => an.has(id));
}

/**
 * Wie viele Minispiele die Partie höchstens auslosen kann: aktive Spiele, deren
 * Mindestspielerzahl erfüllt ist (SPEC 4.3 Punkt 1).
 */
export function moeglicheSpiele(aktiv: readonly SpielId[], spielerzahl: number): number {
  return aktiv.filter((id) => MINISPIELE[id].minSpieler <= spielerzahl).length;
}

/** Die neue Liste der abgewählten Spiele; null, wenn danach zu wenige immer spielbare an wären. */
function schalte(
  alle: readonly SpielId[],
  abgewaehlt: readonly string[],
  ids: readonly SpielId[],
  an: boolean,
): string[] | null {
  // Was gerade wirklich aus ist (samt Spielen, die es in `alle` nicht gibt, z. B. nur am einen Handy).
  const aktiv = aktiveSpiele(alle, abgewaehlt);
  const jetztAus = abgewaehlt.filter(
    (x) => !(alle as readonly string[]).includes(x) || !aktiv.includes(x as SpielId),
  );
  const ohne = jetztAus.filter((x) => !ids.includes(x as SpielId));
  if (an) return ohne;
  const neu = [...ohne, ...ids];
  const bleiben = immerSpielbar(alle).filter((id) => !neu.includes(id)).length;
  return bleiben < mindestens(alle) ? null : neu;
}

/**
 * Schaltet ein Spiel an oder aus und liefert die neue Liste der abgewählten Spiele. Es bleiben
 * immer mindestens `MINDEST_SPIELE` Spiele an, die schon zu dritt gehen: sonst null.
 */
export function schalteSpiel(
  alle: readonly SpielId[],
  abgewaehlt: readonly string[],
  id: SpielId,
  an: boolean,
): string[] | null {
  return schalte(alle, abgewaehlt, [id], an);
}

/** Schaltet mehrere Spiele (z. B. eine ganze Säule) gemeinsam; null wie bei `schalteSpiel`. */
export function schalteSpiele(
  alle: readonly SpielId[],
  abgewaehlt: readonly string[],
  ids: readonly SpielId[],
  an: boolean,
): string[] | null {
  return schalte(alle, abgewaehlt, ids, an);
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
