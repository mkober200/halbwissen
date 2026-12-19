import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, TIPPFLAECHE_MIN } from '@/ui/tokens';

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

/** Gleich großer, leerer Platz, damit das Intro nicht springt, wenn der Startbildschirm kommt. */
export function EinstellungenPlatzhalter() {
  return <View style={styles.knopf} />;
}

const styles = StyleSheet.create({
  knopf: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -abstand.s,
  },
  gedrueckt: { opacity: 0.6 },
});
