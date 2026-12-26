import { StyleSheet, View } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import {
  CHIP_ANSICHT,
  EINLAGEN_PFADE,
  INNENLINIE_BREITE,
  INNENLINIE_DECKKRAFT,
  MITTE,
  RADIUS,
  RAND_INNEN,
  STRICHRING,
  STRICHRING_BREITE,
  STRICHRING_MUSTER,
  UMRISS_BREITE,
} from './marke/chip';
import { Kreis } from './Formen';
import { SCHRIFTZUG } from './marke/schriftzug';
import { useTheme } from './theme';
import { markenChip } from './tokens';

type Props = {
  /** Durchmesser in pt. */
  groesse: number;
  /** Füllstand von 0 (ganz schwarz) bis 1 (ganz rot). Ohne Angabe: halb gefüllt. */
  fuellstand?: SharedValue<number>;
};

const HALB = 0.5;
const ANSICHT = `0 0 ${CHIP_ANSICHT} ${CHIP_ANSICHT}`;

function Einlagen({ farbe }: { farbe: string }) {
  return EINLAGEN_PFADE.map((d) => <Path key={d} d={d} fill={farbe} />);
}

/**
 * Das Markenzeichen: ein Pokerchip, der zur Hälfte gefüllt ist (SPEC 16.4),
 * rot-schwarz mit Schriftzug (Variante C, DECISIONS.md). Gleiche Geometrie wie das App-Icon.
 *
 * Ebenen: schwarzer Chip mit weißen Einlagen, darüber die rote Füllung mit schwarzen
 * Einlagen (Höhe animierbar), obenauf Ringe und Schriftzug.
 */
export function HalbChip({ groesse, fuellstand }: Props) {
  const { modus, farben } = useTheme();
  const standard = useSharedValue(HALB);
  const stand = fuellstand ?? standard;

  const fuellungStil = useAnimatedStyle(() => ({
    height: groesse * Math.min(Math.max(stand.value, 0), 1),
  }));

  return (
    <View style={{ width: groesse, height: groesse }}>
      <Svg width={groesse} height={groesse} viewBox={ANSICHT} style={StyleSheet.absoluteFill}>
        <Kreis cx={MITTE} cy={MITTE} r={RADIUS} fill={markenChip.schwarz} />
        <Einlagen farbe={markenChip.weiss} />
      </Svg>

      <Animated.View style={[styles.fuellung, fuellungStil]}>
        <Svg width={groesse} height={groesse} viewBox={ANSICHT} style={styles.unten}>
          <Kreis cx={MITTE} cy={MITTE} r={RADIUS} fill={markenChip.rot} />
          <Einlagen farbe={markenChip.schwarz} />
        </Svg>
      </Animated.View>

      <Svg width={groesse} height={groesse} viewBox={ANSICHT} style={StyleSheet.absoluteFill}>
        <Kreis
          cx={MITTE}
          cy={MITTE}
          r={RAND_INNEN}
          fill="none"
          stroke={markenChip.weiss}
          strokeWidth={INNENLINIE_BREITE}
          opacity={INNENLINIE_DECKKRAFT}
        />
        <Kreis
          cx={MITTE}
          cy={MITTE}
          r={STRICHRING}
          fill="none"
          stroke={markenChip.weiss}
          strokeWidth={STRICHRING_BREITE}
          strokeDasharray={STRICHRING_MUSTER}
        />
        <Path d={SCHRIFTZUG.halb} fill={markenChip.weiss} />
        <Path d={SCHRIFTZUG.wissen} fill={markenChip.weiss} />
        {/* Im dunklen Modus hebt ein heller Umriss den schwarzen Teil vom Hintergrund ab. */}
        {modus === 'dunkel' && (
          <Kreis
            cx={MITTE}
            cy={MITTE}
            r={RADIUS - UMRISS_BREITE / 2}
            fill="none"
            stroke={farben.text}
            strokeWidth={UMRISS_BREITE}
          />
        )}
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
