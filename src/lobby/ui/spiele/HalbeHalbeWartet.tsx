import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { HALBE_HALBE } from '@/engine/scoring';
import type { ansicht as halbeAnsicht, HalbeHalbeZustand } from '@/games/halbeHalbe/logic';
import { GruppenListe } from '@/games/halbeHalbe/ui/HalbeHalbeRunde';
import { BandBlock } from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { Schrift } from '@/ui/Schrift';
import { Timer } from '@/ui/Timer';
import { abstand } from '@/ui/tokens';
import { formatiereZahl } from '@/ui/zahlen';

import type { WartetProps } from '../LobbySpiel';

/**
 * Halbe-halbe, wenn man schon gefordert hat oder zuschaut (DECISIONS.md „Halbe-halbe in der
 * Lobby“): Gruppen und Töpfe, dazu die eigene Forderung. Fremde Forderungen stehen hier nie,
 * nur wer noch fordert (darunter).
 */
export function HalbeHalbeWartet({ ansicht, zustand, ich, spieler }: WartetProps) {
  const { t } = useTranslation();
  const lobby = useLobbyZug();
  const a = ansicht as ReturnType<typeof halbeAnsicht>;
  if (a.schritt !== 'fordern') return null;
  const eigene = (zustand as HalbeHalbeZustand | null)?.forderungen?.[ich];
  const topf = a.gruppen.find((g) => g.spieler.includes(ich))?.topf ?? 0;
  return (
    <View style={styles.block} testID="hh-wartet">
      <BandBlock luft>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="etikett">
              {t('halbeHalbe.oben', { nummer: a.runde, anzahl: a.anzahl })}
            </Schrift>
            <Schrift art="ueberschrift">{t('halbeHalbe.warten')}</Schrift>
          </View>
          <Timer
            key={`fordern-${a.runde}`}
            dauerMs={HALBE_HALBE.fordernMs}
            laeuft={!(lobby?.pausiert ?? false)}
            groesse={56}
            gefuellt
            testID="hh-timer"
          />
        </View>
      </BandBlock>
      {eigene !== undefined ? (
        <Schrift art="textFett" mittig testID="hh-eigene">
          {t('halbeHalbe.lobbyEigene', {
            betrag: formatiereZahl(eigene),
            topf: formatiereZahl(topf),
          })}
        </Schrift>
      ) : null}
      <GruppenListe offen={a} spieler={spieler} ich={ich} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.s },
  flex: { flex: 1 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
});
