import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { HALBE_HALBE } from '@/engine/scoring';
import type { ansicht as halbeAnsicht, HalbeHalbeZustand } from '@/games/halbeHalbe/logic';
import { GruppenListe } from '@/games/halbeHalbe/ui/HalbeHalbeRunde';
import { WahlKarteVorne } from '@/games/halbeHalbe/ui/WahlKarte';
import { BandBlock, Block } from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { Schrift } from '@/ui/Schrift';
import { Timer } from '@/ui/Timer';
import { abstand } from '@/ui/tokens';

import type { WartetProps } from '../LobbySpiel';

/**
 * Halbe-halbe, wenn man schon gewählt hat oder zuschaut (DECISIONS.md „Halbe-halbe in der
 * Lobby“, „Halbe-halbe: Teilen oder Nehmen“): Gruppen und Töpfe, dazu die eigene Karte. Fremde
 * Karten stehen hier nie, nur wer noch wählt (darunter).
 */
export function HalbeHalbeWartet({ ansicht, zustand, ich, spieler }: WartetProps) {
  const { t } = useTranslation();
  const lobby = useLobbyZug();
  const a = ansicht as ReturnType<typeof halbeAnsicht>;
  if (a.schritt === 'aufteilen') {
    // Die eigene Gruppe hat schon festgelegt; die anderen stellen noch ein.
    return (
      <Block eng testID="hh-wartet">
        <BandBlock>
          <View style={styles.kopf}>
            <View style={styles.flex}>
              <Schrift art="ueberschrift">{t('halbeHalbe.aufteilenWarten')}</Schrift>
            </View>
            <Timer
              key={`aufteilen-${a.runde}`}
              dauerMs={HALBE_HALBE.aufteilenMs}
              laeuft={!(lobby?.pausiert ?? false)}
              groesse={56}
              gefuellt
              testID="hh-timer"
            />
          </View>
        </BandBlock>
        <GruppenListe offen={a} spieler={spieler} ich={ich} />
      </Block>
    );
  }
  if (a.schritt !== 'waehlen') return null;
  const eigene = (zustand as HalbeHalbeZustand | null)?.wahlen?.[ich];
  return (
    <Block eng testID="hh-wartet">
      <BandBlock>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="ueberschrift">{t('halbeHalbe.warten')}</Schrift>
          </View>
          <Timer
            key={`fordern-${a.runde}`}
            dauerMs={HALBE_HALBE.waehlenMs}
            laeuft={!(lobby?.pausiert ?? false)}
            groesse={56}
            gefuellt
            testID="hh-timer"
          />
        </View>
      </BandBlock>
      {eigene !== undefined ? (
        <View style={styles.eigene} testID="hh-eigene">
          <WahlKarteVorne wahl={eigene} breite={44} />
          <Schrift art="textFett">
            {t('halbeHalbe.lobbyEigene', { wahl: t(`halbeHalbe.${eigene}`) })}
          </Schrift>
        </View>
      ) : null}
      <GruppenListe offen={a} spieler={spieler} ich={ich} />
    </Block>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  eigene: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.s,
  },
});
