import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import type { ansicht as meinungAnsicht } from '@/games/einerMeinung/logic';
import { BandBlock } from '@/partie/ui/gemeinsam';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';

import type { WartetProps } from '../LobbySpiel';

/**
 * Einer Meinung, während andere noch schreiben (DECISIONS.md „Einer Meinung in der Lobby“): die
 * Frage und die eigene Antwort. Was die anderen geschrieben haben, steht hier nie.
 */
export function EinerMeinungWartet({ ansicht, zustand, ich }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as ReturnType<typeof meinungAnsicht>;
  const eigene = (zustand as { eingaben?: Record<SpielerId, string | null> } | null)?.eingaben;
  if (!a.frage) return null;
  return (
    <View style={styles.block} testID="eim-wartet">
      <BandBlock luft>
        <Schrift art="etikett">
          {t('einerMeinung.frage', { nummer: a.nummer, anzahl: a.anzahl })}
        </Schrift>
        <Schrift art="ueberschrift" testID="eim-frage">
          {a.frage}
        </Schrift>
      </BandBlock>
      {eigene && ich in eigene ? (
        <Schrift art="ueberschrift" accessibilityLiveRegion="polite" testID="eim-eigenes">
          {eigene[ich] === null
            ? t('einerMeinung.lobbyNichts')
            : t('einerMeinung.lobbyDeineAntwort', { antwort: eigene[ich] })}
        </Schrift>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
});
