import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Bildschirm } from '@/ui/Bildschirm';
import { Karte } from '@/ui/Karte';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';

export type RechtsText = 'datenschutz' | 'impressum' | 'nutzungsbedingungen';

type Abschnitt = { titel: string; absaetze: string[] };

/**
 * Zeigt einen Rechtstext aus `src/i18n/recht.de.json` (SPEC 15.1, 18.9). Die Texte liegen auch
 * ohne Internet in der App, damit Impressum und Datenschutz immer erreichbar sind.
 */
export function RechtsSeite({ text, unten }: { text: RechtsText; unten?: ReactNode }) {
  const { t } = useTranslation('recht');
  const abschnitte = t(`${text}.abschnitte`, { returnObjects: true }) as unknown as Abschnitt[];

  return (
    <Bildschirm
      titel={t(`${text}.titel`)}
      onZurueck={() => router.back()}
      testID={`recht-${text}`}
      unten={unten}
    >
      {abschnitte.map((abschnitt) => (
        <Karte key={abschnitt.titel} style={styles.abschnitt}>
          <Schrift art="textFett" accessibilityRole="header">
            {abschnitt.titel}
          </Schrift>
          {abschnitt.absaetze.map((absatz, i) => (
            <Schrift key={i} art="text" selectable>
              {absatz}
            </Schrift>
          ))}
        </Karte>
      ))}
      <View style={styles.fuss}>
        <Schrift art="klein" gedaempft mittig>
          {t('menue.stand', { stand: t(`${text}.stand`) })}
        </Schrift>
      </View>
    </Bildschirm>
  );
}

const styles = StyleSheet.create({
  abschnitt: { padding: abstand.m, gap: abstand.s },
  fuss: { paddingVertical: abstand.s },
});
