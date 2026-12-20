import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, PanResponder, StyleSheet, View } from 'react-native';

import { useTheme } from './theme';
import { abstand, TIPPFLAECHE_MIN } from './tokens';
import { formatiereZahl } from './zahlen';

/** Schrittweite des Reglers: grob genug für den Daumen, fein genug bei wenigen Chips. */
export function reglerSchritt(max: number): number {
  return max >= 1000 ? 10 : 1;
}

/** Wert aus der Position auf der Spur, gerundet auf die Schrittweite (0 bis max). */
export function wertAusPosition(
  x: number,
  breite: number,
  max: number,
  schritt = reglerSchritt(max),
): number {
  if (breite <= 0 || max <= 0) return 0;
  const anteil = Math.min(1, Math.max(0, x / breite));
  const wert = Math.round((anteil * max) / schritt) * schritt;
  return Math.min(max, wert);
}

/**
 * Schieberegler für einen Einsatz: im Finale 0 bis zum ganzen Chipstand (SPEC 7), beim Wetten
 * 0 bis 500 in Zehnerschritten (DECISIONS.md).
 */
export function EinsatzRegler({
  wert,
  max,
  onAendern,
  schritt: festerSchritt,
  beschriftung,
  testID = 'einsatz-regler',
}: {
  wert: number;
  max: number;
  onAendern: (wert: number) => void;
  /** Feste Schrittweite; ohne Angabe 1 bzw. 10 ab 1.000 Chips. */
  schritt?: number;
  /** Vorgelesener Name des Reglers; ohne Angabe der des Finales. */
  beschriftung?: string;
  testID?: string;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const [breite, setBreite] = useState(0);

  const handler = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) =>
          onAendern(wertAusPosition(e.nativeEvent.locationX, breite, max, festerSchritt)),
        onPanResponderMove: (e) =>
          onAendern(wertAusPosition(e.nativeEvent.locationX, breite, max, festerSchritt)),
        onPanResponderTerminationRequest: () => false,
      }).panHandlers,
    [breite, max, onAendern, festerSchritt],
  );

  const anteil = max > 0 ? wert / max : 0;
  const schritt = festerSchritt ?? Math.max(reglerSchritt(max), Math.round(max / 20));

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={beschriftung ?? t('finale.regler')}
      accessibilityValue={{
        min: 0,
        max,
        now: wert,
        text: t('chips.betrag', { betrag: formatiereZahl(wert) }),
      }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        const neu = e.nativeEvent.actionName === 'increment' ? wert + schritt : wert - schritt;
        onAendern(Math.min(max, Math.max(0, neu)));
      }}
      onLayout={(e: LayoutChangeEvent) => {
        setBreite(e.nativeEvent.layout.width);
      }}
      style={styles.flaeche}
      testID={testID}
      {...handler}
    >
      <View pointerEvents="none" style={[styles.spur, { backgroundColor: farben.linien }]}>
        <View style={[styles.voll, { width: `${anteil * 100}%`, backgroundColor: farben.chips }]} />
      </View>
      <View
        pointerEvents="none"
        style={[
          styles.griff,
          {
            left: anteil * breite - GRIFF / 2,
            backgroundColor: farben.flaeche,
            borderColor: farben.text,
          },
        ]}
      />
    </View>
  );
}

const GRIFF = 32;

const styles = StyleSheet.create({
  flaeche: { height: TIPPFLAECHE_MIN, justifyContent: 'center', marginHorizontal: abstand.s },
  spur: { height: 8, borderRadius: 4, overflow: 'hidden' },
  voll: { height: '100%' },
  griff: {
    position: 'absolute',
    width: GRIFF,
    height: GRIFF,
    borderRadius: GRIFF / 2,
    borderWidth: 3,
  },
});
