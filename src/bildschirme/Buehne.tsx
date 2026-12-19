import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { HalbChip } from '@/ui/HalbChip';
import { type FaecherAblauf, Kartenfaecher } from '@/ui/Kartenfaecher';
import { Schrift } from '@/ui/Schrift';
import { abstand, bewegung, feder, introFeder, introZeit } from '@/ui/tokens';
import { useBewegungReduziert } from '@/ui/zugang';

export const BUEHNE_CHIP = 136;
const HALB = 0.5;

/** Zeitplan des Intros in ms (DECISIONS.md: Intro bei jedem Start). */
export const INTRO_ZEIT = {
  /** Chip-Wurf: eine volle Drehung wie eine Münze. */
  wurf: introZeit(700),
  slogan: introZeit(500),
  titel: introZeit(650),
  karten: introZeit(800),
  /** Einblenden von Slogan und Titel. */
  einblenden: introZeit(bewegung.lang),
} as const;

type Props = {
  /** `intro`: alles wird gespielt. `fertig`: alles liegt schon da. */
  art: 'intro' | 'fertig';
};

/**
 * Logo-Chip, Slogan und Kartenfächer. Das Intro spielt sie ab, der Startbildschirm zeigt
 * denselben Aufbau fertig. So gibt es beim Wechsel keinen Sprung.
 */
export function Buehne({ art }: Props) {
  const { t } = useTranslation();
  const reduziert = useBewegungReduziert();
  const intro = art === 'intro';

  const drehung = useSharedValue(0);
  const landung = useSharedValue(intro && !reduziert ? 0 : 1);
  const fuellstand = useSharedValue(intro && !reduziert ? 0 : HALB);
  const slogan = useSharedValue(intro ? 0 : 1);
  const titel = useSharedValue(intro ? 0 : 1);

  useEffect(() => {
    if (!intro) return;
    const einblenden = { duration: INTRO_ZEIT.einblenden, easing: Easing.out(Easing.cubic) };
    slogan.set(withDelay(INTRO_ZEIT.slogan, withTiming(1, einblenden)));
    titel.set(withDelay(INTRO_ZEIT.titel, withTiming(1, einblenden)));
    if (reduziert) return;
    landung.set(withSpring(1, introFeder(feder)));
    drehung.set(withTiming(360, { duration: INTRO_ZEIT.wurf, easing: Easing.out(Easing.cubic) }));
    fuellstand.set(withDelay(INTRO_ZEIT.wurf / 2, withTiming(HALB, einblenden)));
  }, [intro, reduziert, drehung, landung, fuellstand, slogan, titel]);

  /** Tippen wirft den Chip noch einmal, die Füllung schwappt. */
  const werfen = () => {
    if (reduziert || intro) return;
    drehung.set(
      withTiming(drehung.get() + 360, {
        duration: bewegung.lang * 2,
        easing: Easing.out(Easing.cubic),
      }),
    );
    fuellstand.set(
      withSequence(withTiming(HALB * 0.4, { duration: bewegung.kurz }), withSpring(HALB, feder)),
    );
  };

  const chipStil = useAnimatedStyle(() => ({
    opacity: Math.min(1, landung.value * 2),
    transform: [
      { perspective: 600 },
      { translateY: (1 - landung.value) * -32 },
      { scale: 0.8 + 0.2 * landung.value },
      { rotateY: `${drehung.value}deg` },
    ],
  }));
  const sloganStil = useAnimatedStyle(() => ({
    opacity: slogan.value,
    transform: [{ translateY: reduziert ? 0 : (1 - slogan.value) * 12 }],
  }));
  const titelStil = useAnimatedStyle(() => ({ opacity: titel.value }));

  const ablauf: FaecherAblauf = intro ? 'austeilenUndAufdecken' : 'stehend';

  return (
    <View style={styles.buehne}>
      <Pressable
        onPress={werfen}
        disabled={intro}
        accessibilityRole="image"
        accessibilityLabel={t('logo.beschriftung')}
      >
        <Animated.View style={chipStil}>
          <HalbChip groesse={BUEHNE_CHIP} fuellstand={fuellstand} />
        </Animated.View>
      </Pressable>
      <Animated.View style={[styles.slogan, sloganStil]}>
        <Schrift art="textFett" mittig gedaempft>
          {t('app.slogan')}
        </Schrift>
      </Animated.View>
      <View style={styles.saeulen}>
        <Animated.View style={titelStil}>
          <Schrift art="etikett" mittig gedaempft accessibilityRole="header">
            {t('start.saeulenTitel')}
          </Schrift>
        </Animated.View>
        <Kartenfaecher verzoegerung={INTRO_ZEIT.karten} ablauf={ablauf} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  buehne: {
    alignItems: 'center',
    gap: abstand.l,
    width: '100%',
  },
  slogan: {
    maxWidth: 320,
  },
  saeulen: {
    alignItems: 'center',
    gap: abstand.m,
    width: '100%',
    marginTop: abstand.s,
  },
});
