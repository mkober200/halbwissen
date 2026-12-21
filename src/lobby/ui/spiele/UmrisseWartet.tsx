import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import type { Bild } from '@/games/umrisseFlaggen/inhalt';
import type { Tipp } from '@/games/umrisseFlaggen/logic';
import { BildKarte } from '@/games/umrisseFlaggen/ui/UmrisseFlaggenRunde';
import { FrageKopf } from '@/partie/ui/gemeinsam';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand } from '@/ui/tokens';

import type { WartetProps } from '../LobbySpiel';

type Ansicht = {
  index: number;
  anzahl: number;
  aktuell: (Pick<Bild, 'motiv' | 'pfad' | 'svg'> & { optionen: string[] }) | null;
};

/**
 * Umrisse & Flaggen, während andere noch tippen (DECISIONS.md „Umrisse & Flaggen in der
 * Lobby“): das Bild und der eigene Tipp. Ob er stimmt, kommt erst, wenn alle fertig sind;
 * Zuschauer sehen hier nur das Bild.
 */
export function UmrisseWartet({ ansicht, zustand, ich }: WartetProps) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const a = ansicht as Ansicht;
  const eigene = (zustand as { tipps?: Record<SpielerId, Tipp> } | null)?.tipps;
  const tipp = eigene?.[ich];
  if (!a.aktuell) return null;
  return (
    <View style={styles.block} testID="umrisse-wartet">
      <FrageKopf
        oben={t('umrisseFlaggen.bildVon', { nummer: a.index + 1, anzahl: a.anzahl })}
        frage={t(`umrisseFlaggen.frage.${a.aktuell.motiv}`)}
      />
      <BildKarte bild={a.aktuell} hoechstens={150} />
      {tipp ? (
        <Schrift
          art="ueberschrift"
          farbe={tipp.option === null ? farben.falsch : undefined}
          accessibilityLiveRegion="polite"
          testID="umrisse-eigenes"
        >
          {tipp.option === null
            ? t('umrisseFlaggen.lobbyZeitUm')
            : t('umrisseFlaggen.lobbyDeinTipp', {
                antwort: a.aktuell.optionen[tipp.option] ?? '',
              })}
        </Schrift>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
});
