import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { AvatarWahl } from '../einstellungen/schema';
import { type Farbrolle, FIGUREN, type Form, LINIE } from './avatare/figuren';
import { type Theme, useTheme } from './theme';
import { type Farben, markenChip } from './tokens';

/** Die 6 Avatar-Farben aus der Palette (DECISIONS.md): Säulenfarben, Signalrot, Chip-Gold. */
export const AVATAR_FARB_IDS = ['blau', 'lila', 'rosa', 'gruen', 'rot', 'gold'] as const;

export function avatarFarbe(farben: Farben, index: number): string {
  const liste = [
    farben.saeule.wissen,
    farben.saeule.bluff,
    farben.saeule.soziales,
    farben.saeule.skill,
    farben.akzent,
    farben.chips,
  ];
  return liste[index] ?? liste[0];
}

type Props = {
  wahl: AvatarWahl | null;
  groesse: number;
  /** Ohne eigene Beschriftung liest der Screenreader Figur und Farbe vor. */
  beschriftung?: string;
  testID?: string;
};

/** Ein Avatar: Figur in Tinte und Papier auf der gewählten Farbe (SPEC 16.4). */
export function Avatar({ wahl, groesse, beschriftung, testID }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const clipId = `avatar${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const figur = wahl ? FIGUREN[wahl.figur] : undefined;
  const hintergrund = wahl ? avatarFarbe(theme.farben, wahl.farbe) : theme.farben.linien;
  const label =
    beschriftung ??
    (figur && wahl
      ? t('avatar.beschriftung', {
          figur: t(`avatar.figur.${figur.id}`),
          farbe: t(`avatar.farbe.${AVATAR_FARB_IDS[wahl.farbe] ?? 'blau'}`),
        })
      : t('avatar.keiner'));

  return (
    <Svg
      width={groesse}
      height={groesse}
      viewBox="0 0 100 100"
      accessible
      accessibilityLabel={label}
      accessibilityRole="image"
      testID={testID}
    >
      <Defs>
        <ClipPath id={clipId}>
          <Circle cx={50} cy={50} r={50} />
        </ClipPath>
      </Defs>
      <Circle cx={50} cy={50} r={50} fill={hintergrund} />
      <G clipPath={`url(#${clipId})`}>
        {figur ? figur.formen.map((form, i) => zeichne(form, i, hintergrund)) : zeichneLeer(theme)}
      </G>
    </Svg>
  );
}

/** Figuren bleiben in beiden Modi Tinte und Papier, wie gedruckte Spielfiguren. */
function farbeFuer(rolle: Farbrolle | undefined, hintergrund: string): string {
  switch (rolle) {
    case 'tinte':
      return markenChip.schwarz;
    case 'papier':
      return markenChip.weiss;
    case 'farbe':
      return hintergrund;
    default:
      return 'none';
  }
}

function zeichne(form: Form, schluessel: number, hintergrund: string) {
  const fill = farbeFuer(form.fuellung, hintergrund);
  const strich = form.strich ? farbeFuer(form.strich, hintergrund) : undefined;
  const gemeinsam = {
    fill,
    stroke: strich,
    strokeWidth: strich ? (form.strichstaerke ?? LINIE) : 0,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    transform: form.drehung
      ? `rotate(${form.drehung.winkel} ${form.drehung.x} ${form.drehung.y})`
      : undefined,
  };
  switch (form.form) {
    case 'kreis':
      return <Circle key={schluessel} cx={form.cx} cy={form.cy} r={form.r} {...gemeinsam} />;
    case 'ellipse':
      return (
        <Ellipse
          key={schluessel}
          cx={form.cx}
          cy={form.cy}
          rx={form.rx}
          ry={form.ry}
          {...gemeinsam}
        />
      );
    case 'rechteck':
      return (
        <Rect
          key={schluessel}
          x={form.x}
          y={form.y}
          width={form.b}
          height={form.h}
          rx={form.rx ?? 0}
          {...gemeinsam}
        />
      );
    case 'pfad':
      return <Path key={schluessel} d={form.d} {...gemeinsam} />;
  }
}

/** Noch kein Avatar gewählt: schlichte Silhouette in gedämpfter Farbe. */
function zeichneLeer({ farben }: Theme) {
  return [
    <Path
      key="schultern"
      d="M14 100 C16 80 30 72 50 72 C70 72 84 80 86 100 Z"
      fill={farben.textGedaempft}
    />,
    <Circle key="kopf" cx={50} cy={47} r={20} fill={farben.textGedaempft} />,
  ];
}
