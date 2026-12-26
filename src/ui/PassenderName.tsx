import { useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Schrift } from './Schrift';
import { schriftgroesse, zeilenhoehe } from './tokens';
import { zeilenBreite } from './trennung';
import { useSchriftFaktor } from './zugang';

/**
 * So weit wird ein Name höchstens kleiner, bevor er mit „…“ gekürzt wird: bis zur kleinsten
 * Schrift der App (15 pt, DECISIONS.md „Kein Scrollen: Bildschirme passen sich an“), also auf
 * etwa 88 %.
 */
export const NAME_KLEINSTES = schriftgroesse.minimum / schriftgroesse.text;

/**
 * Faktor (höchstens 1, mindestens `NAME_KLEINSTES`), um den ein einzeiliger Name kleiner werden muss,
 * damit er in `platz` passt. Ohne gemessene Breite bleibt die Schrift, wie sie ist.
 */
export function nameFaktor(name: string, platz: number | null, schriftPt: number): number {
  if (platz === null) return 1;
  const breite = zeilenBreite(name, schriftPt);
  if (breite <= platz) return 1;
  return Math.max(NAME_KLEINSTES, platz / breite);
}

/**
 * Ein Faktor für alle Namen einer Auswahl: der kleinste, den einer von ihnen braucht. So stehen
 * alle Kacheln in derselben Schriftgröße da.
 */
export function gemeinsamerNameFaktor(
  namen: readonly string[],
  platz: number | null,
  schriftPt: number,
): number {
  return namen.reduce((kleinster, n) => Math.min(kleinster, nameFaktor(n, platz, schriftPt)), 1);
}

type Props = {
  name: string;
  /**
   * Fester Faktor statt des eigenen: wenn mehrere gleich breite Namen dieselbe Größe haben sollen
   * (siehe `gemeinsamerNameFaktor`).
   */
  faktor?: number;
  /** Meldet die gemessene Breite, z. B. für `gemeinsamerNameFaktor`. */
  onPlatz?: (breite: number) => void;
  mittig?: boolean;
  /** Für die Fläche um den Namen, z. B. `flex: 1` in einer Reihe. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * Ein Spielername in einer Zeile, fett. Passt er nicht in seinen Platz, wird die Schrift erst
 * kleiner (höchstens bis 15 pt); nur was dann noch übersteht, wird mit „…“ gekürzt. Vorher blieb
 * von „Maximilian“ in engen Kacheln nur „Ma…“ (Prüfung 26.12.2026). Die Zeile bleibt so hoch wie
 * mit voller Schrift, damit Kacheln und Zeilen nebeneinander auf einer Linie bleiben.
 */
export function PassenderName({ name, faktor: fest, onPlatz, mittig, style, testID }: Props) {
  const schriftFaktor = useSchriftFaktor();
  const [platz, setPlatz] = useState<number | null>(null);
  const basis = schriftgroesse.text * schriftFaktor;
  return (
    <View
      style={[styles.flaeche, style]}
      onLayout={(e) => {
        const breite = e.nativeEvent.layout.width;
        setPlatz(breite);
        onPlatz?.(breite);
      }}
      testID={testID ? `${testID}-platz` : undefined}
    >
      <Schrift
        art="textFett"
        numberOfLines={1}
        mittig={mittig}
        style={{
          fontSize: basis * (fest ?? nameFaktor(name, platz, basis)),
          lineHeight: Math.round(basis * zeilenhoehe.text),
        }}
        testID={testID}
      >
        {name}
      </Schrift>
    </View>
  );
}

const styles = StyleSheet.create({
  flaeche: { alignSelf: 'stretch' },
});
