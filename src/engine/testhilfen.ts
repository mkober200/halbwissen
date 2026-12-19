/** Hilfen für Tests der Engine. */
import type { AktionsKontext, BasisAktion, Rundenlogik } from './minispiel';
import type { Spieler, SpielerId } from './typen';

export function spielerListe(anzahl: number, chips = 1000): Spieler[] {
  return Array.from({ length: anzahl }, (_, i) => ({
    id: `s${i + 1}`,
    name: `Spieler ${i + 1}`,
    avatar: null,
    chips,
  }));
}

export function kontext(spieler: Spieler[]): AktionsKontext {
  return { spieler, chips: Object.fromEntries(spieler.map((s) => [s.id, s.chips])) };
}

/** Wirft, wenn ein Ergebnis ein Fehler ist; sonst der Wert. */
export function ok<T>(ergebnis: { ok: true; wert: T } | { ok: false; grund: string }): T {
  if (!ergebnis.ok) throw new Error(`Unerwartet abgelehnt: ${ergebnis.grund}`);
  return ergebnis.wert;
}

/**
 * Spielt Aktionen nacheinander in einer Rundenlogik und summiert die Chip-Änderungen.
 * Wirft bei einer abgelehnten Aktion.
 */
export function spieleRunde<Z, A extends { typ: string }>(
  logik: Rundenlogik<Z, A, never> | Rundenlogik<Z, A, any>,
  start: Z,
  spieler: Spieler[],
  aktionen: (A | BasisAktion)[],
): { zustand: Z; chips: Record<SpielerId, number> } {
  let zustand = start;
  const chips: Record<SpielerId, number> = {};
  for (const aktion of aktionen) {
    const ergebnis = ok(logik.reduce(zustand, aktion, kontext(spieler)));
    zustand = ergebnis.zustand;
    for (const [id, delta] of Object.entries(ergebnis.chips ?? {})) {
      chips[id] = (chips[id] ?? 0) + delta;
    }
  }
  return { zustand, chips };
}
