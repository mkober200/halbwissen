import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HalbChip } from '@/ui/HalbChip';
import { Kartenfaecher } from '@/ui/Kartenfaecher';
import { useTheme } from '@/ui/theme';
import { abstand, bewegung, feder, schriftfamilie, schriftgroesse, zeilenhoehe } from '@/ui/tokens';

const CHIP = 112;
const HALB = 0.5;

/** Ablauf der Startanimation in ms. */
const ZEIT = {
  chipFuellen: 200,
  name: 250,
  slogan: 400,
  titel: 500,
  karten: 600,
} as const;

export default function Startbildschirm() {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const reduziert = useReducedMotion();

  const chipLandung = useSharedValue(reduziert ? 1 : 0);
  const chipDrehung = useSharedValue(0);
  const fuellstand = useSharedValue(reduziert ? HALB : 0);
  const nameSichtbar = useSharedValue(0);
  const sloganSichtbar = useSharedValue(0);
  const titelSichtbar = useSharedValue(0);

  useEffect(() => {
    const einblenden = { duration: bewegung.lang, easing: Easing.out(Easing.cubic) };
    nameSichtbar.set(withDelay(ZEIT.name, withTiming(1, einblenden)));
    sloganSichtbar.set(withDelay(ZEIT.slogan, withTiming(1, einblenden)));
    titelSichtbar.set(withDelay(ZEIT.titel, withTiming(1, einblenden)));
    if (reduziert) return;
    chipLandung.set(withSpring(1, feder));
    fuellstand.set(withDelay(ZEIT.chipFuellen, withTiming(HALB, einblenden)));
  }, [chipLandung, fuellstand, nameSichtbar, sloganSichtbar, titelSichtbar, reduziert]);

  /** Tippen wirft den Chip wie eine Münze, die Füllung schwappt. */
  const chipWerfen = () => {
    if (reduziert) return;
    chipDrehung.set(
      withTiming(chipDrehung.get() + 360, {
        duration: bewegung.lang,
        easing: Easing.out(Easing.cubic),
      }),
    );
    fuellstand.set(
      withSequence(withTiming(HALB * 0.4, { duration: bewegung.kurz }), withSpring(HALB, feder)),
    );
  };

  const chipStil = useAnimatedStyle(() => ({
    opacity: chipLandung.value === 0 ? 0 : Math.min(1, chipLandung.value * 2),
    transform: [
      { perspective: 600 },
      { translateY: (1 - chipLandung.value) * -32 },
      { scale: 0.8 + 0.2 * chipLandung.value },
      { rotateY: `${chipDrehung.value}deg` },
    ],
  }));

  const nameStil = useAnimatedStyle(() => ({
    opacity: nameSichtbar.value,
    transform: [{ translateY: reduziert ? 0 : (1 - nameSichtbar.value) * 12 }],
  }));

  const sloganStil = useAnimatedStyle(() => ({
    opacity: sloganSichtbar.value,
    transform: [{ translateY: reduziert ? 0 : (1 - sloganSichtbar.value) * 12 }],
  }));

  const titelStil = useAnimatedStyle(() => ({ opacity: titelSichtbar.value }));

  return (
    <SafeAreaView style={[styles.wurzel, { backgroundColor: farben.hintergrund }]}>
      <ScrollView contentContainerStyle={styles.inhalt}>
        <Pressable
          onPress={chipWerfen}
          accessibilityRole="image"
          accessibilityLabel={t('logo.beschriftung')}
          style={styles.chip}
        >
          <Animated.View style={chipStil}>
            <HalbChip groesse={CHIP} fuellstand={fuellstand} />
          </Animated.View>
        </Pressable>

        <View style={styles.kopf}>
          <Animated.Text
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.logo, { color: farben.text }, nameStil]}
          >
            {t('app.name')}
          </Animated.Text>
          <Animated.Text style={[styles.slogan, { color: farben.textGedaempft }, sloganStil]}>
            {t('app.slogan')}
          </Animated.Text>
        </View>

        <View style={styles.saeulen}>
          <Animated.Text
            accessibilityRole="header"
            style={[styles.saeulenTitel, { color: farben.textGedaempft }, titelStil]}
          >
            {t('start.saeulenTitel')}
          </Animated.Text>
          <Kartenfaecher verzoegerung={ZEIT.karten} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wurzel: {
    flex: 1,
  },
  inhalt: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: abstand.l,
    gap: abstand.xl,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  chip: {
    marginBottom: -abstand.s,
  },
  kopf: {
    alignItems: 'center',
    gap: abstand.s,
    width: '100%',
  },
  logo: {
    fontFamily: schriftfamilie.titelExtra,
    fontSize: schriftgroesse.logo,
    lineHeight: schriftgroesse.logo * zeilenhoehe.titel,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  slogan: {
    fontFamily: schriftfamilie.text,
    fontSize: schriftgroesse.text,
    lineHeight: schriftgroesse.text * zeilenhoehe.text,
    textAlign: 'center',
    maxWidth: 320,
  },
  saeulen: {
    alignItems: 'center',
    gap: abstand.m,
    width: '100%',
  },
  saeulenTitel: {
    fontFamily: schriftfamilie.textFett,
    fontSize: schriftgroesse.minimum,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
});
