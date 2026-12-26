import { useId, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { type AvatarWahl, leseAvatar, type Stimmung } from '../engine/avatar';
import { avatarSvg } from './avatare/mensch';
import { SvgZeichnung } from './Formen';
import { useTheme } from './theme';
import { type Farben, harteKante } from './tokens';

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
  /**
   * Gesicht der Figur. Ohne Angabe normal: Nur wer dran ist, gewonnen oder verloren hat,
   * zeigt ein anderes Gesicht (DECISIONS.md).
   */
  stimmung?: Stimmung;
  /** Ohne Kreis: nur die Figur, z. B. als Vorschau eines Teils im Baukasten. */
  ohneKreis?: boolean;
  /** Ohne eigene Beschriftung liest der Screenreader „Avatar“ und die Farbe vor. */
  beschriftung?: string;
  testID?: string;
};

/**
 * Ein Avatar aus dem Baukasten (DECISIONS.md): die Figur vor dem farbigen Kreis.
 * Haare, Hüte und Kronen ragen oben aus dem Kreis.
 */
export function Avatar({
  wahl,
  groesse,
  stimmung = 'normal',
  ohneKreis,
  beschriftung,
  testID,
}: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const praefix = `av${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  // Laufende Partien können noch die alte Tierfigur tragen: beim Zeichnen umwandeln.
  const figur = useMemo(() => leseAvatar(wahl), [wahl]);
  const hintergrund = ohneKreis
    ? null
    : figur
      ? avatarFarbe(theme.farben, figur.farbe)
      : theme.farben.linien;
  const ring = harteKante[theme.modus];
  const silhouette = theme.farben.textGedaempft;
  const xml = useMemo(
    () => avatarSvg(figur, hintergrund, praefix, { stimmung, ring, silhouette }),
    [figur, hintergrund, praefix, stimmung, ring, silhouette],
  );
  const label =
    beschriftung ??
    (figur
      ? t('avatar.beschriftung', {
          farbe: t(`avatar.farbe.${AVATAR_FARB_IDS[figur.farbe] ?? 'blau'}`),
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
      <SvgZeichnung xml={xml} width={groesse} height={groesse} />
    </View>
  );
}
