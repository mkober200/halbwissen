import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { SUMMEN } from '@/engine/scoring';
import type { SpielerId } from '@/engine/typen';
import { FrageKopf, spielerMitId } from '@/partie/ui/gemeinsam';
import { Timer } from '@/ui/Timer';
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
  const oben = t('summen.summerVon', { nummer: a.index + 1, anzahl: a.summer.length });
  const satz =
    a.schritt === 'waehlen'
      ? t('summen.lobbyWaehlt', { name })
      : a.schritt === 'summen'
        ? t('summen.lobbySummt', { name })
        : t('summen.lobbyWer', { name });
  return (
    <View style={styles.zeile} testID="summen-wartet">
      <View style={styles.flex}>
        <FrageKopf oben={oben} frage={satz} />
      </View>
      {a.schritt === 'summen' ? (
        // Die Zeit läuft beim Host; hier zeigt die Uhr sie nur an.
        <Timer key={`summen-${a.index}`} dauerMs={SUMMEN.summenMs} festeZeit laeuft groesse={56} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
});
