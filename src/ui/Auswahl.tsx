import { Pressable, StyleSheet, View } from 'react-native';

import { Schrift } from './Schrift';
import { useTheme } from './theme';
import { abstand, radius, TIPPFLAECHE_MIN } from './tokens';

export type Option<W extends string> = { wert: W; titel: string };

type Props<W extends string> = {
  optionen: readonly Option<W>[];
  wert: W;
  onWahl: (wert: W) => void;
  /** Wird vom Screenreader als Name der Gruppe vorgelesen. */
  beschriftung: string;
  /** Alle Möglichkeiten in einer Reihe, ohne Mindestbreite (z. B. die fünf Einsätze). */
  kompakt?: boolean;
  testID?: string;
};

/** Eine von wenigen Möglichkeiten wählen, z. B. Schriftgröße „System“ oder „Groß“. */
export function Auswahl<W extends string>({
  optionen,
  wert,
  onWahl,
  beschriftung,
  kompakt = false,
  testID,
}: Props<W>) {
  const { farben } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={beschriftung}
      testID={testID}
      style={[styles.gruppe, { borderColor: farben.text }]}
    >
      {optionen.map((option) => {
        const gewaehlt = option.wert === wert;
        return (
          <Pressable
            key={option.wert}
            accessibilityRole="radio"
            accessibilityState={{ checked: gewaehlt }}
            accessibilityLabel={option.titel}
            onPress={() => onWahl(option.wert)}
            style={[
              styles.option,
              kompakt && styles.kompakt,
              { backgroundColor: gewaehlt ? farben.text : farben.flaeche },
            ]}
          >
            <Schrift art="textFett" farbe={gewaehlt ? farben.hintergrund : farben.text} mittig>
              {option.titel}
            </Schrift>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  gruppe: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 2,
    borderRadius: radius.klein + 2,
    overflow: 'hidden',
  },
  kompakt: { minWidth: 0, paddingHorizontal: abstand.xs },
  option: {
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 88,
    minHeight: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: abstand.s,
    paddingVertical: abstand.xs,
  },
});
