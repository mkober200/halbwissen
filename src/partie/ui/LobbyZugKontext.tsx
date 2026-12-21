/**
 * Lobby: Die Bildschirme des Ein-Handy-Modus laufen auf dem eigenen Handy (DECISIONS.md „Lobby:
 * alle Spiele auf dem eigenen Handy“). Über diesen Kontext erfahren sie, dass niemand das Handy
 * weitergibt, wem es gehört und wie lange der eigene Zug noch läuft.
 */
import { createContext, useContext } from 'react';

import type { SpielerId } from '@/engine/typen';

/** Die eigene Frist; sie läuft beim Host ab (SPEC 18.4). */
export type LobbyFrist = { name: string; dauerMs: number; endet: number | null; restMs: number };

export type LobbyZug = {
  /** Wem dieses Handy gehört; null bei Zuschauern. */
  ich: SpielerId | null;
  /** Die Frist des eigenen Zugs; null ohne Frist und in Anzeige-Schritten. */
  frist: LobbyFrist | null;
  /** Führt dieses Handy die Partie? Nur der Host steuert den Ablauf. */
  istHost: boolean;
  /** Die Partie ist pausiert: Auch Countdowns auf dem eigenen Handy bleiben stehen. */
  pausiert: boolean;
};

export const LobbyZugKontext = createContext<LobbyZug | null>(null);

/** Null im Ein-Handy-Modus. */
export function useLobbyZug(): LobbyZug | null {
  return useContext(LobbyZugKontext);
}
