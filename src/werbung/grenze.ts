/**
 * Grenze ohne Internet (DECISIONS.md „Werbung ohne Internet: eigene Werbung und Grenze“). Reine
 * Logik ohne React Native. Kommt nach einer Partie keine Werbung (meist, weil das Handy offline
 * ist), zählt die App mit. Nach {@link OFFLINE_GRENZE} solchen Partien muss das Handy einmal kurz
 * online sein, bevor die nächste Partie startet. Eine laufende Partie wird nie unterbrochen. Mit
 * der Vollversion gibt es weder Werbung noch Grenze.
 */

/** So viele Partien ohne Werbung hintereinander gehen, dann einmal online gehen. */
export const OFFLINE_GRENZE = 2;

/** Neuer Zählerstand nach einer Partie: Werbung gezeigt = wieder bei 0, sonst eins mehr. */
export function nachPartie(zaehler: number, werbungGezeigt: boolean): number {
  return werbungGezeigt ? 0 : zaehler + 1;
}

/** Muss das Handy vor der nächsten Partie online sein? */
export function mussOnlineSein(zaehler: number, vollversion: boolean): boolean {
  return !vollversion && zaehler >= OFFLINE_GRENZE;
}
