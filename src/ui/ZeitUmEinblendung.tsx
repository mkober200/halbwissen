import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Schrift } from './Schrift';
import { abstand, akzentFlaeche, kante, radius, textAufFlaeche } from './tokens';

/** So lange steht „Zeit um!“ groß auf dem Bildschirm. */
export const ZEIT_UM_MS = 1400;

const zuhoerer = new Set<() => void>();

/** Zeigt „Zeit um!“ groß über allem, egal auf welchem Bildschirm (ruft der Timer bei 0). */
export function zeigeZeitUm(): void {
  zuhoerer.forEach((f) => f());
}

/**
 * „Zeit um!“ als großer Schriftzug über dem ganzen Bildschirm, zum Klang `zeitUm` (Wunsch des
 * Nutzers 22.12.). Fängt keine Berührungen ab und verschwindet von selbst. Einmal in der
 * obersten Ebene eingehängt (app/_layout.tsx).
 */
export function ZeitUmEinblendung() {
  const { t } = useTranslation();
  const [nummer, setNummer] = useState(0);
  const [sichtbar, setSichtbar] = useState(false);
  useEffect(() => {
    const zeigen = () => {
      setNummer((n) => n + 1);
      setSichtbar(true);
    };
    zuhoerer.add(zeigen);
    return () => {
      zuhoerer.delete(zeigen);
    };
  }, []);
  useEffect(() => {
    if (!sichtbar) return;
    const zeit = setTimeout(() => setSichtbar(false), ZEIT_UM_MS);
    return () => clearTimeout(zeit);
  }, [sichtbar, nummer]);
  if (!sichtbar) return null;
  return (
    <View pointerEvents="none" style={styles.ebene} testID="zeit-um">
      <Animated.View
        entering={FadeIn.duration(150)}
        exiting={FadeOut.duration(250)}
        style={styles.schild}
      >
        <Schrift
          art="titel"
          mittig
          farbe={textAufFlaeche}
          accessibilityLiveRegion="assertive"
          allowFontScaling={false}
          style={styles.text}
        >
          {t('timer.zeitUm')}
        </Schrift>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  ebene: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  schild: {
    paddingHorizontal: abstand.xl,
    paddingVertical: abstand.l,
    borderRadius: radius.karte,
    borderBottomWidth: kante.kachel,
    backgroundColor: akzentFlaeche.basis,
    borderBottomColor: akzentFlaeche.kante,
    transform: [{ rotate: '-3deg' }],
  },
  text: { fontSize: 44, lineHeight: 52 },
});
