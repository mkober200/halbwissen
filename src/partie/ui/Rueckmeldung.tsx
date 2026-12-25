import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useErgebnisKlang } from '@/ui/ergebnisKlang';
import { useBandFarbe } from '@/ui/Kopfband';
import { useLobbyZug } from './LobbyZugKontext';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  kante,
  minusFlaeche,
  plusFlaeche,
  radius,
  textAufFlaeche,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { Taste } from '@/ui/Taste';

/**
 * Rückmeldung nach einem Tipp (DECISIONS.md „Richtige Antwort grün nach dem Tipp“): So lange
 * bleibt die Frage stehen, die richtige Antwort grün, ein falscher Tipp rot. Erst danach wird
 * der Tipp abgegeben; der Timer steht so lange.
 */
export const RUECKMELDUNG_MS = 2_000;

/**
 * Merkt sich den Tipp während der Rückmeldung und gibt ihn danach ab. `fuer(schluessel)` liefert
 * die getippte Antwort, solange die Rückmeldung zu diesem Schlüssel (z. B. Spieler und Frage)
 * läuft.
 */
export function useRueckmeldung() {
  // Lobby: Die Lösung liegt beim Host, bis alle fertig sind. Der Tipp geht deshalb sofort ab,
  // ohne Grün und Rot (DECISIONS.md „Lobby: alle Spiele auf dem eigenen Handy“).
  const lobby = useLobbyZug() !== null;
  const [laufend, setLaufend] = useState<{ schluessel: string; wahl: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return {
    aktiv: laufend !== null,
    fuer: (schluessel: string): number | null =>
      laufend?.schluessel === schluessel ? laufend.wahl : null,
    /** `dauerMs`: länger stehen lassen, z. B. für ein „Gut zu wissen“. */
    tippe: (schluessel: string, wahl: number, abgeben: () => void, dauerMs = RUECKMELDUNG_MS) => {
      if (lobby) {
        abgeben();
        return;
      }
      if (timer.current) return;
      setLaufend({ schluessel, wahl });
      timer.current = setTimeout(() => {
        timer.current = null;
        setLaufend(null);
        abgeben();
      }, dauerMs);
    },
  };
}

/** Eine Antwort mit Buchstabe; nach dem Tipp grün (richtig) oder rot (falsch getippt). */
export function AntwortOption({
  buchstabe,
  text,
  richtig,
  falsch,
  disabled,
  onPress,
  testID,
}: {
  buchstabe: string;
  text: string;
  /** Nach dem Tipp: Das ist die richtige Antwort. */
  richtig: boolean;
  /** Nach dem Tipp: Das wurde getippt und ist falsch. */
  falsch: boolean;
  disabled: boolean;
  onPress: () => void;
  testID: string;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const band = useBandFarbe();
  return (
    <Taste
      auswahl
      accessibilityRole="button"
      accessibilityLabel={`${buchstabe}: ${text}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.option,
        {
          borderColor: richtig ? plusFlaeche : falsch ? minusFlaeche : farben.linien,
          backgroundColor: pressed ? farben.linien : farben.flaeche,
        },
        (richtig || falsch) && styles.markiert,
      ]}
    >
      {/* Der Buchstabe als Marke in der Farbe des Spiels, nach dem Tipp grün oder rot. */}
      <View
        style={[
          styles.marke,
          { backgroundColor: richtig ? plusFlaeche : falsch ? minusFlaeche : band.basis },
        ]}
      >
        <Schrift art="ueberschrift" farbe={textAufFlaeche}>
          {buchstabe}
        </Schrift>
      </View>
      <View style={styles.flex}>
        <Schrift art="textFett">{text}</Schrift>
        {richtig || falsch ? (
          <Schrift art="klein" farbe={richtig ? farben.richtig : farben.falsch}>
            {richtig ? t('rueckmeldung.richtigeAntwort') : t('rueckmeldung.deinTipp')}
          </Schrift>
        ) : null}
      </View>
    </Taste>
  );
}

/** „Richtig!“ oder „Leider falsch.“ unter den Antworten. */
export function RueckmeldungZeile({ richtig }: { richtig: boolean }) {
  const { t } = useTranslation();
  useErgebnisKlang(richtig);
  const { farben } = useTheme();
  return (
    <Schrift
      art="textFett"
      farbe={richtig ? farben.richtig : farben.falsch}
      accessibilityLiveRegion="polite"
      testID="rueckmeldung"
    >
      {richtig ? t('rueckmeldung.richtig') : t('rueckmeldung.falsch')}
    </Schrift>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    paddingHorizontal: abstand.m - 2,
    paddingVertical: abstand.xs,
    borderWidth: 2,
    borderBottomWidth: 2 + kante.kachel,
    borderRadius: radius.kachel,
  },
  marke: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markiert: { borderWidth: 3, borderBottomWidth: 3 + kante.kachel },
});
