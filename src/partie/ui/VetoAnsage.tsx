import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import type { JokerEinsatz } from '@/engine/joker';
import type { PartieZustand } from '@/engine/partie';
import { useKlang } from '@/ui/klang';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { abstand, akzentFlaeche, kante, radius, textAufFlaeche } from '@/ui/tokens';
import { useBewegungReduziert, useHaptik } from '@/ui/zugang';

/** So lange steht „Mia legt ein Veto ein!“, dann dreht die Walze das neue Spiel aus. */
export const VETO_ANSAGE_MS = 2_400;
/** Wann der Stempel landet (Klang, Wackeln). */
const LANDET_MS = 380;

/**
 * Das Veto, das gerade das Spiel dieser Runde getauscht hat; sonst nichts. Danach zeigt jedes
 * Handy erst die Veto-Ansage und dann die Walze (DECISIONS.md „Veto mit Ansage und neuer Walze“).
 */
export function vetoDieserRunde(z: PartieZustand): JokerEinsatz | undefined {
  const id = z.plan[z.rundeIndex]?.id;
  return [...z.joker.runde].reverse().find((e) => e.typ === 'veto' && e.nachher === id);
}

/** Ein Stempel „Veto!“ fällt auf den Tisch, darunter, wer es eingelegt hat. Geht von selbst weiter. */
export function VetoAnsage({ name, onFertig }: { name: string; onFertig: () => void }) {
  const { t } = useTranslation();
  const klang = useKlang();
  const haptik = useHaptik();
  const ruhig = useBewegungReduziert();
  const stempel = useSharedValue(ruhig ? 1 : 0);
  const wackeln = useSharedValue(0);
  const text = useSharedValue(ruhig ? 1 : 0);
  const fertigRef = useRef(onFertig);
  useEffect(() => {
    fertigRef.current = onFertig;
  }, [onFertig]);

  useEffect(() => {
    const zeiten: ReturnType<typeof setTimeout>[] = [];
    zeiten.push(setTimeout(() => fertigRef.current(), VETO_ANSAGE_MS));
    const landet = () => {
      klang('hammer3');
      haptik('schlag');
    };
    if (ruhig) {
      landet();
      return () => zeiten.forEach(clearTimeout);
    }
    stempel.value = withTiming(1, { duration: LANDET_MS, easing: Easing.in(Easing.cubic) });
    wackeln.value = withDelay(
      LANDET_MS,
      withSequence(
        withTiming(-9, { duration: 50 }),
        withTiming(8, { duration: 60 }),
        withTiming(-5, { duration: 60 }),
        withTiming(3, { duration: 60 }),
        withTiming(0, { duration: 60 }),
      ),
    );
    text.value = withDelay(LANDET_MS + 200, withTiming(1, { duration: 300 }));
    zeiten.push(setTimeout(landet, LANDET_MS));
    return () => zeiten.forEach(clearTimeout);
    // Nur einmal beim Erscheinen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const wackelStil = useAnimatedStyle(() => ({ transform: [{ translateX: wackeln.value }] }));
  const stempelStil = useAnimatedStyle(() => ({
    opacity: Math.min(1, stempel.value * 3),
    transform: [{ scale: 3 - 2 * stempel.value }, { rotate: `${-12 + 6 * stempel.value}deg` }],
  }));
  const textStil = useAnimatedStyle(() => ({ opacity: text.value }));
  const Symbol = symbol.joker;

  return (
    <View style={styles.wurzel} testID="veto-ansage" accessibilityLiveRegion="polite">
      <Animated.View style={[styles.buehne, wackelStil]}>
        <Animated.View style={[styles.stempel, stempelStil]}>
          <Symbol size={34} color={textAufFlaeche} weight="fill" />
          <Schrift art="titel" farbe={textAufFlaeche} style={styles.stempelText}>
            {t('joker.vetoStempel')}
          </Schrift>
        </Animated.View>
        <Animated.View style={[styles.text, textStil]}>
          <Schrift art="ueberschrift" mittig testID="veto-ansage-text">
            {t('joker.vetoAnsage', { name })}
          </Schrift>
          <Schrift mittig gedaempft>
            {t('joker.vetoNeuGelost')}
          </Schrift>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wurzel: { flex: 1 },
  buehne: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: abstand.xl },
  stempel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    paddingHorizontal: abstand.l,
    paddingVertical: abstand.m,
    borderRadius: radius.karte,
    borderBottomWidth: kante.knopf,
    backgroundColor: akzentFlaeche.basis,
    borderBottomColor: akzentFlaeche.kante,
  },
  stempelText: { flexShrink: 0, fontSize: 32, lineHeight: 38 },
  text: { gap: abstand.s, alignItems: 'center' },
});
