import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';

/**
 * Rückmeldung nach einem Tipp (DECISIONS.md „Richtige Antwort grün nach dem Tipp“): So lange
 * bleibt die Frage stehen, die richtige Antwort grün, ein falscher Tipp rot. Erst danach wird
 * der Tipp abgegeben; der Timer steht so lange.
 */
export const RUECKMELDUNG_MS = 1200;

/**
 * Merkt sich den Tipp während der Rückmeldung und gibt ihn danach ab. `fuer(schluessel)` liefert
 * die getippte Antwort, solange die Rückmeldung zu diesem Schlüssel (z. B. Spieler und Frage)
 * läuft.
 */
export function useRueckmeldung() {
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
    tippe: (schluessel: string, wahl: number, abgeben: () => void) => {
      if (timer.current) return;
      setLaufend({ schluessel, wahl });
      timer.current = setTimeout(() => {
        timer.current = null;
        setLaufend(null);
        abgeben();
      }, RUECKMELDUNG_MS);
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${buchstabe}: ${text}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.option,
        {
          borderColor: richtig ? farben.richtig : falsch ? farben.falsch : farben.text,
          backgroundColor: pressed ? farben.linien : farben.flaeche,
        },
        (richtig || falsch) && styles.markiert,
      ]}
    >
      <Schrift art="ueberschrift">{buchstabe}</Schrift>
      <View style={styles.flex}>
        <Schrift art="textFett">{text}</Schrift>
        {richtig || falsch ? (
          <Schrift art="klein" farbe={richtig ? farben.richtig : farben.falsch}>
            {richtig ? t('rueckmeldung.richtigeAntwort') : t('rueckmeldung.deinTipp')}
          </Schrift>
        ) : null}
      </View>
    </Pressable>
  );
}

/** „Richtig!“ oder „Leider falsch.“ unter den Antworten. */
export function RueckmeldungZeile({ richtig }: { richtig: boolean }) {
  const { t } = useTranslation();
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
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
    borderWidth: 2,
    borderRadius: radius.klein,
  },
  markiert: { borderWidth: 4 },
});
