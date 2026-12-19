import { useId, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import type { AvatarWahl } from '../einstellungen/schema';
import { avatarSvg, FIGUR_IDS } from './avatare/figuren';
import { useTheme } from './theme';
import type { Farben } from './tokens';

/** Die 6 Hintergrundfarben aus der Palette (DECISIONS.md): Säulenfarben, Signalrot, Chip-Gold. */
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

/**
 * Ein Avatar der „Stammtisch-Bande“ (DECISIONS.md): Figur vor dem farbigen Kreis.
 * Die Fläche ist quadratisch, Ohren und Hüte ragen oben aus dem Kreis.
 */
export function Avatar({ wahl, groesse, beschriftung, testID }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const praefix = `av${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const figur = wahl ? (FIGUR_IDS[wahl.figur] ?? null) : null;
  const hintergrund = wahl ? avatarFarbe(theme.farben, wahl.farbe) : theme.farben.linien;
  const xml = useMemo(
    () => avatarSvg(figur, hintergrund, praefix, theme.farben.textGedaempft),
    [figur, hintergrund, praefix, theme.farben.textGedaempft],
  );
  const label =
    beschriftung ??
    (figur && wahl
      ? t('avatar.beschriftung', {
          figur: t(`avatar.figur.${figur}`),
          farbe: t(`avatar.farbe.${AVATAR_FARB_IDS[wahl.farbe] ?? 'blau'}`),
        })
      : t('avatar.keiner'));

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      testID={testID}
      style={{ width: groesse, height: groesse }}
    >
      <SvgXml xml={xml} width={groesse} height={groesse} />
    </View>
  );
}
