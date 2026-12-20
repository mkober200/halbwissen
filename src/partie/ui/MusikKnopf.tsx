import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { setzeEinstellung, useEinstellung } from '@/einstellungen/store';
import { useBandFarbe } from '@/ui/Kopfband';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { Taste } from '@/ui/Taste';
import { abstand, textAufFlaeche, TIPPFLAECHE_MIN } from '@/ui/tokens';

/**
 * Noten-Knopf im Kopfband: Musik an oder aus. Aus = blass und durchgestrichen. Die Einstellung
 * gilt nur für dieses Handy: In der Lobby schaltet jeder seine eigene Musik (DECISIONS.md
 * „Lobby: Musik-Schalter auf jedem Handy“).
 */
export function MusikKnopf({ testID = 'partie-musik' }: { testID?: string }) {
  const { t } = useTranslation();
  const band = useBandFarbe();
  const an = useEinstellung('musik');
  const Noten = symbol.musik;
  return (
    <Taste
      accessibilityRole="switch"
      accessibilityState={{ checked: an }}
      accessibilityLabel={t(an ? 'partie.musikAn' : 'partie.musikAus')}
      onPress={() => void setzeEinstellung('musik', !an)}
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
  durchgestrichen: {
    position: 'absolute',
    width: 30,
    height: 6,
    borderRadius: 3,
    borderWidth: 1.5,
    transform: [{ rotate: '-45deg' }],
  },
});
