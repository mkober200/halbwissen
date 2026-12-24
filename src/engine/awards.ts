/**
 * Ehrungen am Ende (DECISIONS.md „Nur noch 5 Awards“, „Ehrungen nach dem Podium“ und „Rollen
 * mit dem Podium, etwa fünf“): Rollen in fester Reihenfolge, jede an den Besten. Gezeigt werden
 * höchstens fünf. Zuerst bekommt jeder höchstens eine Rolle; fehlen danach noch Rollen (wenige
 * Spieler oder ein Spiel kam nicht vor), gehen sie an die Besten mit nur einer Rolle, und so fort. Eine Rolle wird nur
 * vergeben, wenn der Wert über 0 liegt. Gleichstand: höherer Chipstand, dann besserer Platz.
 * „Zocker des Abends“ geht immer an den, der am meisten gesetzt hat, und zählt bei der
 * Verteilung nicht mit (DECISIONS.md „Zocker des Abends immer an den höchsten Einsatz“).
 */
import type { Platz } from './rangliste';
import type { SpielerId } from './typen';

export const AWARD_TYPEN = [
  'luegenbaron',
  'lexikon',
  'daumen',
  'zocker',
  'pechvogel',
  'abraeumer',
  'menschenkenner',
] as const;
export type AwardTyp = (typeof AWARD_TYPEN)[number];

/** So viele Rollen zeigt die Siegerehrung höchstens. */
export const AWARD_ZIEL = 5;

export type Award = { typ: AwardTyp; spieler: SpielerId; wert: number };

type Werte = Record<string, number> | undefined;

/** Woraus sich jede Rolle berechnet (Schlüssel aus `statistik` der Minispiele und der Partie). */
const WERT: Record<AwardTyp, (w: Werte) => number> = {
  // Meiste reingelegte Mitspieler (Glaubst du mir?, Erfundene Wahrheit).
  luegenbaron: (w) => w?.reingelegt ?? 0,
  // Meiste richtige Antworten in der Säule Wissen.
  lexikon: (w) => (w?.richtigWissen ?? 0) + (w?.treffer ?? 0),
  // Beste Platzierungen in den Skill-Spielen.
  daumen: (w) => w?.skillSiege ?? 0,
  // Höchste Summe aller Einsätze.
  zocker: (w) => w?.einsatzSumme ?? 0,
  // Größter Chipverlust in einer einzelnen Runde.
  pechvogel: (w) => w?.groessterVerlust ?? 0,
  // Größter Chipgewinn in einer einzelnen Runde.
  abraeumer: (w) => w?.groessterGewinn ?? 0,
  // Meiste richtige Tipps auf Mitspieler (Wer von uns …?, Glaubst du mir?, Kennst du mich?).
  menschenkenner: (w) => w?.richtigerTipp ?? 0,
};

function bester(
  typ: AwardTyp,
  statistik: Record<SpielerId, Record<string, number>>,
  endstand: readonly Platz[],
  ausser: ReadonlySet<SpielerId>,
): Award | null {
  const kandidaten = endstand
    .filter((p) => !ausser.has(p.spieler))
    .map((p) => ({ ...p, wert: WERT[typ](statistik[p.spieler]) }))
    .filter((k) => k.wert > 0)
    .sort((a, b) => b.wert - a.wert || b.chips - a.chips || a.platz - b.platz);
  const k = kandidaten[0];
  return k ? { typ, spieler: k.spieler, wert: k.wert } : null;
}

/**
 * Rekord-Rollen gehen immer an den, der den Rekord hält, und zählen bei der Verteilung nicht mit:
 * Sonst bekäme sie wegen der Verteilung jemand mit viel weniger, und der Satz unter der Rolle
 * („100 Chips in einer Runde gewonnen“) stimmte nicht (Android-Test und Lobby-Test 23.12.). Der
 * Schnellste Daumen ebenso (Lars 24.12.2026, DECISIONS.md „Entscheidungen nach dem Lobby-Test“).
 */
const IMMER_DER_BESTE: ReadonlySet<AwardTyp> = new Set(['zocker', 'abraeumer', 'daumen']);

export function vergebeAwards(
  statistik: Record<SpielerId, Record<string, number>>,
  endstand: readonly Platz[],
): Award[] {
  const anzahl = new Map<SpielerId, number>();
  const awards = new Map<AwardTyp, Award>();
  // Der Zocker steht vorab fest: Sonst bekäme ihn wegen der Verteilung jemand, der weniger
  // gesetzt hat (Android-Test 23.12.). Er zählt nicht als Rolle des Spielers.
  const zocker = bester('zocker', statistik, endstand, new Set());
  if (zocker) awards.set('zocker', zocker);
  // Erst bekommt jeder höchstens eine Rolle. Fehlen dann noch Rollen, gehen sie an den Besten
  // unter denen mit nur einer Rolle, danach mit zwei, und so weiter.
  for (let erlaubt = 1; erlaubt <= AWARD_ZIEL && awards.size < AWARD_ZIEL; erlaubt += 1) {
    for (const typ of AWARD_TYPEN) {
      if (awards.size >= AWARD_ZIEL) break;
      if (awards.has(typ)) continue;
      const voll = new Set([...anzahl].filter(([, n]) => n >= erlaubt).map(([id]) => id));
      // Wann eine Rolle drankommt, bleibt gleich; nur eine Rekord-Rolle geht an den Rekordhalter.
      const frei = bester(typ, statistik, endstand, voll);
      if (!frei) continue;
      const rekord = IMMER_DER_BESTE.has(typ);
      const award = rekord ? (bester(typ, statistik, endstand, new Set()) ?? frei) : frei;
      if (!rekord) anzahl.set(award.spieler, (anzahl.get(award.spieler) ?? 0) + 1);
      awards.set(typ, award);
    }
  }
  return AWARD_TYPEN.flatMap((typ) => awards.get(typ) ?? []);
}
