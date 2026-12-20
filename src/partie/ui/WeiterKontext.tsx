import { createContext, useContext } from 'react';

/**
 * Lobby: Nur der Host tippt weiter (SPEC 4.4, 4.6). Auf allen anderen Handys steht an der Stelle
 * des Weiter-Knopfs, auf wen sie warten. Im Ein-Handy-Modus gibt es diesen Kontext nicht.
 */
export const WeiterKontext = createContext<{ wartenAuf: string } | null>(null);

export function useWartenAuf(): string | null {
  return useContext(WeiterKontext)?.wartenAuf ?? null;
}
