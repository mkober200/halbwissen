import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import type { AvatarWahl } from '../einstellungen/schema';
import { Avatar } from './Avatar';
import { useBandFarbe, useBandVoll } from './Kopfband';
import { Schrift } from './Schrift';
import { SYMBOL_GEWICHT, symbol } from './symbole';
import { useTheme } from './theme';
import {
  abstand,
  bewegung,
  harteKante,
  kante,
  radius,
  schriftfamilie,
  textAufFlaeche,
  TIPPFLAECHE_MIN,
} from './tokens';
import { SOFORT_DRUECKEN } from './webBeruehrung';
import { useHaptik } from './zugang';

type Props = {
  name: string;
  avatar: AvatarWahl | null;
  /** Wird aufgerufen, sobald lange genug gedrückt wurde. Erst danach startet der Eingabe-Timer. */
  onAufgedeckt: () => void;
  testID?: string;
};

/**
 * Weitergabe-Screen im Ein-Handy-Modus (SPEC 2, 3.2): Der ganze Bildschirm ist eine Farbfläche in
 * der Farbe des Kopfbands, darauf „Gib das Handy an“, der Name riesig, die Figur groß und ein
 * Knopf, den man gedrückt halten muss. Die Figur schaut nachdenklich: Sie ist jetzt dran.
 */
export function Weitergabe({ name, avatar, onAufgedeckt, testID }: Props) {
  const { t } = useTranslation();
  const haptik = useHaptik();
  const band = useBandFarbe();
  const { height, width } = useWindowDimensions();
  useBandVoll();
  // Figur und Name richten sich nach der Höhe, damit auch kleine Handys nicht scrollen.
  const figur = Math.round(Math.min(220, Math.max(120, height * 0.26), width * 0.6));
  const schrift = Math.round(Math.min(64, Math.max(40, height * 0.075)));
  const schatten = Math.max(3, Math.round(schrift * 0.07));
  const namenStil = {
    fontFamily: schriftfamilie.titelExtra,
    fontSize: schrift,
    lineHeight: Math.round(schrift * 1.1),
  };

  return (
    <View style={[styles.ganz, { backgroundColor: band.basis }]} testID={testID}>
      <View style={styles.mitte}>
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={t('weitergabe.gibAn', { name })}
          style={styles.kopf}
        >
          <Schrift art="ueberschrift" mittig farbe={textAufFlaeche}>
            {t('weitergabe.gibAnOben')}
          </Schrift>
          <View style={{ paddingBottom: schatten }}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[namenStil, styles.schatten, { color: harteKante.hell, top: schatten }]}
            >
              {name}
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[namenStil, styles.name]}
              testID="weitergabe-name"
            >
              {name}
            </Text>
          </View>
        </View>
        <Avatar wahl={avatar} groesse={figur} stimmung="dran" />
      </View>
      <View style={styles.unten}>
        <HaltenKnopf
          titel={t('weitergabe.halten')}
          hinweis={t('weitergabe.hinweis')}
          onFertig={() => {
            haptik('tipp');
            onAufgedeckt();
          }}
        />
        <Schrift art="klein" mittig farbe={textAufFlaeche}>
          {t('weitergabe.hinweis')}
        </Schrift>
      </View>
    </View>
  );
}

type HaltenProps = { titel: string; hinweis: string; onFertig: () => void };

/** Knopf, der sich beim Gedrückthalten füllt und nach `bewegung.aufdeckenHalten` auslöst. */
export function HaltenKnopf({ titel, hinweis, onFertig }: HaltenProps) {
  const { farben, modus } = useTheme();
  const anteil = useSharedValue(0);
  const zeit = useRef<ReturnType<typeof setTimeout> | null>(null);
  const Auge = symbol.auge;
  // Auf schmalen Handys etwas kleiner, damit der Text in eine Zeile passt.
  const schmal = useWindowDimensions().width < 420;

  useEffect(
    () => () => {
      if (zeit.current) clearTimeout(zeit.current);
    },
    [],
  );

  const start = () => {
    anteil.set(withTiming(1, { duration: bewegung.aufdeckenHalten, easing: Easing.linear }));
    zeit.current = setTimeout(() => {
      zeit.current = null;
      onFertig();
    }, bewegung.aufdeckenHalten);
  };

  const loslassen = () => {
    if (!zeit.current) return;
    clearTimeout(zeit.current);
    zeit.current = null;
    anteil.set(withTiming(0, { duration: bewegung.kurz }));
  };

  const fuellung = useAnimatedStyle(() => ({ width: `${anteil.value * 100}%` }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titel}
      accessibilityHint={hinweis}
      // Screenreader: Doppeltippen deckt direkt auf.
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'activate') onFertig();
      }}
      onPressIn={start}
      {...SOFORT_DRUECKEN}
      onPressOut={loslassen}
      testID="halten-knopf"
      style={[styles.knopf, { borderColor: harteKante[modus], backgroundColor: farben.flaeche }]}
    >
      <Animated.View style={[styles.fuellung, { backgroundColor: farben.akzent }, fuellung]} />
      <Auge size={24} color={farben.text} weight={SYMBOL_GEWICHT} />
      <Schrift
        art="knopf"
        mittig
        numberOfLines={2}
        style={[styles.titel, schmal && styles.titelSchmal]}
      >
        {titel}
      </Schrift>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ganz: {
    flex: 1,
    justifyContent: 'space-between',
    gap: abstand.m,
  },
  mitte: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    gap: abstand.m,
  },
  kopf: { alignItems: 'center', alignSelf: 'stretch' },
  schatten: { position: 'absolute', left: 0, right: 0, textAlign: 'center' },
  name: { color: textAufFlaeche, textAlign: 'center' },
  unten: { gap: abstand.s, paddingBottom: abstand.s },
  knopf: {
    minHeight: TIPPFLAECHE_MIN + abstand.m,
    flexDirection: 'row',
    gap: abstand.s,
    borderWidth: 2.5,
    borderBottomWidth: 2.5 + kante.knopf,
    borderRadius: radius.gross,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: abstand.s,
  },
  titel: { flexShrink: 1 },
  titelSchmal: { fontSize: 18, lineHeight: 24 },
  fuellung: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    opacity: 0.35,
  },
});
