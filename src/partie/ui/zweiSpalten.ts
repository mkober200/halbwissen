import { createContext, useContext } from 'react';

/**
 * Ab so vielen Zeilen stehen Spielerzeilen einer Auflösung in zwei Spalten
 * (DECISIONS.md „Auflösung in zwei Spalten ab 8 Spielern“).
 */
export const ZWEI_SPALTEN_AB = 8;

const ZweiSpaltenKontext = createContext(false);

/** Meldet den Zeilen darin, dass sie nur eine halbe Bildschirmbreite haben. */
export const ZweiSpaltenProvider = ZweiSpaltenKontext.Provider;

/** `true`, wenn die Zeile in einer von zwei Spalten steht und schmal sein muss. */
export function useZweiSpalten(): boolean {
  return useContext(ZweiSpaltenKontext);
}

const FlachKontext = createContext(false);

/** Meldet den Zeilen darin, dass sie so flach wie möglich sein müssen (kleines Handy, viele Zeilen). */
export const FlachProvider = FlachKontext.Provider;

/** `true`, wenn die Zeile so flach wie möglich sein muss. */
export function useFlach(): boolean {
  return useContext(FlachKontext);
}

/** Ab so vielen Zeilen in einer Spalte werden sie auf kleinen Handys sehr knapp noch flacher. */
export const FLACH_AB = 6;

/**
 * Der kleine Text unter dem Namen für eine schmale Zeile: nur der erste Teil, also das eigene
 * Ergebnis („1.405 Tassen“, „Glaub ich nicht“). Was nach „ · “, „, “ oder „ – “ folgt (meist die
 * Wette), entfällt; was sie gebracht hat, zeigt die Chip-Pille rechts.
 */
export function kurzerZusatz(zusatz: string): string {
  const erster = zusatz.split(/ · |, | – /)[0];
  return erster ? erster : zusatz;
}
