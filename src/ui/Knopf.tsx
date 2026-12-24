import type { Icon } from 'phosphor-react-native';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Schrift } from './Schrift';
import { SYMBOL_GEWICHT } from './symbole';
import { useTheme } from './theme';
import {
  abstand,
  akzentFlaeche,
  feder,
  kante,
  kraeftigerRand,
  radius,
  TIPPFLAECHE_MIN,
  textAufAkzent,
} from './tokens';
import { useBewegungReduziert } from './zugang';
import { Taste } from './Taste';

export type KnopfArt = 'haupt' | 'zweit' | 'text';

type Props = {
  titel: string;
  onPress: () => void;
  /** haupt: die eine Hauptaktion (Signalrot), zweit: mit Rahmen, text: ohne Fläche. */
  art?: KnopfArt;
  symbol?: Icon;
  deaktiviert?: boolean;
  /** Vorgelesener Text, falls er vom sichtbaren Titel abweicht. */
  beschriftung?: string;
  testID?: string;
  /** Wenig Innenabstand, für mehrere Knöpfe nebeneinander. */
  kompakt?: boolean;
  style?: StyleProp<ViewStyle>;
  /** `false`: erst beim Loslassen auslösen (siehe `Taste`). */
  sofort?: boolean;
  /** Etwas läuft: Drehkreis statt Symbol, Knopf gesperrt. */
  laedt?: boolean;
};

/**
 * Knopf wie eine echte Taste (DECISIONS.md „Neues Design“): Haupt- und Zweit-Knopf haben eine
 * dicke Unterkante und sinken beim Drücken hinein (SPEC 16.1, 16.6). Mindestens 48 pt hoch.
 */
export function Knopf({
  titel,
  onPress,
  art = 'haupt',
  symbol: Symbol,
  deaktiviert: gesperrt = false,
  beschriftung,
  testID,
  kompakt = false,
  style,
  sofort,
  laedt = false,
}: Props) {
  const deaktiviert = gesperrt || laedt;
  const { farben, modus } = useTheme();
  const reduziert = useBewegungReduziert();
  const gedrueckt = useSharedValue(0);

  const bewegung = useAnimatedStyle(() => ({
    transform: [
      { translateY: art === 'text' ? 0 : gedrueckt.value * (kante.knopf - 2) },
      { scale: 1 - gedrueckt.value * 0.02 },
    ],
  }));

  const druck = (wert: number) => {
    if (reduziert) return;
    gedrueckt.set(withSpring(wert, feder));
  };

  // Der Knopf löst schon beim Berühren aus. Wird er dadurch gesperrt, kommt kein „losgelassen“
  // mehr an: Dann federt er hier von selbst zurück.
  useEffect(() => {
    if (deaktiviert) gedrueckt.set(0);
  }, [deaktiviert, gedrueckt]);

  const textFarbe = art === 'haupt' ? textAufAkzent : farben.text;
  const flaeche: ViewStyle =
    art === 'haupt'
      ? {
          backgroundColor: farben.akzent,
          borderBottomWidth: kante.knopf,
          borderColor: akzentFlaeche.kante,
        }
      : art === 'zweit'
        ? {
            backgroundColor: farben.flaeche,
            borderWidth: 2.5,
            borderBottomWidth: kante.knopf - 1,
            borderColor: kraeftigerRand[modus],
          }
        : {};

  return (
    <Taste
      accessibilityRole="button"
      accessibilityLabel={beschriftung ?? titel}
      accessibilityState={{ disabled: deaktiviert }}
      disabled={deaktiviert}
      onPress={onPress}
      sofort={sofort}
      onPressIn={() => druck(1)}
      onPressOut={() => druck(0)}
      testID={testID}
      style={[styles.tippflaeche, style]}
    >
      <Animated.View
        style={[
          styles.knopf,
          art === 'text' ? styles.textKnopf : styles.flaechenKnopf,
          flaeche,
          kompakt && styles.kompakt,
          deaktiviert && styles.deaktiviert,
          bewegung,
        ]}
      >
        {laedt ? (
          <ActivityIndicator color={textFarbe} testID={testID ? `${testID}-laedt` : undefined} />
        ) : Symbol ? (
          <View>
            <Symbol size={24} color={textFarbe} weight={SYMBOL_GEWICHT} />
          </View>
        ) : null}
        <Schrift
          art="knopf"
          farbe={textFarbe}
          numberOfLines={2}
          // Passt der Text bei großer Schrift nicht in zwei Zeilen, wird er kleiner statt
          // abgeschnitten (10b: Kennst du mich?, „Eine Nacht im Spukschloss, 150 Chips“).
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          mittig
          style={art === 'text' && styles.unterstrichen}
        >
          {titel}
        </Schrift>
      </Animated.View>
    </Taste>
  );
}

const styles = StyleSheet.create({
  tippflaeche: {
    minHeight: TIPPFLAECHE_MIN,
    alignSelf: 'stretch',
  },
  knopf: {
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.s,
  },
  flaechenKnopf: {
    borderRadius: radius.gross,
    paddingHorizontal: abstand.l,
    paddingVertical: abstand.s,
  },
  textKnopf: {
    minHeight: TIPPFLAECHE_MIN,
    paddingHorizontal: abstand.m,
  },
  kompakt: {
    paddingHorizontal: abstand.xs,
  },
  unterstrichen: {
    textDecorationLine: 'underline',
  },
  deaktiviert: {
    opacity: 0.45,
  },
});
