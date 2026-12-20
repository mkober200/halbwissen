import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import type { Saeule } from '../engine/saeulen';
import { HalbChip } from './HalbChip';
import { SaeulenMuster } from './SaeulenMuster';
import { saeulenSymbol } from './symbole';
import { useTheme } from './theme';
import {
  abstand,
  harteKante,
  kante,
  kraeftigerRand,
  neutralFlaeche,
  radius,
  saeulenFlaeche,
  schriftfamilie,
  schriftgroesse,
  textAufFlaeche,
} from './tokens';
import { useFarbsehschwaeche } from './zugang';

type Props = {
  saeule: Saeule;
  breite: number;
};

/** Verhältnis einer echten Spielkarte (63 × 88 mm). */
export const KARTEN_VERHAELTNIS = 88 / 63;

/**
 * Eine Säule als Spielkarte (DECISIONS.md „Neues Design“): kräftige Fläche in der Säulenfarbe
 * mit Tintenrand und harter Unterkante, Symbol und Name in Weiß.
 */
export function SaeulenKarte({ saeule, breite }: Props) {
  const { t } = useTranslation();
  const { modus } = useTheme();
  const muster = useFarbsehschwaeche();
  const Symbol = saeulenSymbol[saeule];
  const hoehe = breite * KARTEN_VERHAELTNIS;
  const eck = Math.round(breite * 0.16);

  return (
    <View
      accessible
      accessibilityLabel={t('start.saeuleLabel', { name: t(`saeule.${saeule}`) })}
      testID={`saeule-${saeule}`}
      style={[
        styles.karte,
        {
          width: breite,
          height: hoehe,
          backgroundColor: saeulenFlaeche[saeule].basis,
          borderColor: harteKante[modus],
        },
      ]}
    >
      <View style={styles.eckeOben}>
        <Symbol size={eck} color={textAufFlaeche} weight="fill" />
      </View>
      <View style={styles.mitte}>
        <Symbol size={Math.round(breite * 0.5)} color={textAufFlaeche} weight="fill" />
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={[styles.name, { fontSize: Math.max(schriftgroesse.minimum, breite * 0.19) }]}
        >
          {t(`saeule.${saeule}`)}
        </Text>
      </View>
      {muster && (
        <View style={styles.muster}>
          <SaeulenMuster saeule={saeule} farbe={textAufFlaeche} hoehe={8} />
        </View>
      )}
    </View>
  );
}

/** Rückseite aller Säulenkarten: dunkel mit gestricheltem Rahmen und dem Logo-Chip (DECISIONS.md). */
export function KartenRueckseite({ breite }: { breite: number }) {
  const { modus } = useTheme();
  return (
    <View
      accessible={false}
      style={[
        styles.karte,
        {
          width: breite,
          height: breite * KARTEN_VERHAELTNIS,
          backgroundColor: neutralFlaeche.basis,
          borderColor: harteKante[modus],
        },
      ]}
    >
      <View style={styles.rahmen} />
      <View style={styles.mitte}>
        <HalbChip groesse={Math.round(breite * 0.5)} />
      </View>
    </View>
  );
}

const RAHMEN_ABSTAND = 6;
const RAND = 2.5;

const styles = StyleSheet.create({
  karte: {
    borderWidth: RAND,
    // Die dickere Unterkante ist der harte Schatten der Karte.
    borderBottomWidth: RAND + kante.kachel,
    borderRadius: radius.karte - 2,
  },
  rahmen: {
    position: 'absolute',
    top: RAHMEN_ABSTAND,
    left: RAHMEN_ABSTAND,
    right: RAHMEN_ABSTAND,
    bottom: RAHMEN_ABSTAND,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: kraeftigerRand.dunkel,
    borderRadius: radius.klein,
  },
  eckeOben: {
    position: 'absolute',
    top: RAHMEN_ABSTAND,
    left: RAHMEN_ABSTAND + 1,
  },
  mitte: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.xs,
    paddingHorizontal: abstand.xs,
  },
  muster: {
    position: 'absolute',
    left: RAHMEN_ABSTAND + abstand.xs,
    right: RAHMEN_ABSTAND + abstand.xs,
    bottom: RAHMEN_ABSTAND,
  },
  name: {
    fontFamily: schriftfamilie.titelExtra,
    color: textAufFlaeche,
  },
});
