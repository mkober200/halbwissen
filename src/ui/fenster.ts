import { createContext, useContext } from 'react';
import { useWindowDimensions } from 'react-native';

/** Breite und Höhe, auf die sich ein Bildschirm einrichtet. */
export type Fenster = { width: number; height: number };

const FensterKontext = createContext<Fenster | null>(null);

/**
 * Gibt einem Bildschirm eine andere Größe vor als die des Geräts: Auf dem großen Bildschirm läuft
 * die Partie in einer Bühne im Hochformat, obwohl das Gerät quer liegt (DECISIONS.md „Großer
 * Bildschirm: Stufe 1“).
 */
export const FensterProvider = FensterKontext.Provider;

/** Größe für das Layout: die der Bühne, sonst die des Geräts. */
export function useFenster(): Fenster {
  const geraet = useWindowDimensions();
  const eigene = useContext(FensterKontext);
  return eigene ?? { width: geraet.width, height: geraet.height };
}
