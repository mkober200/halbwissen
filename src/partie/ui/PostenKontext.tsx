/**
 * Die Posten der gerade gezeigten Auflösung (DECISIONS.md „Info-Knopf: Chips nach Posten“). Der
 * Rahmen einer Runde (Ein Handy und Lobby) stellt sie bereit; das „!“-Fenster jeder
 * `SpielerZeile` liest daraus, woraus sich die Chips des Spielers zusammensetzen.
 */
import { createContext, type ReactNode, useContext, useMemo } from 'react';

import { rundenlogik, type RundenId } from '@/engine/partie';
import type { PostenListe } from '@/engine/posten';
import type { SpielerId } from '@/engine/typen';

export type PostenWissen = {
  posten: PostenListe;
  /** Namen aller Spieler, für „Wette auf Mia“. */
  namen: Readonly<Record<SpielerId, string>>;
  /** Erste Auflösung der Partie: Ein Satz erklärt das „!“ (DECISIONS.md „Info-Knopf neben dem Ergebnis“). */
  erklaeren?: boolean;
  /**
   * Die Siegerwette steht mit in der Zeile („Serie: 1 · Wette +300“, Vorschlag 11 des
   * Prüfberichts). Nicht in Spielen, deren Zeile die Wette schon selbst nennt.
   */
  wetteInZeile?: boolean;
};

/** Spiele, deren Auflösungszeile die Wette schon selbst nennt (z. B. „50 gesetzt“). */
const WETTE_SCHON_IN_ZEILE: ReadonlySet<RundenId> = new Set<RundenId>([
  'werVonUns',
  'glaubstDuMir',
  'kennstDuMich',
  'ichTrauMirDasZu',
]);

export const PostenKontext = createContext<PostenWissen | null>(null);

export function usePosten(): PostenWissen | null {
  return useContext(PostenKontext);
}

/** Die Posten der Runde `spiel` im Zustand `zustand`, für alle Zeilen darunter. */
export function MitPosten({
  spiel,
  zustand,
  spieler,
  erklaeren = false,
  children,
}: {
  /** null = gerade keine Runde. */
  spiel: RundenId | null;
  zustand: unknown;
  spieler: readonly { id: SpielerId; name: string }[];
  /** Erste Runde der Partie: In der Auflösung erklärt ein Satz das „!“. */
  erklaeren?: boolean;
  children: ReactNode;
}) {
  const wissen = useMemo((): PostenWissen | null => {
    let posten: PostenListe | null = null;
    if (spiel === null || zustand === null || zustand === undefined) return null;
    try {
      // Der Zustand kommt in der Lobby vom Host; fehlt etwas, zeigt das Fenster nur die Summe.
      posten = rundenlogik(spiel).posten?.(zustand as never) ?? null;
    } catch {
      posten = null;
    }
    if (!posten) return null;
    return {
      posten,
      namen: Object.fromEntries(spieler.map((s) => [s.id, s.name])),
      // Ohne Posten steht in der Auflösung kein „!“ (z. B. Wundertüte ohne Gebot): Dann erklärt
      // der Satz nichts (Lobby-Test 26.12., B26).
      erklaeren: erklaeren && Object.values(posten).some((liste) => liste.length > 0),
      wetteInZeile: !WETTE_SCHON_IN_ZEILE.has(spiel),
    };
  }, [spiel, zustand, spieler, erklaeren]);
  return <PostenKontext.Provider value={wissen}>{children}</PostenKontext.Provider>;
}
