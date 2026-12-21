import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { abstand } from '@/ui/tokens';

/** So lange haben Zuschauer nach dem Endstand Zeit für „Weiter zuschauen“ (Podium inklusive). */
export const ZUSCHAUER_ENDE_SEKUNDEN = 45;

/**
 * Unter dem Endstand, nur für Zuschauer (DECISIONS.md „Zuschauer nach der Partie“): Nach einer
 * Wartezeit geht es von selbst zum Start. Wer weiter zuschauen will, tippt „Weiter zuschauen“ und
 * bleibt im Raum; startet der Host eine Revanche, läuft sie hier einfach weiter.
 */
export function ZuschauerEnde({ host, onZumStart }: { host: string; onZumStart: () => void }) {
  const { t } = useTranslation();
  const [bleiben, setBleiben] = useState(false);
  const [rest, setRest] = useState(ZUSCHAUER_ENDE_SEKUNDEN);
  const zumStart = useRef(onZumStart);
  useEffect(() => {
    zumStart.current = onZumStart;
  }, [onZumStart]);

  useEffect(() => {
    if (bleiben) return;
    const uhr = setInterval(() => setRest((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(uhr);
  }, [bleiben]);

  useEffect(() => {
    if (!bleiben && rest === 0) zumStart.current();
  }, [bleiben, rest]);

  if (bleiben) {
    return (
      <Schrift gedaempft mittig testID="zuschauer-bleibt">
        {t('lobby.zuschauerBleibt', { name: host })}
      </Schrift>
    );
  }
  return (
    <View style={styles.block} testID="zuschauer-ende">
      <Schrift mittig testID="zuschauer-ende-text">
        {t('lobby.zuschauerEnde', { count: rest })}
      </Schrift>
      <Knopf
        titel={t('lobby.weiterZuschauen')}
        symbol={symbol.auge}
        onPress={() => setBleiben(true)}
        testID="weiter-zuschauen"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Der Satz steht mit gleichem Abstand zwischen „Zum Start“ und „Weiter zuschauen“.
  block: { gap: abstand.m, marginTop: abstand.m },
});
