/**
 * Hausregel „Tempo“ für die Timer auf dem Bildschirm (SPEC 4.8, 15.2). Die Partie legt den
 * Faktor fest; ohne Partie (Probierrunde, Bausteine) gilt 1.
 */
import { createContext, useContext } from 'react';

export const TempoKontext = createContext<number>(1);

export function useTempo(): number {
  return useContext(TempoKontext);
}
