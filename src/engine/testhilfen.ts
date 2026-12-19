/** Hilfen für Tests der Engine. */
import type { AktionsKontext } from './minispiel';
import type { Spieler } from './typen';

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
