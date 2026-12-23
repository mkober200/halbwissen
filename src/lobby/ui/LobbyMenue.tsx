import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, StyleSheet, View } from 'react-native';

import { DialogKarte } from '@/ui/Dialog';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, kante, kraeftigerRand, radius } from '@/ui/tokens';
import { TonSchalter } from '@/partie/ui/TonSchalter';
import { MeldenKarte, type MeldenProps } from './Melden';

type Props = {
  sichtbar: boolean;
  onSchliessen: () => void;
  onVerlassen: () => void;
  melden: Omit<MeldenProps, 'onZurueck' | 'onFertig'>;
};

type Ansicht = 'menue' | 'verlassen' | 'melden';

/**
 * Menü der Mitspieler und Zuschauer in der Lobby (der Host hat das Host-Menü): „Melden“ und
 * „Raum verlassen“ (DECISIONS.md „Melden in der Lobby“, „Zuschauer können jederzeit gehen“).
 * Alles in einem Fenster, damit unter iOS kein unsichtbares Fenster zurückbleibt.
 */
export function LobbyMenue({ sichtbar, onSchliessen, onVerlassen, melden }: Props) {
  const { t } = useTranslation();
  const { modus } = useTheme();
  const [ansicht, setAnsicht] = useState<Ansicht>('menue');
  const schliessen = () => {
    setAnsicht('menue');
    onSchliessen();
  };

  return (
    <Modal
      transparent
      visible={sichtbar}
      animationType="fade"
      onRequestClose={() => (ansicht === 'menue' ? schliessen() : setAnsicht('menue'))}
      statusBarTranslucent
    >
      <View style={styles.abdunkeln} testID="lobby-menue">
        {ansicht === 'melden' ? (
          <MeldenKarte {...melden} onZurueck={() => setAnsicht('menue')} onFertig={schliessen} />
        ) : ansicht === 'verlassen' ? (
          <DialogKarte
            titel={t('lobby.verlassenFrage')}
            text={t('lobby.verlassenText')}
            haupt={{
              titel: t('lobby.verlassen'),
              onPress: () => {
                schliessen();
                onVerlassen();
              },
            }}
            zweit={{ titel: t('lobby.bleiben'), onPress: schliessen }}
            testID="lobby-verlassen-dialog"
          />
        ) : (
          <Karte style={[styles.karte, { borderColor: kraeftigerRand[modus] }]}>
            <View style={styles.inhalt}>
              <Schrift art="ueberschrift" accessibilityRole="header">
                {t('partie.menue')}
              </Schrift>
              <Knopf
                art="zweit"
                symbol={symbol.melden}
                titel={t('melden.titel')}
                onPress={() => setAnsicht('melden')}
                testID="lobby-menue-melden"
              />
              <Knopf
                art="zweit"
                symbol={symbol.verlassen}
                titel={t('lobby.verlassen')}
                onPress={() => setAnsicht('verlassen')}
                testID="lobby-menue-verlassen"
              />
              <TonSchalter />
              <Knopf
                titel={t('partie.schliessen')}
                onPress={schliessen}
                testID="lobby-menue-schliessen"
              />
            </View>
          </Karte>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  abdunkeln: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: abstand.l,
    backgroundColor: 'rgba(20, 19, 24, 0.6)',
  },
  karte: {
    width: '100%',
    maxWidth: 480,
    borderWidth: 2.5,
    borderBottomWidth: kante.knopf,
    borderRadius: radius.gross,
  },
  inhalt: { gap: abstand.s },
});
