import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { Icon } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { setzeEinstellung } from '@/einstellungen/store';
import { Knopf } from '@/ui/Knopf';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, akzentFlaeche, textAufFlaeche, TIPPFLAECHE_MIN } from '@/ui/tokens';
import { Taste } from '@/ui/Taste';

/** Ab diesem Anteil des Wechsels blenden Knöpfe und Hauptaktion ein. */
const AB = 0.35;

type Props = {
  /** Nur im Intro: Fortschritt des Wechsels zum Startbildschirm (0 bis 1). Ohne Angabe: fertig. */
  wechsel?: SharedValue<number>;
};

/** Ein Symbol-Knopf in der Kopfzeile, 48 pt Tippfläche. */
function KopfKnopf({
  symbol: Symbol,
  beschriftung,
  onPress,
  testID,
}: {
  symbol: Icon;
  beschriftung: string;
  onPress: () => void;
  testID: string;
}) {
  return (
    <Taste
      accessibilityRole="button"
      accessibilityLabel={beschriftung}
      onPress={onPress}
      style={({ pressed }) => [styles.knopf, pressed && styles.gedrueckt]}
      testID={testID}
    >
      <View style={styles.kreis}>
        <Symbol size={24} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
      </View>
    </Taste>
  );
}

/** Rechts oben auf der roten Fläche: Hell/Dunkel, Anleitung und Einstellungen (DECISIONS.md). */
export function KopfKnoepfe() {
  const { t } = useTranslation();
  const { modus } = useTheme();
  // Das Symbol zeigt, wohin der Knopf wechselt: im hellen Design der Mond, im dunklen die Sonne.
  const zuDunkel = modus === 'hell';
  return (
    <View style={styles.knoepfe}>
      <KopfKnopf
        symbol={zuDunkel ? symbol.dunkel : symbol.hell}
        beschriftung={t(zuDunkel ? 'start.zuDunkel' : 'start.zuHell')}
        onPress={() => void setzeEinstellung('farbschema', zuDunkel ? 'dunkel' : 'hell')}
        testID="start-farbschema"
      />
      <KopfKnopf
        symbol={symbol.anleitung}
        beschriftung={t('start.anleitung')}
        onPress={() => router.push('/anleitung')}
        testID="start-anleitung"
      />
      <KopfKnopf
        symbol={symbol.einstellungen}
        beschriftung={t('start.einstellungen')}
        onPress={() => router.push('/einstellungen')}
        testID="start-einstellungen"
      />
    </View>
  );
}

/**
 * Im Intro: Kopf-Knöpfe und „Spiel starten“ nur als Bild. Sie blenden beim Wechsel ein,
 * damit das letzte Bild des Intros dem Startbildschirm gleicht. Nicht bedienbar.
 */
export function IntroVorschau({ wechsel, children }: Required<Props> & { children: ReactNode }) {
  const stil = useAnimatedStyle(() => ({
    opacity: interpolate(wechsel.value, [AB, 1], [0, 1], 'clamp'),
  }));
  return (
    <Animated.View
      style={stil}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {children}
    </Animated.View>
  );
}

/** Die Hauptaktion des Startbildschirms (SPEC 11): führt zu „Modus wählen“. */
export function SpielStartenKnopf() {
  const { t } = useTranslation();
  return (
    <Knopf
      titel={t('start.spielStarten')}
      symbol={symbol.spielen}
      onPress={() => router.push('/spielen')}
      testID="start-spielen"
      style={styles.spielen}
    />
  );
}

const styles = StyleSheet.create({
  spielen: { alignSelf: 'stretch' },
  knoepfe: { flexDirection: 'row', gap: abstand.xs },
  knopf: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** Dunklerer roter Kreis, damit die Symbole auf der Farbfläche als Knöpfe lesbar sind. */
  kreis: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: akzentFlaeche.kante,
  },
  gedrueckt: { opacity: 0.6 },
});
