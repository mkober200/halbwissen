/**
 * Chaos-Runde (DECISIONS.md „Chaos-Runde“): Einmal pro Partie gilt in einer zufälligen Runde eine
 * Sonderregel. Sie wirkt auf das, was jeder in der Runde gewonnen oder verloren hat, und darum in
 * jedem Spiel gleich. Reines TypeScript; die Partie (`partie.ts`) ruft diese Hilfen am Ende der
 * Runde auf, vor dem Taschendieb.
 */
import { CHAOS } from './scoring';
import type { SpielerId } from './typen';
import { Zufall } from './zufall';

export const CHAOS_REGELN = ['allesDoppelt', 'sicherheitsnetz', 'aufholjagd', 'jackpot'] as const;
export type ChaosRegel = (typeof CHAOS_REGELN)[number];

export type ChaosZustand = {
  /** In dieser Runde (Index im Plan) gilt die Regel. */
  runde: number;
  regel: ChaosRegel;
  /** Was die Regel am Ende der Runde jedem gebracht hat; fehlt, solange sie nicht gewirkt hat. */
  wirkung?: Record<SpielerId, number>;
};

type Planeintrag = { id: string };

/**
 * Lost die Chaos-Runde aus: eine Runde ab der dritten, nie das Finale. Gibt es keine solche Runde,
 * ab der zweiten; sonst keine Chaos-Runde. Auch eine Runde, in der ein Spiel am Stück weiterläuft,
 * kann es sein; dann kündigt der Zwischenstand davor sie an. Der Zufall hängt nur am Seed der
 * Partie, damit das Auslosen alles andere unverändert lässt.
 */
export function loseChaos(plan: readonly Planeintrag[], seed: number): ChaosZustand | null {
  const moeglich = (ab: number) =>
    plan.flatMap((p, i) => (i >= ab && p.id !== 'finale' ? [i] : []));
  const kandidaten = moeglich(CHAOS.abRunde - 1);
  const liste = kandidaten.length > 0 ? kandidaten : moeglich(1);
  if (liste.length === 0) return null;
  const zufall = new Zufall((seed ^ 0x6368616f) >>> 0);
  const runde = zufall.waehle(liste);
  const regel = zufall.waehle(CHAOS_REGELN);
  return { runde, regel };
}

/**
 * Was die Regel jedem zusätzlich gibt (negativ = nimmt), aus dem Rundengewinn `gewinn` (Chips am
 * Ende minus Chips zu Beginn, ohne Rettungsring) und dem Chipstand vor der Runde `vorher`.
 */
export function chaosWirkung(
  regel: ChaosRegel,
  gewinn: Readonly<Record<SpielerId, number>>,
  vorher: Readonly<Record<SpielerId, number>>,
): Record<SpielerId, number> {
  const ids = Object.keys(gewinn);
  const wirkung: Record<SpielerId, number> = {};
  switch (regel) {
    case 'allesDoppelt':
      for (const id of ids) if (gewinn[id]) wirkung[id] = gewinn[id]!;
      break;
    case 'sicherheitsnetz':
      for (const id of ids) if ((gewinn[id] ?? 0) < 0) wirkung[id] = -gewinn[id]!;
      break;
    case 'aufholjagd': {
      const mitStand = ids.filter((id) => vorher[id] !== undefined);
      if (mitStand.length === 0) break;
      const letzter = Math.min(...mitStand.map((id) => vorher[id]!));
      const bester = Math.max(0, ...ids.map((id) => gewinn[id] ?? 0));
      const plus = Math.min(bester, CHAOS.aufholjagdHoechstens);
      if (plus <= 0) break;
      for (const id of mitStand) if (vorher[id] === letzter) wirkung[id] = plus;
      break;
    }
    case 'jackpot': {
      const bester = Math.max(0, ...ids.map((id) => gewinn[id] ?? 0));
      if (bester <= 0) break;
      const sieger = ids.filter((id) => gewinn[id] === bester);
      // Gleiche teilen den Bonus, abgerundet auf 10.
      const jeder = Math.floor(CHAOS.jackpot / sieger.length / 10) * 10;
      if (jeder > 0) for (const id of sieger) wirkung[id] = jeder;
      break;
    }
  }
  return wirkung;
}
