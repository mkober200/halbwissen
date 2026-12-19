import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import type { Saeule } from '../engine/saeulen';
import { saeulenSymbol, SYMBOL_GEWICHT } from './saeulenSymbole';
import { useTheme } from './theme';
import { abstand, radius, schatten, schriftfamilie, schriftgroesse } from './tokens';

type Props = {
  saeule: Saeule;
  breite: number;
};

/** Verhältnis einer echten Spielkarte (63 × 88 mm). */
export const KARTEN_VERHAELTNIS = 88 / 63;

/**
 * Eine Säule als Spielkarte (SPEC 16.1): Papierfläche mit leichtem Schatten,
 * gedruckter Rahmen und Eck-Symbol in der Säulenfarbe, Name in Tinte.
 */
export function SaeulenKarte({ saeule, breite }: Props) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const Symbol = saeulenSymbol[saeule];
  const farbe = farben.saeule[saeule];
  const hoehe = breite * KARTEN_VERHAELTNIS;
  const eck = Math.round(breite * 0.16);

  return (
    <View
      accessible
      accessibilityLabel={t('start.saeuleLabel', { name: t(`saeule.${saeule}`) })}
      testID={`saeule-${saeule}`}
      style={[
        styles.karte,
        schatten.karte,
        {
          width: breite,
          height: hoehe,
          backgroundColor: farben.flaeche,
          borderColor: farben.linien,
        },
      ]}
    >
      <View style={[styles.rahmen, { borderColor: farbe }]} />
      <View style={styles.eckeOben}>
        <Symbol size={eck} color={farbe} weight={SYMBOL_GEWICHT} />
      </View>
      <View style={styles.mitte}>
        <Symbol size={Math.round(breite * 0.42)} color={farbe} weight={SYMBOL_GEWICHT} />
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={[styles.name, { color: farben.text }]}
        >
          {t(`saeule.${saeule}`)}
        </Text>
      </View>
    </View>
  );
}

const RAHMEN_ABSTAND = 6;

const styles = StyleSheet.create({
  karte: {
    borderWidth: 1,
    borderRadius: radius.karte - 4,
  },
  rahmen: {
    position: 'absolute',
    top: RAHMEN_ABSTAND,
    left: RAHMEN_ABSTAND,
    right: RAHMEN_ABSTAND,
    bottom: RAHMEN_ABSTAND,
    borderWidth: 2,
    borderRadius: radius.klein,
  },
  eckeOben: {
    position: 'absolute',
    top: RAHMEN_ABSTAND + abstand.xs,
    left: RAHMEN_ABSTAND + abstand.xs,
  },
  mitte: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.xs,
    paddingHorizontal: RAHMEN_ABSTAND + abstand.xs,
  },
  name: {
    fontFamily: schriftfamilie.titel,
    fontSize: schriftgroesse.minimum,
  },
});
