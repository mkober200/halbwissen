import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Schrift } from './Schrift';
import { SpielChip } from './SpielChip';
import { abstand, bewegung } from './tokens';
import { formatiereZahl } from './zahlen';
import { useBewegungReduziert } from './zugang';

type Props = {
  betrag: number;
  /** klein: in der Kopfzeile während der Partie, gross: in Auflösung und Endstand. */
  groesse?: 'klein' | 'gross';
  testID?: string;
};

/**
 * Chipstand mit kleinem Chip und gleich breiten Ziffern. Ändert sich der Betrag,
 * zählt die Anzeige kurz hoch oder runter (SPEC 16.5); bei „Bewegung reduzieren“ springt sie.
 */
export function ChipAnzeige({ betrag, groesse = 'klein', testID }: Props) {
  const { t } = useTranslation();
  const reduziert = useBewegungReduziert();
  const [angezeigt, setAngezeigt] = useState(betrag);
  const bisher = useRef(betrag);

  useEffect(() => {
    const von = bisher.current;
    bisher.current = betrag;
    if (reduziert || von === betrag) {
      setAngezeigt(betrag);
      return;
    }
    const start = Date.now();
    const dauer = bewegung.lang * 2;
    const takt = setInterval(() => {
      const anteil = Math.min(1, (Date.now() - start) / dauer);
      const weich = 1 - (1 - anteil) ** 3;
      setAngezeigt(Math.round(von + (betrag - von) * weich));
      if (anteil >= 1) clearInterval(takt);
    }, 16);
    return () => clearInterval(takt);
  }, [betrag, reduziert]);

  const gross = groesse === 'gross';
  return (
    <View
      accessible
      accessibilityLabel={t('chips.betrag', { betrag: formatiereZahl(betrag) })}
      testID={testID}
      style={styles.zeile}
    >
      <SpielChip groesse={gross ? 36 : 24} />
      <Schrift art={gross ? 'zahl' : 'knopf'} style={styles.ziffern}>
        {formatiereZahl(angezeigt)}
      </Schrift>
    </View>
  );
}

const styles = StyleSheet.create({
  zeile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
  },
  ziffern: {
    fontVariant: ['tabular-nums'],
  },
});
