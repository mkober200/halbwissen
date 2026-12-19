import type { Icon } from 'phosphor-react-native';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Schrift } from './Schrift';
import { SYMBOL_GEWICHT } from './symbole';
import { useTheme } from './theme';
import { abstand, feder, radius, TIPPFLAECHE_MIN, textAufAkzent } from './tokens';
import { useBewegungReduziert } from './zugang';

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
};

const KANTE = 3;

/**
 * Knopf wie eine echte Taste: Der Haupt-Knopf hat eine dunklere Unterkante und
 * gibt beim Drücken leicht nach (SPEC 16.1, 16.6). Mindestens 48 pt hoch.
 */
export function Knopf({
  titel,
  onPress,
  art = 'haupt',
  symbol: Symbol,
  deaktiviert = false,
  beschriftung,
  testID,
  kompakt = false,
  style,
}: Props) {
  const { farben } = useTheme();
  const reduziert = useBewegungReduziert();
  const gedrueckt = useSharedValue(0);

  const bewegung = useAnimatedStyle(() => ({
    transform: [
      { translateY: art === 'haupt' ? gedrueckt.value * (KANTE - 1) : 0 },
      { scale: 1 - gedrueckt.value * 0.02 },
    ],
  }));

  const druck = (wert: number) => {
    if (reduziert) return;
    gedrueckt.set(withSpring(wert, feder));
  };

  const textFarbe = art === 'haupt' ? textAufAkzent : farben.text;
  const flaeche: ViewStyle =
    art === 'haupt'
      ? { backgroundColor: farben.akzent, borderBottomWidth: KANTE, borderColor: KANTENFARBE }
      : art === 'zweit'
        ? { backgroundColor: farben.flaeche, borderWidth: 2, borderColor: farben.text }
        : {};

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={beschriftung ?? titel}
      accessibilityState={{ disabled: deaktiviert }}
      disabled={deaktiviert}
      onPress={onPress}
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
        {Symbol && (
          <View>
            <Symbol size={24} color={textFarbe} weight={SYMBOL_GEWICHT} />
          </View>
        )}
        <Schrift
          art="knopf"
          farbe={textFarbe}
          numberOfLines={2}
          mittig
          style={art === 'text' && styles.unterstrichen}
        >
          {titel}
        </Schrift>
      </Animated.View>
    </Pressable>
  );
}

/** Dunklere Unterkante des Haupt-Knopfs: Tinte, halb durchsichtig über Signalrot. */
const KANTENFARBE = 'rgba(27, 26, 31, 0.35)';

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
    borderRadius: radius.karte - 4,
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
