import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import { FrageKopf, spielerMitId } from '@/partie/ui/gemeinsam';
import { abstand } from '@/ui/tokens';

import type { WartetProps } from '../LobbySpiel';

type Ansicht = { schritt: string; summer: SpielerId[]; index: number };

/**
 * Summen auf den Handys der anderen (DECISIONS.md „Summen“): „Lisa summt – ratet laut!“ und die
 * Uhr. Der Song bleibt beim Summer.
 */
export function SummenWartet({ ansicht, spieler }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as Ansicht;
  const summer = a.summer[a.index];
  if (!summer) return null;
  const name = spielerMitId(spieler, summer).name;
  const satz =
    a.schritt === 'waehlen'
      ? t('summen.lobbyWaehlt', { name })
      : a.schritt === 'summen'
        ? t('summen.lobbySummt', { name })
        : t('summen.lobbyWer', { name });
  return (
    <View style={styles.zeile} testID="summen-wartet">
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
