import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { KARTEN_VERHAELTNIS, KartenRueckseite } from '@/ui/SaeulenKarte';
import { wahlSymbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import {
  bewegung,
  harteKante,
  kante,
  minusFlaeche,
  plusFlaeche,
  radius,
  schriftfamilie,
  schriftgroesse,
  textAufFlaeche,
} from '@/ui/tokens';
import { useBewegungReduziert } from '@/ui/zugang';
import type { Wahl } from '../logic';

/** Dauer, bis eine Karte umgedreht ist. */
export const DREHEN_MS = 420;

/** Fläche einer Karte: Teilen grün, Nehmen rot; nie nur über die Farbe (Symbol und Wort). */
export const KARTEN_FARBE: Record<Wahl, string> = { teilen: plusFlaeche, nehmen: minusFlaeche };

/** Vorderseite einer Karte: Symbol und Wort auf der Farbfläche. */
export function WahlKarteVorne({ wahl, breite }: { wahl: Wahl; breite: number }) {
  const { t } = useTranslation();
  const { modus } = useTheme();
  const Symbol = wahlSymbol[wahl];
  const mitWort = breite >= 64;
  return (
    <View
      accessible={false}
      style={[
        styles.karte,
        {
          width: breite,
          height: breite * KARTEN_VERHAELTNIS,
          backgroundColor: KARTEN_FARBE[wahl],
          borderColor: harteKante[modus],
        },
      ]}
    >
      <Symbol
        size={Math.round(breite * (mitWort ? 0.45 : 0.6))}
        color={textAufFlaeche}
        weight="fill"
      />
      {mitWort ? (
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={[styles.wort, { fontSize: Math.max(schriftgroesse.minimum, breite * 0.17) }]}
        >
          {t(`halbeHalbe.${wahl}`)}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Karte, die verdeckt liegt und nach `verzoegerungMs` umgedreht wird (Auflösung). Mit
 * reduzierter Bewegung liegt sie gleich offen.
 */
export function WahlKarteUmdrehen({
  wahl,
  breite,
  verzoegerungMs,
}: {
  wahl: Wahl;
  breite: number;
  verzoegerungMs: number;
}) {
  const { t } = useTranslation();
  const reduziert = useBewegungReduziert();
  // 0 = Rückseite oben, 1 = Vorderseite oben
  const seite = useSharedValue(reduziert ? 1 : 0);
  useEffect(() => {
    if (reduziert) return;
    seite.set(
      withDelay(
        verzoegerungMs,
        withTiming(1, { duration: DREHEN_MS, easing: Easing.inOut(Easing.quad) }),
      ),
    );
  }, [reduziert, seite, verzoegerungMs]);
  const rueckseite = useAnimatedStyle(() => ({
    transform: [
      { perspective: 600 },
      { rotateY: `${interpolate(seite.value, [0, 0.5], [0, 90], 'clamp')}deg` },
    ],
    opacity: seite.value < 0.5 ? 1 : 0,
  }));
  const vorderseite = useAnimatedStyle(() => ({
    transform: [
      { perspective: 600 },
      { rotateY: `${interpolate(seite.value, [0.5, 1], [-90, 0], 'clamp')}deg` },
    ],
    opacity: seite.value >= 0.5 ? 1 : 0,
  }));
  return (
    <View
      accessible
      accessibilityLabel={t(`halbeHalbe.${wahl}`)}
      style={{ width: breite, height: breite * KARTEN_VERHAELTNIS }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, rueckseite]}>
        <KartenRueckseite breite={breite} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, vorderseite]}>
        <WahlKarteVorne wahl={wahl} breite={breite} />
      </Animated.View>
    </View>
  );
}

/** Abstand zwischen zwei umgedrehten Karten in der Auflösung. */
export const AUFDECKEN_ABSTAND_MS = DREHEN_MS + bewegung.lang * 2;

const styles = StyleSheet.create({
  karte: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 2.5,
    borderBottomWidth: 2.5 + kante.kachel,
    borderRadius: radius.karte - 2,
  },
  wort: { fontFamily: schriftfamilie.titelExtra, color: textAufFlaeche },
});
