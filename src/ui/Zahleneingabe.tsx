import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Schrift } from './Schrift';
import { SYMBOL_GEWICHT, symbol } from './symbole';
import { useTheme } from './theme';
import { abstand, kante, kraeftigerRand, radius, TIPPFLAECHE_MIN } from './tokens';
import { einheitZurZahl, formatiereZiffern, zifferAnhaengen, zifferLoeschen } from './zahlen';
import { Taste } from './Taste';

type Props = {
  /** Eingegebene Ziffern ohne Trennzeichen, z. B. „1234567“. */
  wert: string;
  onAendern: (wert: string) => void;
  /** Einheit neben der Zahl, z. B. „Stück“ (SPEC 6.1). */
  einheit?: string;
  maxStellen?: number;
  /** Tausenderpunkte anzeigen; bei Jahreszahlen aus (DECISIONS.md). */
  tausenderpunkte?: boolean;
  /** Flachere Tasten (noch 48 pt) für kleine Handys, damit nichts scrollt. */
  kompakt?: boolean;
  /**
   * Noch knapper, wenn der Bildschirm sonst nicht passt: kleinere Anzeige und engere Reihen. Die
   * Tasten bleiben 48 pt hoch.
   */
  eng?: boolean;
  testID?: string;
};

const TASTEN = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'loeschen'],
] as const;

/**
 * Eigene Zahlentastatur mit großer Anzeige. Tausenderpunkte erscheinen automatisch,
 * die Systemtastatur bleibt zu (SPEC 6.1).
 */
export function Zahleneingabe({
  wert,
  onAendern,
  einheit,
  maxStellen = 12,
  tausenderpunkte = true,
  kompakt = false,
  eng = false,
  testID,
}: Props) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const Loeschen = symbol.loeschen;
  const anzeigen = (ziffern: string) => (tausenderpunkte ? formatiereZiffern(ziffern) : ziffern);

  const tippen = (taste: string) => {
    onAendern(
      taste === 'loeschen' ? zifferLoeschen(wert) : zifferAnhaengen(wert, taste, maxStellen),
    );
  };

  return (
    <View testID={testID} style={[styles.ganz, eng && styles.ganzEng]}>
      <View
        accessible
        accessibilityLabel={t('zahleneingabe.anzeige', {
          zahl: wert === '' ? t('zahleneingabe.leer') : anzeigen(wert),
          einheit: einheit ? einheitZurZahl(Number(wert), einheit) : '',
        })}
        style={[
          styles.anzeige,
          (kompakt || eng) && styles.anzeigeKompakt,
          { borderColor: kraeftigerRand[modus], backgroundColor: farben.flaeche },
        ]}
      >
        <Schrift
          art="zahl"
          verkleinern={eng ? 0.75 : 1}
          gedaempft={wert === ''}
          numberOfLines={1}
          adjustsFontSizeToFit
          testID="zahleneingabe-wert"
        >
          {wert === '' ? '0' : anzeigen(wert)}
        </Schrift>
        {einheit ? <Schrift gedaempft>{einheitZurZahl(Number(wert), einheit)}</Schrift> : null}
      </View>

      {TASTEN.map((reihe, zeile) => (
        <View key={zeile} style={[styles.reihe, eng && styles.reiheEng]}>
          {reihe.map((taste, spalte) =>
            taste === '' ? (
              <View key={spalte} style={styles.taste} />
            ) : (
              <Taste
                key={spalte}
                accessibilityRole="button"
                accessibilityLabel={taste === 'loeschen' ? t('zahleneingabe.loeschen') : taste}
                onPress={() => tippen(taste)}
                style={({ pressed }) => [
                  styles.taste,
                  (kompakt || eng) && styles.tasteKompakt,
                  styles.flaeche,
                  {
                    backgroundColor: pressed ? farben.linien : farben.flaeche,
                    borderColor: farben.linien,
                  },
                ]}
              >
                {taste === 'loeschen' ? (
                  <Loeschen size={28} color={farben.text} weight={SYMBOL_GEWICHT} />
                ) : (
                  <Schrift art="ueberschrift" style={styles.ziffer}>
                    {taste}
                  </Schrift>
                )}
              </Taste>
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  ganz: {
    gap: abstand.s,
    alignSelf: 'stretch',
  },
  anzeige: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: abstand.s,
    borderWidth: 2.5,
    borderRadius: radius.kachel,
    paddingVertical: abstand.s,
    paddingHorizontal: abstand.m,
    marginBottom: abstand.s,
  },
  reihe: {
    flexDirection: 'row',
    gap: abstand.s,
  },
  taste: {
    flex: 1,
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    alignItems: 'center',
    justifyContent: 'center',
  },
  anzeigeKompakt: { paddingVertical: abstand.xs, marginBottom: 0 },
  ganzEng: { gap: abstand.xs + 2 },
  reiheEng: { gap: abstand.xs + 2 },
  tasteKompakt: { minHeight: TIPPFLAECHE_MIN },
  // Tasten wie echte Tasten: klare Fläche mit harter Unterkante.
  flaeche: {
    borderWidth: 2,
    borderBottomWidth: 2 + kante.kachel,
    borderRadius: radius.kachel - 4,
  },
  ziffer: {
    fontSize: 26,
    lineHeight: 32,
  },
});
