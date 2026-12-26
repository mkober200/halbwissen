import { useId } from 'react';
import Svg, { Defs, Path, Pattern } from 'react-native-svg';

import type { Saeule } from '../engine/saeulen';
import { Kreis, Rechteck } from './Formen';

type Props = {
  saeule: Saeule;
  farbe: string;
  hoehe: number;
};

/** Feste Breite der gemusterten Fläche: Ein Maß in Prozent gibt es als Pfad nicht. */
const UEBERBREIT = 4000;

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
          {saeule === 'wissen' && <Kreis cx={5} cy={5} r={2} fill={farbe} />}
          {saeule === 'bluff' && (
            <Path d="M-3 3 L3 -3 M0 10 L10 0 M7 13 L13 7" stroke={farbe} strokeWidth={2.5} />
          )}
          {saeule === 'soziales' && (
            <>
              <Rechteck breite={5} hoehe={5} fill={farbe} />
              <Rechteck x={5} y={5} breite={5} hoehe={5} fill={farbe} />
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
      {/* Breiter als jeder Bildschirm: Die Zeichenfläche schneidet ab, was übersteht. */}
      <Rechteck breite={UEBERBREIT} hoehe={hoehe} fill={`url(#${id})`} />
    </Svg>
  );
}
