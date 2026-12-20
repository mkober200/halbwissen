import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Schrift } from './Schrift';
import { SYMBOL_GEWICHT, symbol } from './symbole';
import { useTheme } from './theme';
import {
  abstand,
  kante,
  kraeftigerRand,
  minusFlaeche,
  neutralFlaeche,
  plusFlaeche,
  radius,
  textAufFlaeche,
} from './tokens';

export type BannerArt = 'info' | 'erfolg' | 'fehler';

type Props = {
  art: BannerArt;
  text: string;
  titel?: string;
  /** Mit Dauer läuft unten ein Fortschrittsbalken, danach kommt `onFertig`. */
  dauerMs?: number;
  onFertig?: () => void;
  testID?: string;
};

const SYMBOLE = { info: symbol.info, erfolg: symbol.erfolg, fehler: symbol.fehler } as const;

/**
 * Hinweisleiste, z. B. „Verbindung weg …“. Die Art ist immer am Symbol erkennbar,
 * nie nur an der Farbe (SPEC 18.10).
 */
export function Banner({ art, text, titel, dauerMs, onFertig, testID }: Props) {
  const { farben, modus } = useTheme();
  const Symbol = SYMBOLE[art];
  const farbe = art === 'erfolg' ? farben.richtig : art === 'fehler' ? farben.falsch : farben.text;
  // Farbfeld hinter dem Symbol: dunkel genug für ein weißes Symbol, in beiden Modi gleich.
  const feld =
    art === 'erfolg' ? plusFlaeche : art === 'fehler' ? minusFlaeche : neutralFlaeche.basis;

  return (
    <View
      accessible
      accessibilityRole={art === 'fehler' ? 'alert' : 'summary'}
      accessibilityLiveRegion="polite"
      testID={testID}
      style={[
        styles.banner,
        { backgroundColor: farben.flaeche, borderColor: kraeftigerRand[modus] },
      ]}
    >
      <View style={styles.zeile}>
        <View style={[styles.feld, { backgroundColor: feld }]}>
          <Symbol size={24} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
        </View>
        <View style={styles.texte}>
          {titel ? <Schrift art="textFett">{titel}</Schrift> : null}
          <Schrift>{text}</Schrift>
        </View>
      </View>
      {dauerMs ? <Fortschritt dauerMs={dauerMs} onFertig={onFertig} farbe={farbe} /> : null}
    </View>
  );
}

type FortschrittProps = { dauerMs: number; onFertig?: () => void; farbe: string };

/** Balken, der in `dauerMs` voll läuft. Auch bei „Bewegung reduzieren“ sichtbar, weil er Zeit anzeigt. */
export function Fortschritt({ dauerMs, onFertig, farbe }: FortschrittProps) {
  const { farben } = useTheme();
  const anteil = useSharedValue(0);
  const fertig = useRef(onFertig);

  useEffect(() => {
    fertig.current = onFertig;
  }, [onFertig]);

  useEffect(() => {
    anteil.set(withTiming(1, { duration: dauerMs, easing: Easing.linear }));
    const zeit = setTimeout(() => fertig.current?.(), dauerMs);
    return () => clearTimeout(zeit);
  }, [anteil, dauerMs]);

  const stil = useAnimatedStyle(() => ({ width: `${anteil.value * 100}%` }));

  return (
    <View style={[styles.spur, { backgroundColor: farben.linien }]}>
      <Animated.View style={[styles.balken, { backgroundColor: farbe }, stil]} />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderWidth: 2,
    borderBottomWidth: 2 + kante.kachel,
    borderRadius: radius.kachel,
    padding: abstand.m,
    gap: abstand.s,
  },
  feld: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zeile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
  },
  texte: {
    flex: 1,
    gap: abstand.xs,
  },
  spur: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  balken: {
    height: '100%',
  },
});
