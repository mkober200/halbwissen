import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import type { AvatarWahl } from '../einstellungen/schema';
import { Avatar } from './Avatar';
import { Schrift } from './Schrift';
import { useTheme } from './theme';
import { abstand, bewegung, radius, TIPPFLAECHE_MIN } from './tokens';
import { useHaptik } from './zugang';

type Props = {
  name: string;
  avatar: AvatarWahl | null;
  /** Wird aufgerufen, sobald lange genug gedrückt wurde. Erst danach startet der Eingabe-Timer. */
  onAufgedeckt: () => void;
  testID?: string;
};

/**
 * Weitergabe-Screen im Ein-Handy-Modus (SPEC 2, 3.2): großer Avatar und Name,
 * „Gib das Handy an …“ und ein Knopf, den man gedrückt halten muss.
 */
export function Weitergabe({ name, avatar, onAufgedeckt, testID }: Props) {
  const { t } = useTranslation();
  const haptik = useHaptik();

  return (
    <View style={styles.ganz} testID={testID}>
      <View style={styles.mitte}>
        <Avatar wahl={avatar} groesse={144} />
        <View accessible accessibilityRole="header">
          <Schrift art="titel" mittig>
            {t('weitergabe.gibAn', { name })}
          </Schrift>
        </View>
      </View>
      <HaltenKnopf
        titel={t('weitergabe.halten')}
        hinweis={t('weitergabe.hinweis')}
        onFertig={() => {
          haptik('tipp');
          onAufgedeckt();
        }}
      />
    </View>
  );
}

type HaltenProps = { titel: string; hinweis: string; onFertig: () => void };

/** Knopf, der sich beim Gedrückthalten füllt und nach `bewegung.aufdeckenHalten` auslöst. */
export function HaltenKnopf({ titel, hinweis, onFertig }: HaltenProps) {
  const { farben } = useTheme();
  const anteil = useSharedValue(0);
  const zeit = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      onPressOut={loslassen}
      testID="halten-knopf"
      style={[styles.knopf, { borderColor: farben.akzent, backgroundColor: farben.flaeche }]}
    >
      <Animated.View style={[styles.fuellung, { backgroundColor: farben.akzent }, fuellung]} />
      <Schrift art="knopf" mittig>
        {titel}
      </Schrift>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ganz: {
    flex: 1,
    justifyContent: 'space-between',
    gap: abstand.l,
  },
  mitte: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.l,
  },
  knopf: {
    minHeight: TIPPFLAECHE_MIN + abstand.m,
    borderWidth: 2,
    borderRadius: radius.karte - 4,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: abstand.m,
  },
  fuellung: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    opacity: 0.35,
  },
});
