import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ansicht as topZehnAnsicht } from '@/games/topZehn/logic';
import { LetzterZug, Plaetze } from '@/games/topZehn/ui/TopZehnRunde';
import { spielerMitId } from '@/partie/ui/gemeinsam';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';

import type { WartetProps } from '../LobbySpiel';

/**
 * Top-10-Liste, während ein anderer tippt oder die anderen abstimmen (SPEC 6.4 „alle sehen die
 * Liste live“): Titel, die gefundenen Plätze und was zuletzt passiert ist.
 */
export function TopZehnWartet({ ansicht, spieler }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as ReturnType<typeof topZehnAnsicht>;
  if (!a.titel) return null;
  return (
    <View style={styles.block} testID="topzehn-wartet">
      <View style={styles.titel}>
        <Schrift art="textFett">{a.titel}</Schrift>
        {a.stand !== null ? (
          <Schrift art="klein" gedaempft>
            {t('topZehn.stand', { jahr: a.stand })}
          </Schrift>
        ) : null}
      </View>
      <Plaetze plaetze={a.plaetze} spieler={spieler} />
      {a.pruefung ? (
        <Schrift mittig testID="topzehn-pruefung">
          {t('topZehn.lobbyStimmenAb', {
            name: spielerMitId(spieler, a.pruefung.spieler).name,
            eingabe: a.pruefung.eingabe,
          })}
        </Schrift>
      ) : (
        <LetzterZug zug={a.zuege[a.zuege.length - 1]} spieler={spieler} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.s },
  titel: { gap: 2 },
});
