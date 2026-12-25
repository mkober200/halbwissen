import { createContext, useContext } from 'react';

/**
 * Lobby: Nur der Host tippt weiter (SPEC 4.4, 4.6). Auf allen anderen Handys steht an der Stelle
 * des Weiter-Knopfs, auf wen sie warten; beim Host ist `wartenAuf` null. Im Ein-Handy-Modus gibt
 * es diesen Kontext nicht.
 */
export const WeiterKontext = createContext<{ wartenAuf: string | null } | null>(null);

export function useWartenAuf(): string | null {
  return useContext(WeiterKontext)?.wartenAuf ?? null;
}

/** Ist dieses Handy der Host einer Lobby? Dort wartet „Weiter“ nach einer Auflösung kurz. */
export function useLobbyHostWeiter(): boolean {
  const kontext = useContext(WeiterKontext);
  return kontext !== null && kontext.wartenAuf === null;
}

/**
 * Lobby: So lange ist „Weiter“ beim Host gesperrt, nachdem eine Auflösung erschienen ist. Alle
 * schauen auf ihr eigenes Handy und sollen sie in Ruhe lesen (Zeitliste 10e, DECISIONS.md „Mehr
 * Zeit beim Wählen und nach Auflösungen“).
 */
export const LOBBY_WEITER_SPERRE_MS = 5_000;
