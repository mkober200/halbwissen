import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useEinstellung } from '@/einstellungen/store';
import type { SpielId } from '@/engine/typen';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { abstand } from '@/ui/tokens';

import { aktiveSpiele, eigeneRunden } from '../hausregeln';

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
  const tempo = useEinstellung('tempo');
  const startchips = useEinstellung('startchips');
  const wortfilter = useEinstellung('wortfilter');
  const chaos = useEinstellung('chaos');
  const vollversion = useEinstellung('vollversion');
  const rundenzahl = useEinstellung('rundenzahl');
  const finaleAn = useEinstellung('finale');
  const runden = eigeneRunden({ vollversion, rundenzahl });
  const aktiv = aktiveSpiele(alle, abgewaehlt, vollversion).length;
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
        {[
          spiele,
          ...(runden === null
            ? []
            : [
                t('hausregeln.rundenKurz', { anzahl: runden }) +
                  (finaleAn ? '' : ` ${t('hausregeln.ohneFinaleKurz')}`),
              ]),
          t(joker ? 'hausregeln.jokerAn' : 'hausregeln.jokerAus'),
          chaos === 'aus'
            ? t('hausregeln.chaosAus')
            : chaos === 'auto'
              ? t('hausregeln.chaosAuto')
              : t('hausregeln.chaosAnzahl', { count: chaos }),
          t('hausregeln.tempoKurz', { tempo: t(`hausregeln.tempoStufe.${tempo}`) }),
          t('hausregeln.chipsKurz', { chips: startchips.toLocaleString('de-DE') }),
          t(wortfilter ? 'hausregeln.wortfilterAn' : 'hausregeln.wortfilterAus'),
        ].join(', ') + '.'}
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
