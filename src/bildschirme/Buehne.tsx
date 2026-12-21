import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HalbChip } from '@/ui/HalbChip';
import { type FaecherAblauf, Kartenfaecher } from '@/ui/Kartenfaecher';
import { Bandbogen, INHALT_MAX, Muster } from '@/ui/Kopfband';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  akzentFlaeche,
  bewegung,
  feder,
  harteKante,
  introFeder,
  introZeit,
  schriftfamilie,
  textAufFlaeche,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { useBewegungReduziert } from '@/ui/zugang';

/** Größe des Logo-Chips auf einem normal hohen Handy; auch die Einführung nutzt sie. */
export const BUEHNE_CHIP = 118;
const HALB = 0.5;
/** Heller Ring und Tintenring um den Chip, dazu die harte Kante darunter. */
const RING_HELL = 5;
const RING_TINTE = 3.5;
const CHIP_KANTE = 9;
const RING = RING_HELL + RING_TINTE;
/** So schräg sitzt der Chip auf der Kante der Farbfläche, in Grad. */
const CHIP_NEIGUNG = -8;
/** So schräg steht der Schriftzug, in Grad. */
const SCHRIFT_NEIGUNG = -4;
/** Anteil des Chips, der über dem tiefsten Punkt des Bogens liegt. */
const CHIP_OBEN = 0.8;
/** Kleinste Schriftgröße, die auf Signalrot noch als große, fette Schrift zählt (WCAG: 14 pt fett). */
const SLOGAN_GROESSE = 19;

/** Zeitplan des Intros in ms (DECISIONS.md: Intro bei jedem Start). */
export const INTRO_ZEIT = {
  /** Chip-Wurf: eine volle Drehung wie eine Münze. */
  wurf: introZeit(700),
  /** Der große Schriftzug erscheint, sobald der Chip fast liegt. */
  schriftzug: introZeit(380),
  slogan: introZeit(500),
  titel: introZeit(650),
  karten: introZeit(800),
  /** Einblenden von Schriftzug, Slogan und Titel. */
  einblenden: introZeit(bewegung.lang),
  /** Wechsel zum Startbildschirm: Kopf-Knöpfe und „Spiel starten“ blenden ein. */
  wechsel: introZeit(500),
} as const;

/** Unter dieser nutzbaren Höhe wird es eng: kleinerer Chip, engere Abstände. */
const HOEHE_ENG = 700;
/** Unter dieser nutzbaren Höhe entfällt die Zeile über dem Kartenfächer. */
const HOEHE_WINZIG = 600;

/**
 * Maße der Bühne für die nutzbare Fläche (ohne Statusleiste und Bedienleiste): Auf kleinen Handys
 * schrumpfen Schrift und Chip, damit alles ohne Scrollen auf einen Bildschirm passt.
 */
export function buehnenMasse(breite: number, hoehe: number) {
  const inhalt = Math.min(breite, INHALT_MAX);
  const winzig = hoehe < HOEHE_WINZIG;
  return {
    schrift: Math.round(Math.min(inhalt * 0.195, hoehe * 0.09, 96)),
    chip: winzig ? 64 : Math.round(Math.min(BUEHNE_CHIP, hoehe * 0.14)),
    tiefe: Math.round(Math.min(72, breite * 0.16)),
    eng: hoehe < HOEHE_ENG,
    mitTitel: !winzig,
  };
}

type Props = {
  /** `intro`: Alles wird gespielt. `fertig`: Startbildschirm, alles steht. */
  art: 'intro' | 'fertig';
  /** Knöpfe rechts oben auf der Farbfläche. */
  kopf?: ReactNode;
  /** Hauptaktion unten in Daumennähe. */
  unten?: ReactNode;
  children?: ReactNode;
  testID?: string;
};

/**
 * Der Startbildschirm (DECISIONS.md „Startbildschirm und Intro im neuen Design“): oben die rote
 * Farbfläche mit dem großen, schrägen Schriftzug und dem Slogan, auf ihrer runden Kante sitzt der
 * Logo-Chip, darunter der Kartenfächer der vier Säulen. Im Intro wird der Chip geworfen, dann
 * werden die Karten verdeckt ausgeteilt und umgedreht. Das letzte Bild des Intros gleicht dem
 * Startbildschirm.
 */
