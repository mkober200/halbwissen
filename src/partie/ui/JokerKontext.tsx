/** Was die Joker der laufenden Runde für die Bildschirme bedeuten (SPEC 8). */
import { createContext, useContext } from 'react';

import type { SpielerId } from '@/engine/typen';

export type JokerWirkung = {
  /** Wer in dieser Runde nur die halbe Zeit hat. */
  halbiert: ReadonlySet<SpielerId>;
  /** Wessen Gewinne und Verluste doppelt zählen. */
  doppelt: ReadonlySet<SpielerId>;
};

const LEER: JokerWirkung = { halbiert: new Set(), doppelt: new Set() };

export const JokerKontext = createContext<JokerWirkung>(LEER);

export function useJokerWirkung(): JokerWirkung {
  return useContext(JokerKontext);
}
