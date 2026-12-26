import type { TFunction } from 'i18next';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Knopf } from '@/ui/Knopf';
import { ohneTausenderpunkte } from '@/ui/zahlen';
import { useKurzerBildschirm, useSehrEng } from '@/partie/ui/gemeinsam';
import { useAbgabeBeiZeitende } from '@/partie/ui/Zeitende';
import { Zahleneingabe } from '@/ui/Zahleneingabe';
import { abstand } from '@/ui/tokens';

/** Zahl geheim eingeben (SPEC 6.1 Schritt 1). Auch im Stechen genutzt. */
export function SchaetzEingabe({
  einheit,
  onFertig,
}: {
  einheit: string;
  onFertig: (wert: number) => void;
}) {
  const kurz = useKurzerBildschirm();
  // Sehr knapp rückt „Fertig“ näher an die Tasten, damit der Knopf im Bild bleibt.
  const sehrEng = useSehrEng();
  const { t } = useTranslation();
  const [ziffern, setZiffern] = useState('');
  // Eine eingetippte Zahl zählt auch, wenn die Zeit abläuft (DECISIONS.md „Timer: genug Zeit und Eingetipptes zählt“).
  useAbgabeBeiZeitende(() => {
    if (ziffern === '') return false;
    onFertig(Number(ziffern));
    return true;
  });
  return (
    <View style={sehrEng ? styles.ganzEng : styles.ganz}>
      <Zahleneingabe
        wert={ziffern}
        onAendern={setZiffern}
        einheit={ohneTausenderpunkte(einheit) ? undefined : einheit}
        tausenderpunkte={!ohneTausenderpunkte(einheit)}
        kompakt={kurz}
        eng={sehrEng}
        testID="schaetzung-eingabe"
      />
      <Knopf
        titel={t('partie.fertig')}
        deaktiviert={ziffern === ''}
        onPress={() => onFertig(Number(ziffern))}
        testID="schaetzung-fertig"
      />
    </View>
  );
}

const styles = StyleSheet.create({ ganz: { gap: abstand.m }, ganzEng: { gap: abstand.xs + 2 } });

/** Hinweis unter der Frage: „Einheit: Meter“, bei Jahreszahlen „Antwort als Jahreszahl“. */
export function einheitHinweis(t: TFunction, einheit: string): string {
  return ohneTausenderpunkte(einheit)
    ? t('schaetzWette.einheitJahr')
    : t('schaetzWette.einheit', { einheit });
}
