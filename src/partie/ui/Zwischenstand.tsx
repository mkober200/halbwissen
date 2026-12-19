import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { type PartieZustand, veraenderung } from '@/engine/partie';
import { RETTUNGSRING } from '@/engine/scoring';
import { ZWISCHENSTAND_MS } from '@/engine/timer';
import { Fortschritt } from '@/ui/Banner';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand } from '@/ui/tokens';
import { WeiterKnopf } from './gemeinsam';
import { plaetzeNachChips, Rangliste } from './Rangliste';

/**
 * Zwischenstand (SPEC 4.4): Rangliste mit Veränderung seit der letzten Runde. Geht nach
 * 5 Sekunden von selbst weiter, jeder kann früher weitertippen. In der Pause bleibt er stehen.
 */
export function Zwischenstand({
  zustand: z,
  onWeiter,
}: {
  zustand: PartieZustand;
  onWeiter: () => void;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const delta = veraenderung(z);
  const ring = new Set(z.rettungsring);
  const finaleNaechstes = z.plan[z.rundeIndex + 1]?.id === 'finale';

  useEffect(() => {
    if (z.pausiert) return;
    const zeit = setTimeout(onWeiter, ZWISCHENSTAND_MS);
    return () => clearTimeout(zeit);
  }, [z.pausiert, onWeiter]);

  return (
    <View style={styles.block} testID="zwischenstand">
      <Schrift art="titel" accessibilityRole="header">
        {t('partie.zwischenstand')}
      </Schrift>
      <Rangliste
        eintraege={plaetzeNachChips(z.spieler).map(({ spieler, platz }) => ({
          spieler,
          platz,
          delta: delta[spieler.id],
          zusatz: ring.has(spieler.id)
            ? t('partie.rettungsring', { betrag: RETTUNGSRING })
            : undefined,
        }))}
      />
      {!z.pausiert ? (
        <Fortschritt key={z.rundeIndex} dauerMs={ZWISCHENSTAND_MS} farbe={farben.text} />
      ) : null}
      <WeiterKnopf
        titel={finaleNaechstes ? t('partie.zumFinale') : t('partie.weiter')}
        onPress={onWeiter}
      />
    </View>
  );
}

const styles = StyleSheet.create({ block: { gap: abstand.m } });
