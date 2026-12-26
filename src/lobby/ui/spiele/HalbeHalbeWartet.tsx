import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ansicht as halbeAnsicht, HalbeHalbeZustand } from '@/games/halbeHalbe/logic';
import { GruppenListe } from '@/games/halbeHalbe/ui/HalbeHalbeRunde';
import { WahlKarteVorne } from '@/games/halbeHalbe/ui/WahlKarte';
import { BandBlock, Block } from '@/partie/ui/gemeinsam';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';

import type { WartetProps } from '../LobbySpiel';

/**
 * Halbe-halbe, wenn man schon gewählt hat oder zuschaut (DECISIONS.md „Halbe-halbe in der
 * Lobby“, „Halbe-halbe: Teilen oder Nehmen“): Gruppen und Töpfe, dazu die eigene Karte. Fremde
 * Karten stehen hier nie, nur wer noch wählt (darunter).
 */
export function HalbeHalbeWartet({ ansicht, zustand, ich, spieler }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as ReturnType<typeof halbeAnsicht>;
  if (a.schritt === 'aufteilen') {
    // Die eigene Gruppe hat schon festgelegt, oder einer aus ihr stellt noch ein oder segnet ab
    // (Lars 25.12.2026); sonst stellen die anderen Gruppen noch ein.
    const eigene = a.gruppen.find((g) => g.spieler.includes(ich));
    const name = (id: string) => spieler.find((s) => s.id === id)?.name ?? '';
    const titel =
      zustand === null
        ? t('halbeHalbe.aufteilenWartenZuschauer')
        : eigene && !eigene.festgelegt && !eigene.vorgeschlagen && eigene.einsteller !== ich
          ? t('halbeHalbe.stelltEin', { name: name(eigene.einsteller) })
          : eigene && !eigene.festgelegt && eigene.vorgeschlagen
            ? t('halbeHalbe.segnetAb', {
                // Nur wer noch nicht „Passt“ getippt hat (Lobby-Test B12).
                namen: eigene.nochAbsegnen
                  .filter((id) => id !== ich)
                  .map(name)
                  .join(' und '),
              })
            : t('halbeHalbe.aufteilenWarten');
    return (
      <Block eng testID="hh-wartet">
        <BandBlock>
          <View style={styles.kopf}>
            <View style={styles.flex}>
              <Schrift art="ueberschrift">{titel}</Schrift>
            </View>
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
            <Schrift art="ueberschrift">
              {t(
                zustand === null
                  ? 'halbeHalbe.wartenZuschauer'
                  : a.gruppen.find((g) => g.spieler.includes(ich))?.allein
                    ? 'halbeHalbe.allein'
                    : 'halbeHalbe.warten',
              )}
            </Schrift>
          </View>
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
