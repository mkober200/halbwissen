/**
 * Ehrungen am Ende (DECISIONS.md „Nur noch 5 Awards“ und „Ehrungen nach dem Podium“): fünf
 * Awards in fester Reihenfolge, jeder an den Besten, der noch keinen hat. Ein Award wird nur
 * vergeben, wenn der Wert über 0 liegt. Gleichstand: höherer Chipstand, dann besserer Platz.
 */
import type { Platz } from './rangliste';
import type { SpielerId } from './typen';

export const AWARD_TYPEN = ['luegenbaron', 'lexikon', 'daumen', 'zocker', 'pechvogel'] as const;
export type AwardTyp = (typeof AWARD_TYPEN)[number];

export type Award = { typ: AwardTyp; spieler: SpielerId; wert: number };

type Werte = Record<string, number> | undefined;

/** Woraus sich jeder Award berechnet (Schlüssel aus `statistik` der Minispiele). */
const WERT: Record<AwardTyp, (w: Werte) => number> = {
  // Meiste reingelegte Mitspieler (Glaubst du mir?).
  luegenbaron: (w) => w?.reingelegt ?? 0,
  // Meiste richtige Antworten in der Säule Wissen.
  lexikon: (w) => (w?.richtigWissen ?? 0) + (w?.treffer ?? 0),
  // Beste Platzierungen in den Skill-Spielen (Innere Uhr, Chipturm).
  daumen: (w) => w?.skillSiege ?? 0,
  // Höchste Summe aller Einsätze.
  zocker: (w) => w?.einsatzSumme ?? 0,
  // Größter Chipverlust in einer einzelnen Runde.
  pechvogel: (w) => w?.groessterVerlust ?? 0,
};

export function vergebeAwards(
  statistik: Record<SpielerId, Record<string, number>>,
  endstand: readonly Platz[],
): Award[] {
  const vergeben = new Set<SpielerId>();
  const awards: Award[] = [];
  for (const typ of AWARD_TYPEN) {
    const kandidaten = endstand
      .filter((p) => !vergeben.has(p.spieler))
      .map((p) => ({ ...p, wert: WERT[typ](statistik[p.spieler]) }))
      .filter((k) => k.wert > 0)
      .sort((a, b) => b.wert - a.wert || b.chips - a.chips || a.platz - b.platz);
    const bester = kandidaten[0];
    if (!bester) continue;
    vergeben.add(bester.spieler);
    awards.push({ typ, spieler: bester.spieler, wert: bester.wert });
  }
  return awards;
}
