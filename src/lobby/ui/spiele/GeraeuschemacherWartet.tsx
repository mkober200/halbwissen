import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import { FrageKopf, spielerMitId } from '@/partie/ui/gemeinsam';
import { abstand } from '@/ui/tokens';

import type { WartetProps } from '../LobbySpiel';

type Ansicht = { schritt: string; macher: SpielerId[]; index: number };

/**
 * Geräuschemacher auf den Handys der anderen (DECISIONS.md „Geräuschemacher: Ablauf und
 * Sonderfälle“): „Lisa macht ein Geräusch. Ratet laut!“ und die Uhr. Das Geräusch bleibt beim
 * Geräuschemacher.
 */
export function GeraeuschemacherWartet({ ansicht, spieler }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as Ansicht;
  const wer = a.macher[a.index];
  if (!wer) return null;
  const name = spielerMitId(spieler, wer).name;
  const satz =
    a.schritt === 'waehlen'
      ? t('geraeuschemacher.lobbyWaehlt', { name })
      : a.schritt === 'raten'
        ? t('geraeuschemacher.lobbyRatet', { name })
        : t('geraeuschemacher.lobbyWer', { name });
  return (
    <View style={styles.zeile} testID="geraeuschemacher-wartet">
      <View style={styles.flex}>
        <FrageKopf frage={satz} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
});
