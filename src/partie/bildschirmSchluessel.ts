import type { PartieZustand } from '@/engine/partie';

/**
 * Kennung des Bildschirms, den die Partie gerade zeigt: Phase, Runde und Schritt des Spiels.
 * Wechselt sie, beginnt die Scrollfläche wieder oben (DECISIONS.md „Nichts bleibt oben abgeschnitten“).
 */
export function bildschirmSchluessel(z: PartieZustand): string {
  const spiel = z.runde?.zustand as { schritt?: unknown; am?: unknown } | undefined;
  const schritt = typeof spiel?.schritt === 'string' ? spiel.schritt : '';
  const am = typeof spiel?.am === 'string' ? spiel.am : '';
  return [z.phase, z.rundeIndex, z.runde?.id ?? '', schritt, am].join('|');
}

/**
 * Kennung ohne Runde und Spieler: derselbe Schritt desselben Spiels bei gleicher Spielerzahl.
 * Dafür merkt sich die Partie, wie knapp der Bildschirm gesetzt werden muss (`useEinpassen`).
 */
export function bildschirmArt(z: PartieZustand): string {
  const spiel = z.runde?.zustand as { schritt?: unknown } | undefined;
  const schritt = typeof spiel?.schritt === 'string' ? spiel.schritt : '';
  return [z.phase, z.runde?.id ?? '', schritt, z.spieler.length].join('|');
}
