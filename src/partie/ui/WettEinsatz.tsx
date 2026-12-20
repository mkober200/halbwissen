import { StyleSheet, View } from 'react-native';

import { WETT_MAX, WETT_SCHRITT } from '@/engine/scoring';
import { EinsatzRegler } from '@/ui/EinsatzRegler';
import { Schrift } from '@/ui/Schrift';
import { SpielChip } from '@/ui/SpielChip';
import { abstand } from '@/ui/tokens';
import { formatiereZahl } from '@/ui/zahlen';

import { EinsatzKopf } from './gemeinsam';

type Props = {
  /** Überschrift, z. B. „Wie viel setzt du?“. */
  titel: string;
  /** Eigener Chipstand: begrenzt den Einsatz. */
  chips: number;
  wert: number;
  onAendern: (wert: number) => void;
  testID: string;
};

/**
 * Einsatz beim Wetten (DECISIONS.md): ein Regler von 0 bis 300 Chips in Zehnerschritten,
 * höchstens der eigene Chipstand. Links steht der gewählte Betrag.
 */
export function WettEinsatz({ titel, chips, wert, onAendern, testID }: Props) {
  const max = Math.max(0, Math.min(WETT_MAX, chips));
  return (
    <View style={styles.block}>
      <EinsatzKopf titel={titel} chips={chips} />
      <View style={styles.zeile}>
        <View style={styles.betrag}>
          <SpielChip groesse={24} />
          <Schrift art="ueberschrift" testID={`${testID}-wert`}>
            {formatiereZahl(wert)}
          </Schrift>
        </View>
        <View style={styles.flex}>
          <EinsatzRegler
            wert={wert}
            max={max}
            schritt={WETT_SCHRITT}
            onAendern={onAendern}
            beschriftung={titel}
            testID={testID}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.xs },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  betrag: { flexDirection: 'row', alignItems: 'center', gap: abstand.xs, minWidth: 76 },
  flex: { flex: 1 },
});
