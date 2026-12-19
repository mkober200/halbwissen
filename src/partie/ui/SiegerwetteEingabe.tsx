import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { WETT_STUFEN } from '@/engine/scoring';
import type { Siegerwette } from '@/engine/siegerwette';
import type { Spieler, SpielerId } from '@/engine/typen';
import { Auswahl } from '@/ui/Auswahl';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';

import { EinsatzKopf, SpielerWahl } from './gemeinsam';

type Props = {
  /** Auf wen man setzen kann. */
  spieler: readonly Spieler[];
  /** Eigener Chipstand: begrenzt den Einsatz (SPEC 5). */
  chips: number;
  /** Die Frage der Wette, z. B. „Wer ist am nächsten dran?“. */
  frage: string;
  /** Ein vorgewählter Name, z. B. der Tipp bei „Wer von uns …?“. */
  vorgewaehlt?: SpielerId | null;
  /** Ohne Namenswahl: nur der Einsatz (der Name kommt von woanders). */
  nurEinsatz?: boolean;
  /** Text des Knopfs; ohne Angabe „100 Chips auf Ben“ bzw. „Ohne Wette weiter“. */
  knopf?: (wette: Siegerwette) => string;
  onAbgeben: (wette: Siegerwette) => void;
};

/**
 * Die Siegerwette (DECISIONS.md): geheim tippen, wer gewinnt, und 0–200 Chips setzen.
 * Erst „Auf wen?“, dann „Wie viel?“. Tippt man einen Namen an, stehen gleich 50 Chips drin.
 */
export function SiegerwetteEingabe({
  spieler,
  chips,
  frage,
  vorgewaehlt = null,
  nurEinsatz = false,
  knopf,
  onAbgeben,
}: Props) {
  const { t } = useTranslation();
  const [auf, setAuf] = useState<SpielerId | null>(vorgewaehlt);
  const [einsatz, setEinsatz] = useState(0);
  const stufen = WETT_STUFEN.filter((stufe) => stufe <= chips);
  const ziel = nurEinsatz ? vorgewaehlt : auf;
  const fehltName = einsatz > 0 && ziel === null;
  const name = spieler.find((s) => s.id === ziel)?.name ?? '';
  const wette: Siegerwette = { auf: einsatz > 0 ? ziel : null, einsatz };

  const waehle = (id: SpielerId) => {
    setAuf(id);
    if (einsatz === 0 && chips >= 50) setEinsatz(50);
  };

  return (
    <View style={styles.block} testID="siegerwette">
      {nurEinsatz ? null : (
        <>
          <Schrift art="textFett">{frage}</Schrift>
          <SpielerWahl
            spieler={spieler}
            gewaehlt={auf}
            onWahl={waehle}
            beschriftung={frage}
            testID="wette-ziel"
          />
        </>
      )}
      <EinsatzKopf titel={t('siegerwette.wieViel')} chips={chips} />
      <Auswahl<string>
        beschriftung={t('siegerwette.wieViel')}
        wert={String(einsatz)}
        onWahl={(wert) => setEinsatz(Number(wert))}
        optionen={stufen.map((stufe) => ({ wert: String(stufe), titel: String(stufe) }))}
        testID="wette-einsatz"
      />
      <Schrift art="klein" gedaempft>
        {fehltName ? t('siegerwette.erstName') : t('siegerwette.regel')}
      </Schrift>
      <Knopf
        titel={
          knopf
            ? knopf(wette)
            : einsatz > 0 && ziel
              ? t('siegerwette.setzen', { betrag: einsatz, name })
              : t('siegerwette.ohne')
        }
        deaktiviert={fehltName}
        onPress={() => onAbgeben(wette)}
        testID="wette-abgeben"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
});
