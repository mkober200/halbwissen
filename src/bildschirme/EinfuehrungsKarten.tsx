import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { ChipAnzeige } from '@/ui/ChipAnzeige';
import { Karte } from '@/ui/Karte';
import { Schrift } from '@/ui/Schrift';
import { SpielChip } from '@/ui/SpielChip';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, bewegung, feder, federSanft } from '@/ui/tokens';
import { useBewegungReduziert } from '@/ui/zugang';

const FLAECHE = 150;
const STAPEL = 5;

/** Karte 1: Chips stapeln sich, der Betrag zählt auf 1.000 hoch. */
export function ChipsStapeln({ aktiv }: { aktiv: boolean }) {
  const [betrag, setBetrag] = useState(0);
  useEffect(() => {
    if (!aktiv) return;
    const zeit = setTimeout(() => setBetrag(1000), bewegung.normal);
    return () => clearTimeout(zeit);
  }, [aktiv]);

  return (
    <View style={styles.flaeche}>
      <View style={styles.stapel}>
        {Array.from({ length: STAPEL }, (_, i) => (
          <FallenderChip key={i} index={i} aktiv={aktiv} />
        ))}
      </View>
      <ChipAnzeige betrag={betrag} groesse="gross" />
    </View>
  );
}

function FallenderChip({ index, aktiv }: { index: number; aktiv: boolean }) {
  const reduziert = useBewegungReduziert();
  const fall = useSharedValue(reduziert ? 1 : 0);
  useEffect(() => {
    if (!aktiv || reduziert) return;
    fall.set(withDelay(index * bewegung.austeilen, withSpring(1, feder)));
  }, [aktiv, reduziert, index, fall]);
  const stil = useAnimatedStyle(() => ({
    opacity: Math.min(1, fall.value * 2),
    transform: [{ translateY: (1 - fall.value) * -60 }],
  }));
  return (
    <Animated.View style={[styles.chip, { bottom: index * 9, zIndex: index }, stil]}>
      <SpielChip groesse={64} />
    </Animated.View>
  );
}

/** Karte 2: Ein Handy wird weitergereicht, daneben viele Handys. */
export function HandyWeitergeben({ aktiv }: { aktiv: boolean }) {
  const { farben } = useTheme();
  const reduziert = useBewegungReduziert();
  const weg = useSharedValue(0);
  const Handy = symbol.handy;

  useEffect(() => {
    if (!aktiv || reduziert) return;
    weg.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 900, easing: Easing.inOut(Easing.cubic) }),
          withDelay(500, withTiming(0, { duration: 900, easing: Easing.inOut(Easing.cubic) })),
          withTiming(0, { duration: 500 }),
        ),
        -1,
      ),
    );
  }, [aktiv, reduziert, weg]);

  const stil = useAnimatedStyle(() => ({
    transform: [{ translateX: -40 + weg.value * 80 }, { rotate: `${-12 + weg.value * 24}deg` }],
  }));

  return (
    <View style={styles.flaeche}>
      <Animated.View style={stil}>
        <Handy size={72} color={farben.akzent} weight="fill" />
      </Animated.View>
      <View style={styles.reihe}>
        {Array.from({ length: 4 }, (_, i) => (
          <Handy key={i} size={36} color={farben.text} weight={SYMBOL_GEWICHT} />
        ))}
      </View>
    </View>
  );
}

/** Karte 3: Eine Spielkarte mit Fragezeichen wackelt leicht. */
export function KarteMitFrage({ aktiv }: { aktiv: boolean }) {
  const { farben } = useTheme();
  const reduziert = useBewegungReduziert();
  const wackeln = useSharedValue(0);

  useEffect(() => {
    if (!aktiv || reduziert) return;
    wackeln.set(
      withRepeat(
        withSequence(
          withSpring(1, federSanft),
          withSpring(-1, federSanft),
          withSpring(0, federSanft),
          withDelay(1200, withTiming(0, { duration: 1 })),
        ),
        -1,
      ),
    );
  }, [aktiv, reduziert, wackeln]);

  const stil = useAnimatedStyle(() => ({ transform: [{ rotate: `${wackeln.value * 6}deg` }] }));

  return (
    <View style={styles.flaeche}>
      <Animated.View style={stil}>
        <Karte style={styles.frageKarte}>
          <Schrift art="logo" farbe={farben.akzent} mittig>
            ?
          </Schrift>
        </Karte>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  flaeche: {
    height: FLAECHE + abstand.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.m,
  },
  stapel: { width: 64, height: 64 + (STAPEL - 1) * 9 },
  chip: { position: 'absolute', left: 0 },
  reihe: { flexDirection: 'row', gap: abstand.m },
  frageKarte: {
    width: 96,
    height: 134,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
