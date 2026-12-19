import { useId } from 'react';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';

import type { Saeule } from '../engine/saeulen';

type Props = {
  saeule: Saeule;
  farbe: string;
  hoehe: number;
};

/**
 * Eigenes Muster je Säule für den Modus Farbsehschwäche (SPEC 15.1):
 * Wissen Punkte, Bluff Schrägstreifen, Soziales Karos, Skill Zickzack.
 */
export function SaeulenMuster({ saeule, farbe, hoehe }: Props) {
  const id = `muster${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg width="100%" height={hoehe} accessible={false} testID={`muster-${saeule}`}>
      <Defs>
        <Pattern id={id} patternUnits="userSpaceOnUse" width={10} height={10}>
          {saeule === 'wissen' && <Circle cx={5} cy={5} r={2} fill={farbe} />}
          {saeule === 'bluff' && (
            <Path d="M-3 3 L3 -3 M0 10 L10 0 M7 13 L13 7" stroke={farbe} strokeWidth={2.5} />
          )}
          {saeule === 'soziales' && (
            <>
              <Rect x={0} y={0} width={5} height={5} fill={farbe} />
              <Rect x={5} y={5} width={5} height={5} fill={farbe} />
            </>
          )}
          {saeule === 'skill' && (
            <Path
              d="M0 7.5 L2.5 2.5 L5 7.5 L7.5 2.5 L10 7.5"
              stroke={farbe}
              strokeWidth={2}
              fill="none"
            />
          )}
        </Pattern>
      </Defs>
      <Rect x={0} y={0} width="100%" height={hoehe} fill={`url(#${id})`} />
    </Svg>
  );
}
