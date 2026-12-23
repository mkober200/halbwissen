import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useEinstellung } from '@/einstellungen/store';
import type { SpielId } from '@/engine/typen';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { abstand } from '@/ui/tokens';

import type { LobbyRegeln } from '@/lobby/regeln';

import { aktiveSpiele, eigeneRunden } from '../hausregeln';

type Props = {
  /** Alle Spiele, die es in diesem Modus gibt. */
  alle: readonly SpielId[];
  /** In der Lobby öffnet der Knopf die Hausregeln nur mit Lobby-Spielen. */
  lobby?: boolean;
  /**
   * Lobby: die Hausregeln, mit denen der Raum spielt (vom Host, nach einem Wechsel vom alten
   * Host). Ohne sie zeigt die Zeile die dieses Handys.
   */
  regeln?: LobbyRegeln | null;
  /** Mitspieler in der Lobby sehen die Regeln nur, ändern kann sie der Host. */
  nurAnzeigen?: boolean;
  testID?: string;
};

/**
 * Abschnitt „Hausregeln“ beim Einrichten (SPEC 4.1 Punkt 5): eine Zeile, was gerade gilt
 * („Alle 27 Spiele, Joker an“), und der Knopf zum Ändern.
 */
export function HausregelnZeile({
  alle,
  lobby,
  regeln,
  nurAnzeigen,
  testID = 'hausregeln-zeile',
}: Props) {
  const { t } = useTranslation();
  const eigene = {
    joker: useEinstellung('joker'),
    abgewaehlt: useEinstellung('abgewaehlteSpiele'),
    tempo: useEinstellung('tempo'),
    startchips: useEinstellung('startchips'),
    wortfilter: useEinstellung('wortfilter'),
    chaos: useEinstellung('chaos'),
    vollversion: useEinstellung('vollversion'),
    rundenzahl: useEinstellung('rundenzahl'),
    finale: useEinstellung('finale'),
  };
  const { joker, tempo, startchips, wortfilter, chaos } = regeln ?? eigene;
  const runden = regeln ? regeln.runden : eigeneRunden(eigene);
  const finaleAn = regeln ? regeln.finale : eigene.finale;
  const aktiv = regeln
    ? alle.filter((id) => !regeln.aus.includes(id)).length
    : aktiveSpiele(alle, eigene.abgewaehlt, eigene.vollversion).length;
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
      {nurAnzeigen ? null : (
        <Knopf
          art="zweit"
          titel={t('hausregeln.aendern')}
          symbol={symbol.einstellungen}
          onPress={() => router.push(lobby ? '/hausregeln?lobby=1' : '/hausregeln')}
          testID={`${testID}-knopf`}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  abschnitt: { gap: abstand.s },
});
