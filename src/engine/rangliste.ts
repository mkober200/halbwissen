/**
 * Rangliste am Ende (SPEC 4.5, DECISIONS.md „Stechen statt geteiltem Sieg“):
 * Gleichstand auf Platz 1 entscheidet das Stechen. Gleichstände auf den Plätzen 2–5
 * entscheidet, wer vor dem Finale mehr Chips hatte. Bleibt es gleich, teilen sie sich den Platz.
 */
import type { Spieler, SpielerId } from './typen';

export type Platz = { spieler: SpielerId; platz: number; chips: number };

/** Ab diesem Platz gibt es keinen automatischen Entscheid mehr. */
const ENTSCHEID_BIS_PLATZ = 5;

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
): Platz[] {
  const vorFinale = (id: SpielerId) => chipsVorFinale?.[id] ?? 0;
  // Nach Chips, dann Stechen-Sieger, dann Chips vor dem Finale. Die Reihenfolge der Eingabe
  // bleibt bei echtem Gleichstand erhalten (stabile Sortierung).
  const sortiert = [...spieler].sort(
    (a, b) =>
      b.chips - a.chips ||
      Number(b.id === stechenSieger) - Number(a.id === stechenSieger) ||
      vorFinale(b.id) - vorFinale(a.id),
  );
  const plaetze: Platz[] = [];
  sortiert.forEach((s, i) => {
    const vorher = sortiert[i - 1];
    const vorherPlatz = plaetze[i - 1];
    let platz = i + 1;
    if (vorher && vorherPlatz && vorher.chips === s.chips) {
      const vorherIstSieger = vorher.id === stechenSieger;
      const automatisch = vorherPlatz.platz > 1 && vorherPlatz.platz < ENTSCHEID_BIS_PLATZ + 1;
      const gleichVorFinale = vorFinale(vorher.id) === vorFinale(s.id);
      // Gleicher Platz, wenn nichts entscheidet.
      if (!vorherIstSieger && (!automatisch || gleichVorFinale || chipsVorFinale === null))
        platz = vorherPlatz.platz;
    }
    plaetze.push({ spieler: s.id, platz, chips: s.chips });
  });
  return plaetze;
}
