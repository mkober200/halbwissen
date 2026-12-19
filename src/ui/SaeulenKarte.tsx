import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import type { Saeule } from '../engine/saeulen';
import { HalbChip } from './HalbChip';
import { SaeulenMuster } from './SaeulenMuster';
import { saeulenSymbol, SYMBOL_GEWICHT } from './symbole';
import { useTheme } from './theme';
import { abstand, markenChip, radius, schatten, schriftfamilie, schriftgroesse } from './tokens';
import { useFarbsehschwaeche } from './zugang';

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
  const muster = useFarbsehschwaeche();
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
      {muster && (
        <View style={styles.muster}>
          <SaeulenMuster saeule={saeule} farbe={farbe} hoehe={8} />
        </View>
      )}
    </View>
  );
}

/** Rückseite aller Säulenkarten: schwarz mit rotem Rahmen und dem Logo-Chip (DECISIONS.md). */
export function KartenRueckseite({ breite }: { breite: number }) {
  return (
    <View
      accessible={false}
      style={[
        styles.karte,
        schatten.karte,
        {
          width: breite,
          height: breite * KARTEN_VERHAELTNIS,
          backgroundColor: markenChip.schwarz,
          borderColor: markenChip.schwarz,
        },
      ]}
    >
      <View style={[styles.rahmen, { borderColor: markenChip.rot }]} />
      <View style={styles.mitte}>
        <HalbChip groesse={Math.round(breite * 0.56)} />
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
  muster: {
    position: 'absolute',
    left: RAHMEN_ABSTAND + abstand.xs,
    right: RAHMEN_ABSTAND + abstand.xs,
    bottom: RAHMEN_ABSTAND + abstand.xs,
  },
  name: {
    fontFamily: schriftfamilie.titel,
    fontSize: schriftgroesse.minimum,
  },
});
