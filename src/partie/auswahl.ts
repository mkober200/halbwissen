/** Spieler, die für die nächste Ein-Handy-Partie ausgewählt sind (SPEC 3.2, 4.1). */
import { create } from 'zustand';

import type { NeuerSpieler } from '../engine/typen';

type AuswahlStore = {
  spieler: NeuerSpieler[];
  /** true, sobald die Auswahl einmal mit eigenem Profil und letzter Runde gefüllt wurde. */
  vorbelegt: boolean;
};

export const useSpielerAuswahl = create<AuswahlStore>(() => ({ spieler: [], vorbelegt: false }));

/** Gleicher Name, unabhängig von Groß- und Kleinschreibung und Leerzeichen am Rand. */
export function gleicherName(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase('de') === b.trim().toLocaleLowerCase('de');
}

export function nameVergeben(name: string, spieler: readonly NeuerSpieler[]): boolean {
  return spieler.some((s) => gleicherName(s.name, name));
}

export function fuegeHinzu(spieler: NeuerSpieler): void {
  useSpielerAuswahl.setState((z) =>
    z.spieler.some((s) => s.id === spieler.id) || nameVergeben(spieler.name, z.spieler)
      ? z
      : { ...z, spieler: [...z.spieler, spieler] },
  );
}

export function entferne(id: string): void {
  useSpielerAuswahl.setState((z) => ({ ...z, spieler: z.spieler.filter((s) => s.id !== id) }));
}

export function vorbelegen(spieler: NeuerSpieler[]): void {
  useSpielerAuswahl.setState({ spieler, vorbelegt: true });
}
