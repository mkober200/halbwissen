import Svg, { Path } from 'react-native-svg';

import { Kreis } from './Formen';

import {
  CHIP_ANSICHT,
  EINLAGEN_PFADE,
  MITTE,
  RADIUS,
  RAND_INNEN,
  STRICHRING,
  STRICHRING_MUSTER,
} from './marke/chip';
import { useTheme } from './theme';

type Props = { groesse: number };

/**
 * Ein Spiel-Chip in Chip-Gold (SPEC 16.2), gleiche Form wie der Logo-Chip.
 * Steht neben Beträgen, z. B. in der Chip-Anzeige.
 */
export function SpielChip({ groesse }: Props) {
  const { farben } = useTheme();
  return (
    <Svg
      width={groesse}
      height={groesse}
      viewBox={`0 0 ${CHIP_ANSICHT} ${CHIP_ANSICHT}`}
      accessible={false}
    >
      <Kreis cx={MITTE} cy={MITTE} r={RADIUS} fill={farben.chips} />
      {EINLAGEN_PFADE.map((d) => (
        <Path key={d} d={d} fill={farben.flaeche} />
      ))}
      <Kreis cx={MITTE} cy={MITTE} r={RAND_INNEN} fill={farben.chips} />
      <Kreis
        cx={MITTE}
        cy={MITTE}
        r={STRICHRING}
        fill="none"
        stroke={farben.flaeche}
        strokeWidth={6}
        strokeDasharray={STRICHRING_MUSTER}
      />
      <Kreis
        cx={MITTE}
        cy={MITTE}
        r={RADIUS - 3}
        fill="none"
        stroke={farben.text}
        strokeWidth={6}
      />
    </Svg>
  );
}
