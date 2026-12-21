import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import { Emojis, sekunden } from '@/games/emojiRaetsel/ui/EmojiRaetselRunde';
import { FrageKopf } from '@/partie/ui/gemeinsam';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand } from '@/ui/tokens';

import type { WartetProps } from '../LobbySpiel';

type Ansicht = {
  index: number;
  anzahl: number;
  aktuell: { emojis: string; art: string } | null;
};

/**
 * Emoji-Rätsel, während andere noch tippen (DECISIONS.md „Emoji-Rätsel in der Lobby:
 * eintippen“): das Rätsel und, ob man selbst richtig lag. Die Lösung kommt erst, wenn alle
 * fertig sind; Zuschauer sehen hier nur das Rätsel.
 */
export function EmojiWartet({ ansicht, zustand, ich }: WartetProps) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const a = ansicht as Ansicht;
  const eigene = (zustand as { zeiten?: Record<SpielerId, number | null> } | null)?.zeiten;
  const zeit = eigene?.[ich];
  if (!a.aktuell) return null;
  return (
    <View style={styles.block} testID="emoji-wartet">
      <FrageKopf
        oben={t('emojiRaetsel.raetselVon', { nummer: a.index + 1, anzahl: a.anzahl })}
        frage={t('emojiRaetsel.gesucht', {
          art: t(`emojiRaetsel.art.${a.aktuell.art}` as 'emojiRaetsel.art.film'),
        })}
      />
      <Emojis emojis={a.aktuell.emojis} flach />
      {zeit !== undefined ? (
        <Schrift
          art="ueberschrift"
          farbe={zeit === null ? farben.falsch : farben.richtig}
          accessibilityLiveRegion="assertive"
          testID="emoji-eigenes"
        >
          {zeit === null
            ? t('emojiRaetsel.lobbyZeitUm')
            : t('emojiRaetsel.lobbyRichtig', { sekunden: sekunden(zeit) })}
        </Schrift>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
});
