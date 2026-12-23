import { useSchriftFaktor } from './zugang';
import { useFenster } from './fenster';

/**
 * Sinnvolle Trennstellen für lange Wörter in Spielnamen (DECISIONS.md „Spielnamen brechen nie
 * mitten im Wort um“). Jedes Wort eines Spielnamens mit mehr als `OHNE_TRENNSTELLE` Zeichen
 * braucht hier einen Eintrag, das prüft ein Test.
 */
export const TRENNSTELLEN: Readonly<Record<string, string>> = {
  Buchstabensalat: 'Buchstaben|salat',
  Fachgebiet: 'Fach|gebiet',
  Wundertüte: 'Wunder|tüte',
  Chipturm: 'Chip|turm',
  'Halbe-halbe': 'Halbe-|halbe',
  Reaktion: 'Reak|tion',
  Zeitstrahl: 'Zeit|strahl',
  'Top-10-Liste': 'Top-10-|Liste',
  'Emoji-Botschaft': 'Emoji-|Botschaft',
};

/** Bis zu dieser Länge passt ein Wort überall in eine Zeile und braucht keine Trennstelle. */
export const OHNE_TRENNSTELLE = 9;

/**
 * Setzt in Wörter, die länger als `maxZeichen` sind, einen Bindestrich mit Zeilenumbruch an der
 * hinterlegten Stelle: „Buchstabensalat“ wird „Buchstaben-“ und „salat“. So bleibt nie ein
 * einzelner Buchstabe allein in der nächsten Zeile. Kürzere Wörter und Wörter ohne Eintrag
 * bleiben, wie sie sind. Auslassungspunkte bleiben am Wort davor.
 */
export function trenneName(name: string, maxZeichen: number): string {
  return (
    name
      .split(' ')
      .map((wort) => {
        const stelle = TRENNSTELLEN[wort];
        if (wort.length <= maxZeichen || !stelle) return wort;
        // Steht an der Stelle schon ein Bindestrich, kommt kein zweiter dazu.
        return stelle.replace(/-?\|/, '-\n');
      })
      .join(' ')
      // „…?“ bleibt am Wort davor und steht nie allein in der nächsten Zeile.
      .replace(/ …/g, '\u00A0…')
  );
}

/** Mittlere Breite eines Zeichens der fetten Überschrift-Schrift, als Anteil der Schriftgröße. */
const ZEICHEN_BREITE = 0.62;

/** So viele Zeichen der Überschrift-Schrift passen in eine Zeile dieser Breite. */
export function zeichenProZeile(breitePt: number, schriftPt: number): number {
  return Math.max(1, Math.floor(breitePt / (schriftPt * ZEICHEN_BREITE)));
}

/**
 * Spielname für eine Überschrift: bei Bedarf mit Bindestrich getrennt. `randPt` ist alles, was
 * von der Bildschirmbreite abgeht (Ränder, Symbol daneben).
 */
export function useGetrennterName(name: string, schriftPt: number, randPt: number): string {
  const { width } = useFenster();
  const faktor = useSchriftFaktor();
  return trenneName(name, zeichenProZeile(width - randPt, schriftPt * faktor));
}
