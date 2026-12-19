import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { HalbChip } from '@/ui/HalbChip';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, TIPPFLAECHE_MIN } from '@/ui/tokens';

/** Größe des kleinen Logo-Chips in der Kopfzeile des Startbildschirms. */
export const KOPF_CHIP = 44;
/** Ab diesem Anteil des Wechsels taucht das kleine Logo oben auf. */
const AB = 0.35;

type Props = {
  /** Nur im Intro: Fortschritt des Wechsels zum Startbildschirm (0 bis 1). Ohne Angabe: fertig. */
  wechsel?: SharedValue<number>;
};

/** Kleiner Logo-Chip mit Schriftzug, links oben auf dem Startbildschirm. */
export function StartLogo({ wechsel }: Props) {
  const { t } = useTranslation();
  const stil = useAnimatedStyle(() => {
    if (!wechsel) return {};
    const w = wechsel.value;
    return {
      opacity: interpolate(w, [AB, 1], [0, 1], 'clamp'),
      transform: [
        { translateY: interpolate(w, [AB, 1], [48, 0], 'clamp') },
        { scale: interpolate(w, [AB, 1], [1.6, 1], 'clamp') },
      ],
    };
  });
  return (
    <Animated.View
      style={[styles.logo, stil]}
      accessible
      accessibilityRole="header"
      accessibilityLabel={t('app.name')}
    >
      <HalbChip groesse={KOPF_CHIP} />
      <Schrift art="ueberschrift" numberOfLines={1}>
        {t('app.name')}
      </Schrift>
    </Animated.View>
  );
}

/** Zahnrad rechts oben auf dem Startbildschirm (DECISIONS.md: Einstellungen oben rechts). */
export function EinstellungenKnopf() {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const Zahnrad = symbol.einstellungen;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('start.einstellungen')}
      onPress={() => router.push('/einstellungen')}
      style={({ pressed }) => [styles.knopf, pressed && styles.gedrueckt]}
      testID="start-einstellungen"
    >
      <Zahnrad size={30} color={farben.text} weight={SYMBOL_GEWICHT} />
    </Pressable>
  );
}

/** Im Intro: dasselbe Zahnrad nur als Bild, es blendet beim Wechsel ein. Nicht bedienbar. */
export function EinstellungenVorschau({ wechsel }: Required<Props>) {
  const { farben } = useTheme();
  const Zahnrad = symbol.einstellungen;
  const stil = useAnimatedStyle(() => ({
    opacity: interpolate(wechsel.value, [AB, 1], [0, 1], 'clamp'),
  }));
  return (
    <Animated.View
      style={[styles.knopf, stil]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Zahnrad size={30} color={farben.text} weight={SYMBOL_GEWICHT} />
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
  logo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    alignSelf: 'flex-start',
  },
  knopf: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -abstand.s,
  },
  gedrueckt: { opacity: 0.6 },
});
