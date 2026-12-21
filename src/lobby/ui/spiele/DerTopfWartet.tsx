import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { DER_TOPF } from '@/engine/scoring';
import type { ansicht as topfAnsicht, DerTopfZustand } from '@/games/derTopf/logic';
import { BandBlock } from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { Schrift } from '@/ui/Schrift';
import { Timer } from '@/ui/Timer';
import { abstand } from '@/ui/tokens';
import { formatiereZahl } from '@/ui/zahlen';

import type { WartetProps } from '../LobbySpiel';

/**
 * Der Topf, wenn man schon eingezahlt hat oder zuschaut (DECISIONS.md „Der Topf in der Lobby“):
 * Runde, Uhr und der eigene Beitrag. Fremde Beiträge stehen hier nie, nur wer noch einzahlt
 * (darunter).
 */
export function DerTopfWartet({ ansicht, zustand, ich }: WartetProps) {
  const { t } = useTranslation();
  const lobby = useLobbyZug();
  const a = ansicht as ReturnType<typeof topfAnsicht>;
  if (a.schritt !== 'einzahlen') return null;
  const eigener = (zustand as DerTopfZustand | null)?.einzahlungen?.[a.runde - 1]?.[ich];
  return (
    <View style={styles.block} testID="topf-wartet">
      <BandBlock luft>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="etikett">
              {t('derTopf.oben', { nummer: a.runde, anzahl: a.anzahl })}
            </Schrift>
            <Schrift art="ueberschrift">{t('derTopf.warten')}</Schrift>
          </View>
          <Timer
            key={`einzahlen-${a.runde}`}
            dauerMs={DER_TOPF.einzahlenMs}
            laeuft={!(lobby?.pausiert ?? false)}
            groesse={56}
            gefuellt
            testID="topf-timer"
          />
        </View>
      </BandBlock>
      {eigener !== undefined ? (
        <Schrift art="textFett" mittig testID="topf-eigener">
          {eigener > 0
            ? t('derTopf.lobbyEigene', { betrag: formatiereZahl(eigener) })
            : t('derTopf.lobbyNichts')}
        </Schrift>
      ) : null}
      <Schrift art="klein" gedaempft mittig>
        {t('derTopf.regel')}
      </Schrift>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.s },
  flex: { flex: 1 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
});
