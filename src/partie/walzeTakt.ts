/**
 * Takt der Auslosungs-Walze, ohne React: Die App (`ui/Auslosung.tsx`) und `npm run klaenge`
 * (erzeugt `walze.wav`) rechnen mit denselben Zahlen, damit jeder Klack genau dann kommt, wenn
 * eine Kachel die Markierung passiert.
 */

/** So lange dreht die Walze, bis sie steht. */
export const WALZE_MS = 3000;

/**
 * So viele Kacheln laufen vor dem gelosten Spiel durch (gut zweieinhalb Runden durch alle
 * Spiele). Fest, damit die Klangdatei immer passt, auch mit weniger Spielen (Lobby, Hausregeln).
 */
export const WALZE_KLACKS = 65;

/**
 * Ease-out quadratisch (schnell los, immer langsamer; `Easing.out(Easing.quad)`): Wann (Anteil
 * der Zeit) ist Strecke `y` geschafft? Bis 22.12. kubisch, da kroch die letzte Kachel fast eine
 * Sekunde lang ohne Klack.
 */
export const zeitFuer = (y: number) => 1 - Math.sqrt(1 - y);

/**
 * Zeitpunkte (ms ab Start) aller Klacks: einer, wenn die Lücke zwischen zwei Kacheln die
 * Markierung passiert (wie die Zunge am Glücksrad). Der letzte kommt kurz bevor das Ziel steht.
 */
export function walzeKlackZeiten(): number[] {
  return Array.from(
    { length: WALZE_KLACKS },
    (_, i) => zeitFuer((i + 0.5) / WALZE_KLACKS) * WALZE_MS,
  );
}
