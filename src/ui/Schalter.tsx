import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { Schrift } from './Schrift';
import { useTheme } from './theme';
import { abstand, TIPPFLAECHE_MIN } from './tokens';

type Props = {
  titel: string;
  beschreibung?: string;
  wert: boolean;
  onAendern: (wert: boolean) => void;
  testID?: string;
};

/** Zeile mit An/Aus-Schalter. Die ganze Zeile ist antippbar. */
export function Schalter({ titel, beschreibung, wert, onAendern, testID }: Props) {
  const { farben } = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: wert }}
      accessibilityLabel={titel}
      accessibilityHint={beschreibung}
      onPress={() => onAendern(!wert)}
      testID={testID}
      style={styles.zeile}
    >
      <View style={styles.texte}>
        <Schrift art="textFett">{titel}</Schrift>
        {beschreibung ? (
          <Schrift art="klein" gedaempft>
            {beschreibung}
          </Schrift>
        ) : null}
      </View>
      <Switch
        value={wert}
        onValueChange={onAendern}
        trackColor={{ false: farben.textGedaempft, true: farben.akzent }}
        thumbColor={farben.flaeche}
        ios_backgroundColor={farben.textGedaempft}
        // Die Zeile selbst ist das Bedienelement für Screenreader.
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  zeile: {
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    paddingVertical: abstand.s,
  },
  texte: {
    flex: 1,
    gap: 2,
  },
});
