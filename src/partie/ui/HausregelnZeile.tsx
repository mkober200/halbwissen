import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useEinstellung } from '@/einstellungen/store';
import type { SpielId } from '@/engine/typen';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { abstand } from '@/ui/tokens';

import { aktiveSpiele } from '../hausregeln';

type Props = {
  /** Alle Spiele, die es in diesem Modus gibt. */
  alle: readonly SpielId[];
  /** In der Lobby öffnet der Knopf die Hausregeln nur mit Lobby-Spielen. */
  lobby?: boolean;
  testID?: string;
};

/**
 * Abschnitt „Hausregeln“ beim Einrichten (SPEC 4.1 Punkt 5): eine Zeile, was gerade gilt
 * („Alle 26 Spiele, Joker an“), und der Knopf zum Ändern.
 */
export function HausregelnZeile({ alle, lobby, testID = 'hausregeln-zeile' }: Props) {
  const { t } = useTranslation();
  const joker = useEinstellung('joker');
  const abgewaehlt = useEinstellung('abgewaehlteSpiele');
  const aktiv = aktiveSpiele(alle, abgewaehlt).length;
  const spiele =
    aktiv === alle.length
      ? t('hausregeln.alleSpiele', { anzahl: alle.length })
      : t('hausregeln.einigeSpiele', { anzahl: aktiv, von: alle.length });
  return (
    <View style={styles.abschnitt}>
      <Schrift art="ueberschrift" accessibilityRole="header">
        {t('hausregeln.titel')}
      </Schrift>
      <Schrift gedaempft testID={testID}>
        {t('hausregeln.zusammenfassung', {
          spiele,
          joker: t(joker ? 'hausregeln.jokerAn' : 'hausregeln.jokerAus'),
        })}
      </Schrift>
      <Knopf
        art="zweit"
        titel={t('hausregeln.aendern')}
        symbol={symbol.einstellungen}
        onPress={() => router.push(lobby ? '/hausregeln?lobby=1' : '/hausregeln')}
        testID={`${testID}-knopf`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  abschnitt: { gap: abstand.s },
});
