import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Schrift } from './Schrift';
import { useTheme } from './theme';
import { abstand, kante, radius } from './tokens';

/** So lange steht ein kurzer Hinweis oben auf dem Bildschirm. */
export const HINWEIS_MS = 4000;

/** Die Hinweise, die es gibt (Textschlüssel aus /src/i18n). */
export type HinweisSchluessel = 'hausregeln.wortfilterAbgelehnt' | 'lobby.raumVollZuschauer';

const zuhoerer = new Set<(schluessel: HinweisSchluessel) => void>();

/**
 * Zeigt einen kurzen Hinweis oben über allem, egal auf welchem Bildschirm, z. B. wenn der
 * Wortfilter eine Antwort nicht zulässt.
 */
export function zeigeHinweis(schluessel: HinweisSchluessel): void {
  zuhoerer.forEach((f) => f(schluessel));
}

/**
 * Kurzer Hinweis oben auf dem Bildschirm (oben, damit ihn die Tastatur nicht verdeckt). Fängt
 * keine Berührungen ab und verschwindet von selbst. Einmal in der obersten Ebene eingehängt
 * (app/_layout.tsx).
 */
export function HinweisEinblendung() {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const oben = useSafeAreaInsets().top;
  const [hinweis, setHinweis] = useState<{ schluessel: HinweisSchluessel; nummer: number } | null>(
    null,
  );
  useEffect(() => {
    const zeigen = (schluessel: HinweisSchluessel) =>
      setHinweis((h) => ({ schluessel, nummer: (h?.nummer ?? 0) + 1 }));
    zuhoerer.add(zeigen);
    return () => {
      zuhoerer.delete(zeigen);
    };
  }, []);
  useEffect(() => {
    if (!hinweis) return;
    const zeit = setTimeout(() => setHinweis(null), HINWEIS_MS);
    return () => clearTimeout(zeit);
  }, [hinweis]);
  if (!hinweis) return null;
  return (
    <View pointerEvents="none" style={[styles.ebene, { top: oben + abstand.xl }]} testID="hinweis">
      <Animated.View
        entering={FadeIn.duration(150)}
        exiting={FadeOut.duration(250)}
        style={[
          styles.schild,
          {
            backgroundColor: farben.flaeche,
            borderColor: farben.linien,
            borderBottomColor: farben.akzent,
          },
        ]}
      >
        <Schrift art="textFett" mittig accessibilityLiveRegion="assertive">
          {t(hinweis.schluessel)}
        </Schrift>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  ebene: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  schild: {
    marginHorizontal: abstand.l,
    paddingHorizontal: abstand.l,
    paddingVertical: abstand.m,
    borderRadius: radius.karte,
    borderWidth: 1,
    borderBottomWidth: kante.kachel,
  },
});
