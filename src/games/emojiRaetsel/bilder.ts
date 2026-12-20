import { TWEMOJI } from './twemoji';

/** Längster Schlüssel in Zeichen (UTF-16), für die Zerlegung. */
const LAENGSTER = Math.max(...Object.keys(TWEMOJI).map((k) => k.length));

/**
 * Zerlegt eine Emoji-Reihe in einzelne Emojis mit Bild. Ohne Intl.Segmenter (fehlt in Hermes):
 * an jeder Stelle das längste Emoji, für das es ein Bild gibt. Unbekannte Zeichen fallen weg.
 */
export function zerlege(emojis: string): string[] {
  const teile: string[] = [];
  let i = 0;
  while (i < emojis.length) {
    let gefunden = '';
    for (let laenge = Math.min(LAENGSTER, emojis.length - i); laenge > 0; laenge -= 1) {
      const stueck = emojis.slice(i, i + laenge);
      if (TWEMOJI[stueck]) {
        gefunden = stueck;
        break;
      }
    }
    if (gefunden) {
      teile.push(gefunden);
      i += gefunden.length;
    } else {
      i += 1;
    }
  }
  return teile;
}

/** Das SVG eines Emojis, oder undefined, wenn es nicht gebündelt ist. */
export const bildVon = (emoji: string): string | undefined => TWEMOJI[emoji];
