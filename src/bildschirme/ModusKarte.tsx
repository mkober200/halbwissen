import type { Icon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Karte } from '@/ui/Karte';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';

type Props = {
  titel: string;
  text: string;
  symbol: Icon;
  /** Ohne onPress ist der Modus noch nicht gebaut und trägt das Schild „Bald“. */
  onPress?: () => void;
  testID?: string;
};

/** Eine wählbare Karte auf „Modus wählen“ (SPEC 4.1, 16.8). */
export function ModusKarte({ titel, text, symbol: Symbol, onPress, testID }: Props) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const verfuegbar = onPress !== undefined;

  return (
    <Pressable
      onPress={onPress}
      disabled={!verfuegbar}
      accessibilityRole="button"
      accessibilityState={{ disabled: !verfuegbar }}
      accessibilityLabel={verfuegbar ? titel : t('modus.baldBeschriftung', { name: titel })}
      accessibilityHint={text}
      testID={testID}
      style={({ pressed }) => pressed && styles.gedrueckt}
    >
      <Karte style={styles.karte}>
        <View style={[styles.symbol, { borderColor: farben.text }]}>
          <Symbol size={28} color={farben.text} weight={SYMBOL_GEWICHT} />
        </View>
        <View style={styles.texte}>
          <View style={styles.kopf}>
            <Schrift art="ueberschrift">{titel}</Schrift>
            {!verfuegbar && (
              <View style={[styles.schild, { borderColor: farben.textGedaempft }]}>
                <Schrift art="etikett" gedaempft>
                  {t('modus.bald')}
                </Schrift>
              </View>
            )}
          </View>
          <Schrift gedaempft>{text}</Schrift>
        </View>
      </Karte>
    </Pressable>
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
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    borderRadius: TIPPFLAECHE_MIN / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texte: { flex: 1, gap: abstand.xs },
  kopf: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: abstand.s,
  },
  schild: {
    borderWidth: 1,
    borderRadius: radius.klein,
    paddingHorizontal: abstand.s,
  },
  gedrueckt: { opacity: 0.85 },
});
