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
