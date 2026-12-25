/**
 * Joker in der Lobby (SPEC 8, DECISIONS.md „Joker“): Jeder zieht und setzt seinen Joker auf dem
 * eigenen Handy. Die eigene Karte kennt nur das eigene Handy, bis sie eingesetzt ist.
 */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { JOKER_MIT_ZIEL } from '@/engine/joker';
import type { PartieAktion, PartieZustand } from '@/engine/partie';
import type { PrivateSicht } from '@/engine/sicht';
import type { Spieler, SpielerId } from '@/engine/typen';
import { SpielerWahl } from '@/partie/ui/gemeinsam';
import { JokerAnsageZeile, jokerAnsage } from '@/partie/ui/Joker';
import { useKlang } from '@/ui/klang';
import { Dialog } from '@/ui/Dialog';
import { EinpassSeite } from '@/ui/EinpassSeite';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useNebenDemLos } from '@/ui/Spielkarte';
import { symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand } from '@/ui/tokens';

type Props = {
  /** Die öffentliche Partie in der Form, die `jokerAnsage` liest. */
  zustand: PartieZustand;
  /** Null für Zuschauer. */
  privat: PrivateSicht | null;
  ich: SpielerId;
  spieler: readonly Spieler[];
  senden: (aktion: PartieAktion) => void;
  /** Nur die Ansagen (mit „gesperrt“) oder nur der Knopf, wie bei `JokerLeiste`. */
  teil?: 'ansagen' | 'knopf';
};

/** Warum der eigene Joker gerade nicht geht, als kurzer Zusatz. */
const GRUND = {
  'joker-benutzt': 'joker.benutzt',
  'joker-nicht-hier': 'joker.nichtHier',
  'keine-wette': 'joker.keineWette',
  'kein-ersatz': 'joker.keinErsatz',
  'noch-nicht-alle': 'joker.nochNichtAlle',
  'schon-veto': 'joker.schonVeto',
} as const;

/** Hat dieses Handy auf der Spielkarte den Knopf „Joker einsetzen“? Nur dann steht er neben „Los“. */
export function lobbyJokerKnopfDa(z: Props['zustand'], privat: Props['privat']): boolean {
  return (
    z.joker.an && (privat?.joker.karte ?? null) !== null && (privat?.joker.sperre ?? null) === null
  );
}

/**
 * Auf der Spielkarte: die Joker, die in dieser Runde schon gespielt sind, und der Knopf für den
 * eigenen. Vor dem Einsetzen fragt das Handy nach, denn ein Tipp verbraucht den Joker.
 */
export function LobbyJokerLeiste({ zustand: z, privat, ich, spieler, senden, teil }: Props) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const [offen, setOffen] = useState(false);
  const klang = useKlang();
  // Kleines iPhone: Der Knopf steht neben „Los geht’s“ und ist darum nur so breit wie nötig.
  const neben = useNebenDemLos();
  if (!z.joker.an) return null;
  const karte = privat?.joker.karte ?? null;
  const sperre = privat?.joker.sperre ?? null;
  const mitZiel = karte !== null && JOKER_MIT_ZIEL.has(karte.typ);
  const ziele = new Set(privat?.joker.ziele ?? []);
  const grund = sperre && sperre in GRUND ? t(GRUND[sperre as keyof typeof GRUND]) : null;
  const ansagen = teil !== 'knopf';
  const knopf = teil !== 'ansagen' && lobbyJokerKnopfDa(z, privat);
  const gesperrt = ansagen && karte !== null && sperre !== null && grund !== null;
  if (!knopf && !gesperrt && (!ansagen || z.joker.runde.length === 0)) return null;
  const einsetzen = (ziel?: SpielerId) => {
    setOffen(false);
    klang('joker');
    senden({ typ: 'joker', spieler: ich, ...(ziel ? { ziel } : {}) });
  };

  return (
    <View style={styles.leiste}>
      {(ansagen ? z.joker.runde : []).map((e, i) => (
        <JokerAnsageZeile key={i} typ={e.typ} text={jokerAnsage(t, z, e)} index={i} />
      ))}
      {knopf && karte ? (
        <Knopf
          art="zweit"
          symbol={symbol.joker}
          titel={
            neben
              ? t('joker.kurz')
              : t('lobby.jokerEinsetzen', { joker: t(`joker.typ.${karte.typ}.name`) })
          }
          beschriftung={t('lobby.jokerEinsetzen', { joker: t(`joker.typ.${karte.typ}.name`) })}
          kompakt={neben}
          onPress={() => setOffen(true)}
          testID="joker-einsetzen"
        />
      ) : gesperrt && karte ? (
        <Schrift art="klein" gedaempft mittig testID="joker-gesperrt">
          {t('lobby.deinJoker', { joker: t(`joker.typ.${karte.typ}.name`), grund })}
        </Schrift>
      ) : null}
      {knopf && karte && !mitZiel ? (
        <Dialog
          sichtbar={offen}
          titel={t(`joker.typ.${karte.typ}.name`)}
          text={t(`joker.typ.${karte.typ}.wirkung`)}
          haupt={{ titel: t('lobby.jokerJetzt'), onPress: () => einsetzen() }}
          zweit={{ titel: t('joker.abbrechen'), onPress: () => setOffen(false) }}
          onSchliessen={() => setOffen(false)}
          testID="joker-frage"
        />
      ) : null}
      {knopf && karte && mitZiel ? (
        <Modal visible={offen} animationType="slide" onRequestClose={() => setOffen(false)}>
          <SafeAreaView style={[styles.vollbild, { backgroundColor: farben.hintergrund }]}>
            <View style={styles.wahl} testID="joker-wahl">
              <EinpassSeite
                schluessel="lobby-joker-ziel"
                oben={
                  <>
                    <Schrift art="ueberschrift" accessibilityRole="header">
                      {t('lobby.jokerGegen', { joker: t(`joker.typ.${karte.typ}.name`) })}
                    </Schrift>
                    <Schrift gedaempft>{t(`joker.typ.${karte.typ}.wirkung`)}</Schrift>
                  </>
                }
                unten={
                  <Knopf titel={t('joker.abbrechen')} art="text" onPress={() => setOffen(false)} />
                }
              >
                <SpielerWahl
                  spieler={spieler.filter((s) => s.id !== ich)}
                  gewaehlt={null}
                  gesperrt={new Set(spieler.map((s) => s.id).filter((id) => !ziele.has(id)))}
                  onWahl={(ziel) => einsetzen(ziel)}
                  beschriftung={t('lobby.jokerZiel')}
                  raster
                  testID="joker-ziel"
                />
              </EinpassSeite>
            </View>
          </SafeAreaView>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  leiste: { gap: abstand.s },
  vollbild: { flex: 1 },
  wahl: {
    flex: 1,
    gap: abstand.m,
    padding: abstand.l,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
});
