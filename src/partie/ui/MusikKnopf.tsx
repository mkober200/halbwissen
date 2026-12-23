import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, StyleSheet, View } from 'react-native';

import { useEinstellung } from '@/einstellungen/store';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { useBandFarbe } from '@/ui/Kopfband';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { Taste } from '@/ui/Taste';
import {
  abstand,
  kante,
  kraeftigerRand,
  radius,
  textAufFlaeche,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { TonSchalter } from './TonSchalter';

/**
 * Noten-Knopf im Kopfband: Ein Tipp öffnet ein kleines Fenster mit zwei Schaltern, „Musik“
 * (Hintergrundmusik) und „Klänge“ (alle übrigen Töne) (Wunsch des Nutzers 23.12.). Ist die Musik
 * aus, ist die Note blass und durchgestrichen. Die Einstellung gilt nur für dieses Handy: In der
 * Lobby schaltet jeder seine eigene (DECISIONS.md „Lobby: Musik-Schalter auf jedem Handy“).
 */
export function MusikKnopf({ testID = 'partie-musik' }: { testID?: string }) {
  const { t } = useTranslation();
  const band = useBandFarbe();
  const { modus } = useTheme();
  const an = useEinstellung('musik');
  const klaenge = useEinstellung('sound');
  const [offen, setOffen] = useState(false);
  const Noten = symbol.musik;
  return (
    <>
      <Taste
        accessibilityRole="button"
        accessibilityLabel={t('partie.ton.knopf', {
          musik: t(an ? 'allgemein.an' : 'allgemein.aus'),
          klaenge: t(klaenge ? 'allgemein.an' : 'allgemein.aus'),
        })}
        onPress={() => setOffen(true)}
        style={styles.symbolKnopf}
        testID={testID}
      >
        <View style={[styles.kreis, { backgroundColor: band.kante }]}>
          <View style={an ? null : styles.blass}>
            <Noten size={24} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
          </View>
          {an ? null : (
            <View
              pointerEvents="none"
              style={[
                styles.durchgestrichen,
                { backgroundColor: textAufFlaeche, borderColor: band.kante },
              ]}
            />
          )}
        </View>
      </Taste>
      <Modal
        transparent
        visible={offen}
        animationType="fade"
        onRequestClose={() => setOffen(false)}
        statusBarTranslucent
      >
        <View style={styles.abdunkeln} testID={`${testID}-fenster`}>
          <Karte style={[styles.karte, { borderColor: kraeftigerRand[modus] }]}>
            <Schrift art="ueberschrift" accessibilityRole="header">
              {t('partie.ton.titel')}
            </Schrift>
            <TonSchalter />
            <Knopf
              titel={t('partie.schliessen')}
              onPress={() => setOffen(false)}
              testID={`${testID}-zu`}
            />
          </Karte>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  symbolKnopf: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -abstand.xs,
  },
  kreis: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blass: { opacity: 0.55 },
  abdunkeln: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: abstand.l,
    backgroundColor: 'rgba(20, 19, 24, 0.6)',
  },
  karte: {
    width: '100%',
    maxWidth: 420,
    gap: abstand.s,
    borderWidth: 2.5,
    borderBottomWidth: kante.knopf,
    borderRadius: radius.gross,
  },
  durchgestrichen: {
    position: 'absolute',
    width: 30,
    height: 6,
    borderRadius: 3,
    borderWidth: 1.5,
    transform: [{ rotate: '-45deg' }],
  },
});
