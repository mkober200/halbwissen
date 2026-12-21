import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import type { ansicht as exotAnsicht } from '@/games/exot/logic';
import { BandBlock, spielerMitId } from '@/partie/ui/gemeinsam';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';

import type { WartetProps } from '../LobbySpiel';

/**
 * Exot, während andere noch schreiben oder abstimmen (DECISIONS.md „Exot in der Lobby“): Thema
 * und Buchstabe, dazu die eigene Antwort. Bei „Zählt das?“ steht, worüber die anderen abstimmen.
 */
export function ExotWartet({ ansicht, zustand, ich, spieler }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as ReturnType<typeof exotAnsicht>;
  const eigene = (zustand as { eingaben?: Record<SpielerId, string | null> } | null)?.eingaben;
  if (!a.thema) return null;
  const p = a.pruefung;
  return (
    <View style={styles.block} testID="exot-wartet">
      <BandBlock>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="etikett">
              {t('exot.aufgabe', { nummer: a.nummer, anzahl: a.anzahl })}
            </Schrift>
            <Schrift art="ueberschrift">{a.thema}</Schrift>
          </View>
          <Schrift art="titel" style={styles.buchstabe}>
            {a.buchstabe}
          </Schrift>
        </View>
      </BandBlock>
      {p ? (
        <Schrift mittig testID="exot-pruefung">
          {t('exot.lobbyStimmenAb', {
            antwort: p.anzeige,
            namen: p.spieler.map((id) => spielerMitId(spieler, id).name).join(', '),
          })}
        </Schrift>
      ) : eigene && ich in eigene ? (
        <Schrift art="ueberschrift" accessibilityLiveRegion="polite" testID="exot-eigenes">
          {eigene[ich] === null
            ? t('exot.lobbyNichts')
            : t('exot.lobbyDeineAntwort', { antwort: eigene[ich] })}
        </Schrift>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  flex: { flex: 1 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  buchstabe: { fontSize: 56, lineHeight: 64, minWidth: 56, textAlign: 'center' },
});
