import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Rect } from 'react-native-svg';

import { useTheme } from './theme';
import { markenChip } from './tokens';

type Props = {
  /** Kantenlänge in pt. */
  groesse: number;
  /** Füllstand von 0 (leer) bis 1 (voll). HALBWISSEN zeigt 0,5. */
  fuellstand: SharedValue<number>;
};

const MITTE = 50;
const RADIUS = 46;
const INNEN = 30;
const KANTENSTREIFEN = [0, 45, 90, 135, 180, 225, 270, 315];

/** Die Kanteneinlagen eines Pokerchips, gefüllt oder als Umriss. */
function Kanten({ fuellung, umriss }: { fuellung: string; umriss?: string }) {
  return KANTENSTREIFEN.map((winkel) => (
    <Rect
      key={winkel}
      x={MITTE - 5}
      y={MITTE - RADIUS}
      width={10}
      height={12}
      fill={fuellung}
      stroke={umriss}
      strokeWidth={umriss ? 2.5 : 0}
      strokeLinejoin="round"
      transform={`rotate(${winkel} ${MITTE} ${MITTE})`}
    />
  ));
}

/** Gestrichelter Innenring, wie er auf echten Chips aufgedruckt ist. */
function Innenring() {
  return (
    <Circle
      cx={MITTE}
      cy={MITTE}
      r={INNEN - 5}
      fill="none"
      stroke={markenChip.weiss}
      strokeWidth={2}
      strokeDasharray="4 4"
    />
  );
}

/**
 * Das Markenzeichen: ein Pokerchip, der zur Hälfte gefüllt ist (SPEC 16.4).
 * Rot-schwarz: Der leere Teil ist schwarz mit weißen Kanteneinlagen, die Füllung
 * rot mit schwarzen. Die Füllung ist eine eigene Ebene, deren Höhe animiert wird.
 */
export function HalbChip({ groesse, fuellstand }: Props) {
  const { farben } = useTheme();

  const fuellungStil = useAnimatedStyle(() => ({
    height: groesse * Math.min(Math.max(fuellstand.value, 0), 1),
  }));

  return (
    <View style={{ width: groesse, height: groesse }}>
      <Svg width={groesse} height={groesse} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Circle cx={MITTE} cy={MITTE} r={RADIUS} fill={markenChip.schwarz} />
        <Kanten fuellung={markenChip.weiss} />
        <Innenring />
      </Svg>

      <Animated.View style={[styles.fuellung, fuellungStil]}>
        <Svg width={groesse} height={groesse} viewBox="0 0 100 100" style={styles.unten}>
          <Circle cx={MITTE} cy={MITTE} r={RADIUS} fill={markenChip.rot} />
          <Kanten fuellung={markenChip.schwarz} />
          <Innenring />
        </Svg>
      </Animated.View>

      {/* Umrisse in Textfarbe: im dunklen Modus hell, damit der Chip vom Hintergrund absteht. */}
      <Svg width={groesse} height={groesse} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Kanten fuellung="none" umriss={farben.text} />
        <Circle
          cx={MITTE}
          cy={MITTE}
          r={INNEN}
          fill="none"
          stroke={farben.text}
          strokeWidth={2.5}
        />
        <Circle
          cx={MITTE}
          cy={MITTE}
          r={RADIUS}
          fill="none"
          stroke={farben.text}
          strokeWidth={3.5}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fuellung: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  unten: {
    position: 'absolute',
    left: 0,
    bottom: 0,
  },
});