export function Buehne({ art, kopf, unten, children, testID }: Props) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const reduziert = useBewegungReduziert();
  const { width, height } = useWindowDimensions();
  const rand = useSafeAreaInsets();
  const [flaechenHoehe, setFlaechenHoehe] = useState(0);
  const intro = art === 'intro';
  const { schrift, chip, tiefe, eng, mitTitel } = buehnenMasse(
    width,
    height - rand.top - rand.bottom,
  );
  const tinte = harteKante[modus];
  const aussen = chip + 2 * RING;

  const drehung = useSharedValue(0);
  const landung = useSharedValue(intro && !reduziert ? 0 : 1);
  const fuellstand = useSharedValue(intro && !reduziert ? 0 : HALB);
  const schriftzug = useSharedValue(intro ? 0 : 1);
  const slogan = useSharedValue(intro ? 0 : 1);
  const titel = useSharedValue(intro ? 0 : 1);

  useEffect(() => {
    if (!intro) return;
    const einblenden = { duration: INTRO_ZEIT.einblenden, easing: Easing.out(Easing.cubic) };
    schriftzug.set(withDelay(INTRO_ZEIT.schriftzug, withTiming(1, einblenden)));
    slogan.set(withDelay(INTRO_ZEIT.slogan, withTiming(1, einblenden)));
    titel.set(withDelay(INTRO_ZEIT.titel, withTiming(1, einblenden)));
    if (reduziert) return;
    landung.set(withSpring(1, introFeder(feder)));
    drehung.set(withTiming(360, { duration: INTRO_ZEIT.wurf, easing: Easing.out(Easing.cubic) }));
    fuellstand.set(withDelay(INTRO_ZEIT.wurf / 2, withTiming(HALB, einblenden)));
  }, [intro, reduziert, drehung, landung, fuellstand, schriftzug, slogan, titel]);

  const chipStil = useAnimatedStyle(() => ({
    opacity: Math.min(1, landung.value * 2),
    transform: [
      // Der Chip kommt von oben, etwas größer, und landet auf der Kante.
      { translateY: (1 - landung.value) * -56 },
      { rotate: `${CHIP_NEIGUNG}deg` },
      { scale: 1.3 - 0.3 * landung.value },
      // Flacher Münzwurf: nur die Breite schwingt (Kosinus der Drehung). Keine 3D-Perspektive,
      // denn die ließ den Chip auf manchen Geräten schief wirken. Am Ende steht er gerade.
      { scaleX: Math.max(0.02, Math.abs(Math.cos((drehung.value * Math.PI) / 180))) },
    ],
  }));
  const schriftzugStil = useAnimatedStyle(() => ({
    opacity: schriftzug.value,
    transform: [
      { rotate: `${SCHRIFT_NEIGUNG}deg` },
      { scale: reduziert ? 1 : interpolate(schriftzug.value, [0, 1], [0.86, 1]) },
    ],
  }));
  const sloganStil = useAnimatedStyle(() => ({
    opacity: slogan.value,
    transform: [{ translateY: reduziert ? 0 : (1 - slogan.value) * 12 }],
  }));
  const titelStil = useAnimatedStyle(() => ({ opacity: titel.value }));

  const ablauf: FaecherAblauf = intro ? 'austeilenUndAufdecken' : 'stehend';
  const zeile = Math.round(schrift * 0.92);
  const schriftStil = {
    fontFamily: schriftfamilie.titelExtra,
    fontSize: schrift,
    lineHeight: zeile,
    letterSpacing: -schrift / 76,
  };
  const name = `${t('app.nameOben')}\n${t('app.nameUnten')}`;
  /** Harter Tintenschatten unter dem Schriftzug. */
  const schatten = Math.max(4, Math.round(schrift * 0.08));
  /**
   * Luft zwischen den Kopf-Knöpfen und dem Schriftzug: Die Großbuchstaben ragen auf dem iPhone
   * über die enge Zeilenhöhe hinaus, und die Neigung hebt das rechte Ende von „HALB“ an, genau
   * unter die Knöpfe (DECISIONS.md „Startbildschirm: Knöpfe über dem Schriftzug“).
   */
  const luftUeberSchrift = Math.round(schrift * 0.24);

  return (
    <View style={[styles.ganz, { backgroundColor: farben.hintergrund }]} testID={testID}>
      <View
        style={[styles.flaeche, { paddingTop: rand.top }]}
        onLayout={(e) => setFlaechenHoehe(e.nativeEvent.layout.height)}
      >
        {flaechenHoehe > 0 ? (
          <Muster farbe={akzentFlaeche.kante} breite={width} hoehe={flaechenHoehe} />
        ) : null}
        <View style={styles.kopf}>{kopf}</View>
        <Animated.View
          style={[
            styles.schriftzug,
            { paddingBottom: schatten, marginTop: luftUeberSchrift },
            schriftzugStil,
          ]}
          accessible
          accessibilityRole="header"
          accessibilityLabel={t('app.name')}
        >
          <Text
            allowFontScaling={false}
            style={[schriftStil, styles.schatten, { color: harteKante.hell, top: schatten }]}
          >
            {name}
          </Text>
          <Text allowFontScaling={false} style={[schriftStil, styles.name]}>
            {name}
          </Text>
        </Animated.View>
        <Animated.View
          style={[styles.slogan, { marginTop: eng ? abstand.s : abstand.m }, sloganStil]}
        >
          <Schrift
            art="textFett"
            mittig
            farbe={textAufFlaeche}
            style={{ fontSize: SLOGAN_GROESSE, lineHeight: Math.round(SLOGAN_GROESSE * 1.35) }}
          >
            {t('app.slogan')}
          </Schrift>
        </Animated.View>
        {/* Platz für den oberen Teil des Chips, der noch auf der Farbfläche liegt. */}
        <View
          style={{
            height: Math.max(0, chip * CHIP_OBEN + RING - tiefe) + (eng ? abstand.s : abstand.m),
          }}
        />
      </View>
      <Bandbogen farbe={akzentFlaeche.basis} breite={width} tiefe={tiefe} />
      <View style={styles.kante}>
        <Animated.View
          style={[
            styles.chip,
            { top: -(chip * CHIP_OBEN + RING), width: aussen, height: aussen + CHIP_KANTE },
            chipStil,
          ]}
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('logo.beschriftung')}
        >
          <View
            style={[
              styles.ring,
              { top: CHIP_KANTE, width: aussen, height: aussen, backgroundColor: tinte },
            ]}
          />
          <View
            style={[
              styles.ring,
              { width: aussen, height: aussen, backgroundColor: tinte, padding: RING_TINTE },
            ]}
          >
            <View style={[styles.ringHell, { padding: RING_HELL }]}>
              <HalbChip groesse={chip} fuellstand={fuellstand} />
            </View>
          </View>
        </Animated.View>
      </View>
      <View style={[styles.unterteil, { paddingTop: chip * (1 - CHIP_OBEN) + RING + CHIP_KANTE }]}>
        {mitTitel ? (
          <Animated.View style={titelStil}>
            <Schrift art="etikett" mittig gedaempft accessibilityRole="header">
              {t('start.saeulenTitel')}
            </Schrift>
          </Animated.View>
        ) : null}
        <Kartenfaecher verzoegerung={INTRO_ZEIT.karten} ablauf={ablauf} />
      </View>
      {unten ? (
        <View style={[styles.unten, { paddingBottom: Math.max(rand.bottom, abstand.m) }]}>
          {unten}
        </View>
      ) : (
        <View style={{ height: rand.bottom }} />
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  ganz: { flex: 1 },
  flaeche: {
    backgroundColor: akzentFlaeche.basis,
    alignItems: 'center',
    overflow: 'hidden',
  },
  kopf: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignSelf: 'stretch',
    minHeight: TIPPFLAECHE_MIN + abstand.xs,
    paddingHorizontal: abstand.m,
    paddingTop: abstand.xs,
  },
  schriftzug: { alignItems: 'center' },
  schatten: { position: 'absolute', textAlign: 'center' },
  name: { color: textAufFlaeche, textAlign: 'center' },
  slogan: { maxWidth: 400, paddingHorizontal: abstand.s },
  /** Linie am tiefsten Punkt des Bogens; der Chip hängt daran. */
  kante: { height: 0, alignItems: 'center', zIndex: 2 },
  chip: { position: 'absolute' },
  ring: { position: 'absolute', left: 0, borderRadius: 999 },
  ringHell: { flex: 1, borderRadius: 999, backgroundColor: textAufFlaeche },
  unterteil: {
    flex: 1,
    justifyContent: 'center',
    gap: abstand.s,
    paddingHorizontal: abstand.l,
    width: '100%',
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
  unten: {
    paddingHorizontal: abstand.l,
    paddingTop: abstand.s,
    width: '100%',
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
});
