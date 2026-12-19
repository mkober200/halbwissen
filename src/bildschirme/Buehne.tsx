import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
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
  /** Wechsel zum Startbildschirm: Das Logo wandert nach oben in die Kopfzeile. */
  wechsel: introZeit(500),
} as const;

type Props = {
  /** `intro`: großer Chip, alles wird gespielt. `fertig`: Startbildschirm, Logo steht oben. */
  art: 'intro' | 'fertig';
  /** Nur im Intro: Fortschritt des Wechsels zum Startbildschirm (0 bis 1). */
  wechsel?: SharedValue<number>;
  /** Unter den Karten, z. B. „Spiel starten“. Im Intro blendet es erst beim Wechsel ein. */
  unten?: ReactNode;
};

/**
 * Slogan und Kartenfächer, im Intro mit großem Logo-Chip darüber. Beim Wechsel zum
 * Startbildschirm fliegt der große Chip nach oben und der Platz schließt sich. Das letzte Bild
 * des Intros gleicht so dem Startbildschirm.
 */
export function Buehne({ art, wechsel, unten }: Props) {
  const { t } = useTranslation();
  const reduziert = useBewegungReduziert();
  const intro = art === 'intro';
  /** Abstand zwischen den Teilen; mit „Spiel starten“ etwas mehr Luft. */
  const luecke = unten !== undefined ? abstand.xl : abstand.l;
  /** Platz, den der große Chip samt Abstand im Intro einnimmt. */
  const chipPlatz = BUEHNE_CHIP + luecke;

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

  /** Der Platz des großen Chips schließt sich beim Wechsel, Slogan und Karten rücken nach. */
  const platzStil = useAnimatedStyle(() => ({
    height: chipPlatz * (1 - (wechsel?.value ?? 0)),
  }));

  const chipStil = useAnimatedStyle(() => {
    const w = wechsel?.value ?? 0;
    return {
      opacity: Math.min(1, landung.value * 2) * interpolate(w, [0, 0.7], [1, 0], 'clamp'),
      transform: [
        // Gleicht das Nachrücken aus und hebt den Chip Richtung Kopfzeile.
        { translateY: (1 - landung.value) * -32 - w * (chipPlatz / 2 + 140) },
        { scale: (0.8 + 0.2 * landung.value) * (1 - 0.6 * w) },
        // Flacher Münzwurf: nur die Breite schwingt (Kosinus der Drehung). Keine 3D-Perspektive,
        // denn die ließ den Chip auf manchen Geräten schief wirken. Am Ende steht er gerade.
        { scaleX: Math.max(0.02, Math.abs(Math.cos((drehung.value * Math.PI) / 180))) },
      ],
    };
  });
  const sloganStil = useAnimatedStyle(() => ({
    opacity: slogan.value,
    transform: [{ translateY: reduziert ? 0 : (1 - slogan.value) * 12 }],
  }));
  const titelStil = useAnimatedStyle(() => ({ opacity: titel.value }));
  const untenStil = useAnimatedStyle(() => ({
    opacity: interpolate(wechsel?.value ?? 0, [0.35, 1], [0, 1], 'clamp'),
  }));

  const ablauf: FaecherAblauf = intro ? 'austeilenUndAufdecken' : 'stehend';

  return (
    <View style={[styles.buehne, unten !== undefined && styles.mitKnopf]}>
      {intro ? (
        <Animated.View style={[styles.platz, { marginBottom: -luecke }, platzStil]}>
          <Animated.View
            style={chipStil}
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('logo.beschriftung')}
          >
            <HalbChip groesse={BUEHNE_CHIP} fuellstand={fuellstand} />
          </Animated.View>
        </Animated.View>
      ) : null}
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
      {unten !== undefined &&
        (intro ? (
          // Im Intro nur ein Bild des Knopfs, damit das letzte Bild dem Startbildschirm gleicht.
          <Animated.View
            style={[styles.unten, untenStil]}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {unten}
          </Animated.View>
        ) : (
          <View style={styles.unten}>{unten}</View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  buehne: {
    alignItems: 'center',
    gap: abstand.l,
    width: '100%',
  },
  /** Mit „Spiel starten“: mehr Luft und etwas über der Mitte, damit nichts gequetscht wirkt. */
  mitKnopf: {
    gap: abstand.xl, // = luecke
    paddingBottom: abstand.xxl * 2,
  },
  /** Enthält den großen Chip; der Abstand zum Slogan steckt in der Höhe (chipPlatz). */
  platz: {
    alignItems: 'center',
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
  unten: {
    width: '100%',
    marginTop: abstand.m,
  },
});
