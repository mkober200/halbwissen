import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Botschaft } from '@/games/emojiBotschaft/ui/EmojiBotschaftRunde';
import { EMOJI_BOTSCHAFT } from '@/engine/scoring';
import type { SpielerId } from '@/engine/typen';
import { FrageKopf, spielerMitId } from '@/partie/ui/gemeinsam';
import { Timer } from '@/ui/Timer';
import { abstand } from '@/ui/tokens';

import type { WartetProps } from '../LobbySpiel';

type Ansicht = { schritt: string; botschafter: SpielerId[]; index: number; emojis: string[] };

/**
 * Emoji-Botschaft auf den Handys der anderen (DECISIONS.md „Emoji-Botschaft: Ablauf und
 * Sonderfälle“): erst „Lisa sucht Emojis aus.“, dann die Emojis groß mit der Uhr. Der Begriff
 * bleibt beim Botschafter.
 */
export function EmojiBotschaftWartet({ ansicht, spieler }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as Ansicht;
  const wer = a.botschafter[a.index];
  if (!wer) return null;
  const name = spielerMitId(spieler, wer).name;
  if (a.schritt === 'waehlen' || a.schritt === 'legen') {
    return <FrageKopf frage={t('emojiBotschaft.lobbySucht', { name })} />;
  }
  return (
    <View style={styles.spalte} testID="emoji-botschaft-wartet">
      <View style={styles.zeile}>
        <View style={styles.flex}>
          <FrageKopf
            frage={
              a.schritt === 'raten'
                ? t('emojiBotschaft.lobbyRatet', { name })
                : t('emojiBotschaft.lobbyWer', { name })
            }
          />
        </View>
        {a.schritt === 'raten' ? (
          // Die Zeit läuft beim Botschafter; hier zeigt die Uhr sie nur an.
          <Timer
            key={`eb-${a.index}`}
            dauerMs={EMOJI_BOTSCHAFT.ratenMs}
            festeZeit
            laeuft
            groesse={56}
          />
        ) : null}
      </View>
      <Botschaft emojis={a.emojis} />
    </View>
  );
}

const styles = StyleSheet.create({
  spalte: { gap: abstand.m },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
});
