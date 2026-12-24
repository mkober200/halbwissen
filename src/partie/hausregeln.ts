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

/**
 * Ohne Vollversion darf man höchstens so viele Spiele abwählen; mit Vollversion beliebig viele,
 * bis nur noch ein Spiel übrig ist (Lars 22.12.2026, DECISIONS.md „Partielänge: 6, 8 oder 10
 * Runden, frei mit Vollversion“).
 */
export const ABWAHL_KOSTENLOS = 5;

/** Mit Vollversion muss nur ein Spiel an bleiben, das schon zu dritt geht. */
export const MINDEST_SPIELE_VOLLVERSION = 1;

/** Warum sich ein Spiel nicht abwählen lässt. */
export type AbwahlGrenze = 'mindestens' | 'kostenlos';

/** Spiele, die schon mit der kleinsten Runde gehen: Nur sie sichern die Mindestzahl. */
function immerSpielbar(ids: readonly SpielId[]): SpielId[] {
  return ids.filter((id) => MINISPIELE[id].minSpieler <= SPIELER_MIN);
}

/** Wie viele immer spielbare Spiele mindestens an sein müssen (höchstens so viele, wie es gibt). */
function mindestens(alle: readonly SpielId[], vollversion: boolean): number {
  return Math.min(
    vollversion ? MINDEST_SPIELE_VOLLVERSION : MINDEST_SPIELE,
    immerSpielbar(alle).length,
  );
}

/** Die abgewählten Spiele aus `alle`, die gelten: ohne Vollversion nur die ersten fünf. */
function geltendAus(
  alle: readonly SpielId[],
  abgewaehlt: readonly string[],
  vollversion: boolean,
): Set<string> {
  const inAlle = abgewaehlt.filter((x) => (alle as readonly string[]).includes(x));
  return new Set(vollversion ? inAlle : inAlle.slice(0, ABWAHL_KOSTENLOS));
}

/**
 * Die Spiele aus `alle`, die nicht abgewählt sind, in der Reihenfolge von `alle`. Ohne
 * Vollversion zählen höchstens fünf Abwahlen (die zuerst gespeicherten). Sind zu viele abgewählt,
 * kommen die ersten immer spielbaren Spiele wieder dazu, bis die Mindestzahl erreicht ist.
 */
export function aktiveSpiele(
  alle: readonly SpielId[],
  abgewaehlt: readonly string[],
  vollversion: boolean,
): SpielId[] {
  const aus = geltendAus(alle, abgewaehlt, vollversion);
  const an = new Set(alle.filter((id) => !aus.has(id)));
  let fehlen = mindestens(alle, vollversion) - immerSpielbar([...an]).length;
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

/**
 * Wie viele Runden eine Partie mit Kurz, Normal oder Lang wirklich hat, Finale mitgezählt: Bleiben
 * weniger Spiele als Runden, wird sie kürzer (je Spiel eine Runde plus Finale). So zeigen
 * Einrichten und Warteraum dieselbe Zahl, die die Partie später hat.
 */
export function rundenDerLaenge(laenge: Laenge, moeglich: number): number {
  return moeglich > 0 ? Math.min(RUNDEN[laenge], moeglich + 1) : RUNDEN[laenge];
}

/**
 * Die neue Liste der abgewählten Spiele, oder der Grund, warum es nicht geht: zu wenige immer
 * spielbare Spiele übrig („mindestens“) oder ohne Vollversion mehr als fünf abgewählt („kostenlos“).
 */
function schalte(
  alle: readonly SpielId[],
  abgewaehlt: readonly string[],
  ids: readonly SpielId[],
  an: boolean,
  vollversion: boolean,
): string[] | AbwahlGrenze {
  // Was gerade wirklich aus ist (samt Spielen, die es in `alle` nicht gibt, z. B. nur am einen Handy).
  const aktiv = aktiveSpiele(alle, abgewaehlt, vollversion);
  const jetztAus = abgewaehlt.filter(
    (x) => !(alle as readonly string[]).includes(x) || !aktiv.includes(x as SpielId),
  );
  const ohne = jetztAus.filter((x) => !ids.includes(x as SpielId));
  if (an) return ohne;
  const neu = [...ohne, ...ids];
  const bleiben = immerSpielbar(alle).filter((id) => !neu.includes(id)).length;
  if (bleiben < mindestens(alle, vollversion)) return 'mindestens';
  const ausInAlle = neu.filter((x) => (alle as readonly string[]).includes(x)).length;
  if (!vollversion && ausInAlle > ABWAHL_KOSTENLOS) return 'kostenlos';
  return neu;
}

/** Schaltet ein Spiel an oder aus: neue Liste der abgewählten Spiele oder der Grund dagegen. */
export function schalteSpiel(
  alle: readonly SpielId[],
  abgewaehlt: readonly string[],
  id: SpielId,
  an: boolean,
  vollversion: boolean,
): string[] | AbwahlGrenze {
  return schalte(alle, abgewaehlt, [id], an, vollversion);
}

/** Schaltet mehrere Spiele (z. B. eine ganze Säule) gemeinsam, sonst wie `schalteSpiel`. */
export function schalteSpiele(
  alle: readonly SpielId[],
  abgewaehlt: readonly string[],
  ids: readonly SpielId[],
  an: boolean,
  vollversion: boolean,
): string[] | AbwahlGrenze {
  return schalte(alle, abgewaehlt, ids, an, vollversion);
}

/**
 * Die Länge, die zur Zahl der möglichen Spiele passt (Wunsch des Nutzers 22.12.2026): die
 * kürzeste, bei der alle ausgewählten Spiele drankommen. Die Rundenzahlen der Längen bleiben.
 * Beispiel: 6 mögliche Spiele → Normal (6 Spiele und das Finale statt 7).
 */
export function passendeLaenge(moeglich: number): Laenge {
  // Kurz 6, Normal 8, Lang 10 Runden mit Finale (Lars 22.12.2026).
  if (moeglich <= RUNDEN.kurz - 1) return 'kurz';
  if (moeglich <= RUNDEN.normal - 1) return 'normal';
  return 'lang';
}

/**
 * Die eigene Rundenzahl mit Finale, wenn sie gilt: nur mit Vollversion und wenn sie in den
 * Hausregeln eingeschaltet ist. Sonst null (dann gilt die Länge).
 */
export function eigeneRunden(werte: {
  vollversion: boolean;
  rundenzahl: number | null;
}): number | null {
  return werte.vollversion ? werte.rundenzahl : null;
}

/** Kommt am Ende ein Finale? Ausschalten geht nur zusammen mit der eigenen Rundenzahl. */
export function mitFinale(werte: {
  vollversion: boolean;
  rundenzahl: number | null;
  finale: boolean;
}): boolean {
  return eigeneRunden(werte) === null || werte.finale;
}

/** Aktive Spiele, die bei dieser Spielerzahl nicht gehen (zu wenige Spieler). */
export function zuWenigSpieler(aktiv: readonly SpielId[], spielerzahl: number): SpielId[] {
  return aktiv.filter((id) => MINISPIELE[id].minSpieler > spielerzahl);
}
