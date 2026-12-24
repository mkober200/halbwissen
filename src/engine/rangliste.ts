/**
 * Rangliste am Ende (SPEC 4.5, DECISIONS.md „Keine geteilten Plätze“ und „Gleich viele Chips,
 * gleicher Platz in der Siegerehrung“): Platz 1 gibt es genau einmal. Bei gleichen Chips an der
 * Spitze entscheidet zuerst das Stechen (wer dort bis zuletzt um Platz 1 gespielt hat, liegt vor
 * denen, die schon ausgeschieden waren), dann wer vor dem Finale mehr Chips hatte, zuletzt das
 * Los. Ab Platz 2 teilen sich Spieler mit gleich vielen Chips den Platz (wie im Zwischenstand);
 * die Reihenfolge innerhalb bleibt nach denselben Regeln.
 */
import type { Spieler, SpielerId } from './typen';

export type Platz = { spieler: SpielerId; platz: number; chips: number };

/** Braucht es ein Stechen? Dann die Beteiligten, sonst eine leere Liste. */
export function stechenNoetig(spieler: readonly Spieler[]): SpielerId[] {
  if (spieler.length < 2) return [];
  const max = Math.max(...spieler.map((s) => s.chips));
  const oben = spieler.filter((s) => s.chips === max).map((s) => s.id);
  return oben.length > 1 ? oben : [];
}

export function rangliste(
  spieler: readonly Spieler[],
  chipsVorFinale: Readonly<Record<SpielerId, number>> | null,
  stechenSieger: SpielerId | null,
  /** Reihenfolge für das Los, z. B. die Spieler-IDs gemischt mit dem Zufall der Partie. */
  los: readonly SpielerId[] = [],
  /** Wer im Stechen bis zuletzt um Platz 1 gespielt hat (`nochImStechen`). */
  imStechen: readonly SpielerId[] = [],
): Platz[] {
  const vorFinale = (id: SpielerId) => chipsVorFinale?.[id] ?? 0;
  const losPlatz = (id: SpielerId) => {
    const i = los.indexOf(id);
    return i === -1 ? los.length : i;
  };
  const sortiert = [...spieler].sort(
    (a, b) =>
      b.chips - a.chips ||
      Number(b.id === stechenSieger) - Number(a.id === stechenSieger) ||
      Number(imStechen.includes(b.id)) - Number(imStechen.includes(a.id)) ||
      vorFinale(b.id) - vorFinale(a.id) ||
      losPlatz(a.id) - losPlatz(b.id),
  );
  const plaetze: Platz[] = [];
  sortiert.forEach((s, i) => {
    const davor = plaetze[i - 1];
    // Gleiche Chips wie der Vordermann: gleicher Platz, aber nie ein zweiter Platz 1.
    const geteilt = davor !== undefined && davor.chips === s.chips && davor.platz > 1;
    plaetze.push({ spieler: s.id, platz: geteilt ? davor.platz : i + 1, chips: s.chips });
  });
  return plaetze;
}

/** Warum Platz 1 bei gleichen Chips an der Spitze an genau diesen Spieler ging. */
export type SiegGrund = 'stechen' | 'vorFinale' | 'los';

/**
 * Grund für den Sieg, wenn an der Spitze mehrere gleich viele Chips haben; sonst null. Er steht
 * im Endstand unter „Ben gewinnt!“ (Lars 24.12.2026, DECISIONS.md „Entscheidungen nach dem
 * Lobby-Test“). Gleiche Reihenfolge der Regeln wie `rangliste`.
 */
export function siegGrund(
  spieler: readonly Spieler[],
  chipsVorFinale: Readonly<Record<SpielerId, number>> | null,
  stechenSieger: SpielerId | null,
  imStechen: readonly SpielerId[] = [],
): SiegGrund | null {
  const oben = stechenNoetig(spieler);
  if (oben.length < 2) return null;
  if (stechenSieger && oben.includes(stechenSieger)) return 'stechen';
  const bisZuletzt = oben.filter((id) => imStechen.includes(id));
  if (bisZuletzt.length === 1) return 'stechen';
  const kandidaten = bisZuletzt.length > 1 ? bisZuletzt : oben;
  const vorFinale = kandidaten.map((id) => chipsVorFinale?.[id] ?? 0);
  const max = Math.max(...vorFinale);
  return vorFinale.filter((v) => v === max).length === 1 ? 'vorFinale' : 'los';
}
