import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { markenChip } from './tokens';

/** Farben der Spielchips von der Seite: rot, schwarz, gold wie der Logo-Chip und die Beträge. */
export const CHIP_FARBEN = [markenChip.rot, markenChip.schwarz, '#E3B23C'] as const;

/** Schmaler als das (in pt) zeichnet der Chip nur eine schlichte Fläche. */
export const SCHMAL_UNTER = 10;

type Props = {
  breite: number;
  hoehe: number;
  /** Füllfarbe des Chips. */
  farbe: string;
  /** Verschiebt die weißen Kanten-Einlagen, damit ein Stapel nicht wie ein Gitter aussieht. */
  versatz?: number;
};

/**
 * Ein Pokerchip von der Seite (DECISIONS.md „Chipturm sieht aus wie ein Spieltisch“): farbiger
 * Rand mit weißen Einlagen, oben ein Lichtstreifen, unten etwas Schatten und ein dunkler Umriss.
 * So sieht ein Stapel wie echte Chips aus und nicht wie flache Balken.
 */
export function ChipSeite({ breite, hoehe, farbe, versatz = 0 }: Props) {
  if (!(breite > 0) || !(hoehe > 0)) return null;
  // Sehr schmale Reste (Chipturm, letzter Chip): als schlichte Fläche statt als Grafik. Ecken, die
  // breiter als der halbe Chip sind, ließen die Grafik auf dem iPhone hängen (Lars 25.12.2026:
  // Hänger nach einem sehr kleinen letzten Chip).
  if (breite < SCHMAL_UNTER) {
    return (
      <View
        style={{ width: breite, height: hoehe, backgroundColor: farbe, borderRadius: breite / 2 }}
      />
    );
  }
  // Ecken nie breiter als der halbe Chip.
  const r = Math.min(hoehe / 2, 4, breite / 2);
  const einlageBreite = Math.max(3, hoehe * 0.55);
  // Etwa alle 2,4 Chiphöhen eine Einlage, mindestens zwei.
  const anzahl = Math.max(2, Math.round(breite / (hoehe * 2.4)));
  const abstand = breite / anzahl;
  const einlagen = Array.from({ length: anzahl }, (_, i) => {
    const mitte = (i + 0.5 + (versatz % 2) * 0.5) * abstand;
    return mitte - einlageBreite / 2;
  }).filter((x) => x > r && x + einlageBreite < breite - r);

  return (
    <Svg width={breite} height={hoehe} accessible={false}>
      <Rect x={0} y={0} width={breite} height={hoehe} rx={r} fill={farbe} />
      {einlagen.map((x) => (
        <Rect
          key={x}
          x={x}
          y={hoehe * 0.18}
          width={einlageBreite}
          height={hoehe * 0.64}
          fill={markenChip.weiss}
        />
      ))}
      {/* Licht von oben, Schatten unten: gibt dem Chip Dicke. */}
      {/* Bei sehr schmalen Resten bliebe für den Lichtstreifen keine Breite. */}
      <Rect
        x={r}
        y={1}
        width={Math.max(0, breite - 2 * r)}
        height={hoehe * 0.2}
        fill="#FFFFFF"
        opacity={0.28}
      />
      <Rect
        x={0}
        y={hoehe * 0.72}
        width={breite}
        height={hoehe * 0.28}
        rx={r}
        fill="#000000"
        opacity={0.22}
      />
      <Rect
        x={0.5}
        y={0.5}
        width={Math.max(0, breite - 1)}
        height={Math.max(0, hoehe - 1)}
        rx={Math.min(r, Math.max(0, breite - 1) / 2)}
        fill="none"
        stroke="#000000"
        strokeOpacity={0.55}
        strokeWidth={1}
      />
    </Svg>
  );
}
