import type { Icon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Karte } from '@/ui/Karte';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, symbol as symbole } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  akzentFlaeche,
  type Flaechenfarbe,
  kraeftigerRand,
  neutralFlaeche,
  textAufFlaeche,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { Taste } from '@/ui/Taste';

type Props = {
  titel: string;
  text: string;
  symbol: Icon;
  /** Ohne onPress ist der Modus noch nicht gebaut und trägt das Schild „Bald“. */
  onPress?: () => void;
  /** Eigene Farbe des Symbolfelds (z. B. Gold für die Vollversion); sonst Rot. */
  feld?: Flaechenfarbe;
  symbolFarbe?: string;
  testID?: string;
};

/** Eine wählbare Karte auf „Modus wählen“ (SPEC 4.1, 16.8). */
export function ModusKarte({
  titel,
  text,
  symbol: Symbol,
  onPress,
  feld: eigenesFeld,
  symbolFarbe = textAufFlaeche,
  testID,
}: Props) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const verfuegbar = onPress !== undefined;
  const Weiter = symbole.weiter;
  const feld = verfuegbar ? (eigenesFeld ?? akzentFlaeche) : neutralFlaeche;

  return (
    <Taste
      onPress={onPress}
      // Erst beim Loslassen und nur mit echtem Tipp: Wer über die Karten wischt, öffnet nichts
      // (Lars 23.12.2026, DECISIONS.md „Auswahl nur mit echtem Tipp“).
      auswahl
      disabled={!verfuegbar}
      accessibilityRole="button"
      accessibilityState={{ disabled: !verfuegbar }}
      accessibilityLabel={verfuegbar ? titel : t('modus.baldBeschriftung', { name: titel })}
      accessibilityHint={text}
      testID={testID}
      style={({ pressed }) => pressed && styles.gedrueckt}
    >
      <Karte style={[styles.karte, verfuegbar && { borderColor: kraeftigerRand[modus] }]}>
        <View
          style={[
            styles.symbol,
            { backgroundColor: feld.basis, borderBottomColor: feld.kante },
            !verfuegbar && styles.blass,
          ]}
        >
          <Symbol size={28} color={symbolFarbe} weight={SYMBOL_GEWICHT} />
        </View>
        <View style={styles.texte}>
          <View style={styles.kopf}>
            <Schrift art="ueberschrift">{titel}</Schrift>
            {!verfuegbar && (
              <View style={[styles.schild, { backgroundColor: farben.linien }]}>
                <Schrift art="etikett" gedaempft>
                  {t('modus.bald')}
                </Schrift>
              </View>
            )}
          </View>
          <Schrift gedaempft>{text}</Schrift>
        </View>
        {verfuegbar ? (
          <View style={styles.pfeil}>
            <Weiter size={24} color={farben.text} weight={SYMBOL_GEWICHT} />
          </View>
        ) : null}
      </Karte>
    </Taste>
  );
}

const styles = StyleSheet.create({
  karte: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: abstand.m,
    minHeight: TIPPFLAECHE_MIN,
  },
  symbol: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blass: { opacity: 0.45 },
  pfeil: { alignSelf: 'center' },
  texte: { flex: 1, gap: abstand.xs },
  kopf: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: abstand.s,
  },
  schild: {
    borderRadius: 12,
    paddingHorizontal: abstand.s,
    paddingVertical: 1,
  },
  gedrueckt: { opacity: 0.85 },
});
