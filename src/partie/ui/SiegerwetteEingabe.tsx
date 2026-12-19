import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { WETT_STUFEN } from '@/engine/scoring';
import type { Siegerwette } from '@/engine/siegerwette';
import type { Spieler, SpielerId } from '@/engine/typen';
import { Auswahl } from '@/ui/Auswahl';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';

import { EinsatzKopf, SpielerWahl, useKurzerBildschirm } from './gemeinsam';

type Props = {
  /** Auf wen man setzen kann. */
  spieler: readonly Spieler[];
  /** Eigener Chipstand: begrenzt den Einsatz (SPEC 5). */
  chips: number;
  /** Die Frage der Wette, z. B. „Wer ist am nächsten dran?“. */
  frage: string;
  /** Überschrift über dem Einsatz; ohne Angabe „Wie viel setzt du?“. */
  einsatzFrage?: string;
  /** Ein Name muss gewählt sein, auch ohne Einsatz (Tipp bei „Wer von uns …?“). */
  nameNoetig?: boolean;
  /** Ein vorgewählter Name, z. B. der Tipp bei „Wer von uns …?“. */
  vorgewaehlt?: SpielerId | null;
  /** Ohne Namenswahl: nur der Einsatz (der Name kommt von woanders). */
  nurEinsatz?: boolean;
  /** Text des Knopfs; ohne Angabe „100 Chips auf Ben“ bzw. „Ohne Wette weiter“. */
  knopf?: (wette: Siegerwette) => string;
  /**
   * Die eigene Aufgabe unter der Wette, auf demselben Bildschirm (DECISIONS.md): Ein Knopf
   * gibt beides ab. Erst wenn `aufgabeFertig` stimmt, ist er aktiv.
   */
  children?: ReactNode;
  aufgabeFertig?: boolean;
  /** Was noch fehlt, solange die Aufgabe nicht fertig ist, z. B. „Tipp Ja oder Nein an.“ */
  aufgabeHinweis?: string;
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
  einsatzFrage,
  nameNoetig = false,
  vorgewaehlt = null,
  nurEinsatz = false,
  knopf,
  children,
  aufgabeFertig = true,
  aufgabeHinweis,
  onAbgeben,
}: Props) {
  const { t } = useTranslation();
  const kurz = useKurzerBildschirm();
  const [auf, setAuf] = useState<SpielerId | null>(vorgewaehlt);
  const [einsatz, setEinsatz] = useState(0);
  const stufen = WETT_STUFEN.filter((stufe) => stufe <= chips);
  const ziel = nurEinsatz ? vorgewaehlt : auf;
  const fehltName = (nameNoetig || einsatz > 0) && ziel === null;
  const name = spieler.find((s) => s.id === ziel)?.name ?? '';
  const wette: Siegerwette = { auf: einsatz > 0 || nameNoetig ? ziel : null, einsatz };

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
            raster
            testID="wette-ziel"
          />
        </>
      )}
      <EinsatzKopf titel={einsatzFrage ?? t('siegerwette.wieViel')} chips={chips} />
      <Auswahl<string>
        beschriftung={einsatzFrage ?? t('siegerwette.wieViel')}
        kompakt
        wert={String(einsatz)}
        onWahl={(wert) => setEinsatz(Number(wert))}
        optionen={stufen.map((stufe) => ({ wert: String(stufe), titel: String(stufe) }))}
        testID="wette-einsatz"
      />
      {/* Die Regel steht auch auf der Spielkarte; auf kleinen Handys fehlt dafür der Platz. */}
      {fehltName || (!kurz && !children) ? (
        <Schrift art="klein" gedaempft>
          {fehltName ? t('siegerwette.erstName') : t('siegerwette.regel')}
        </Schrift>
      ) : null}
      {children}
      {/* Solange die eigene Aufgabe fehlt, sagt der Knopf selbst, was noch fehlt. */}
      <Knopf
        titel={
          !aufgabeFertig && aufgabeHinweis
            ? aufgabeHinweis
            : knopf
              ? knopf(wette)
              : einsatz > 0 && ziel
                ? t('siegerwette.setzen', { betrag: einsatz, name })
                : t('siegerwette.ohne')
        }
        deaktiviert={fehltName || !aufgabeFertig}
        onPress={() => onAbgeben(wette)}
        testID="wette-abgeben"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.s },
});
