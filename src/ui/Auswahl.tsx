import { StyleSheet, View } from 'react-native';

import { Schrift } from './Schrift';
import { SYMBOL_GEWICHT, symbol } from './symbole';
import { useTheme } from './theme';
import { abstand, gewaehltFlaeche, kante, radius, textAufFlaeche, TIPPFLAECHE_MIN } from './tokens';
import { Taste } from './Taste';

/** `zusatz`: kleine graue Zeile unter dem Titel, z. B. „ca. 20 Min.“ bei der Länge. */
export type Option<W extends string> = { wert: W; titel: string; zusatz?: string };

type Props<W extends string> = {
  optionen: readonly Option<W>[];
  wert: W;
  onWahl: (wert: W) => void;
  /** Wird vom Screenreader als Name der Gruppe vorgelesen. */
  beschriftung: string;
  /** Alle Möglichkeiten in einer Reihe, ohne Mindestbreite (z. B. die fünf Einsätze). */
  kompakt?: boolean;
  testID?: string;
};

/**
 * Eine von wenigen Möglichkeiten wählen, z. B. „Ja“ oder „Nein“: einzelne Tasten mit harter
 * Unterkante, die gewählte mit rotem Rand und Haken (DECISIONS.md „Spielbildschirme im neuen Design“).
 */
export function Auswahl<W extends string>({
  optionen,
  wert,
  onWahl,
  beschriftung,
  kompakt = false,
  testID,
}: Props<W>) {
  const { farben, modus } = useTheme();
  const Haken = symbol.haken;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={beschriftung}
      testID={testID}
      style={[styles.gruppe, kompakt && styles.gruppeKompakt]}
    >
      {optionen.map((option) => {
        const gewaehlt = option.wert === wert;
        return (
          <Taste
            key={option.wert}
            accessibilityRole="radio"
            accessibilityState={{ checked: gewaehlt }}
            accessibilityLabel={option.zusatz ? `${option.titel}, ${option.zusatz}` : option.titel}
            onPress={() => onWahl(option.wert)}
            style={[
              styles.option,
              kompakt && styles.kompakt,
              gewaehlt
                ? { borderColor: farben.akzent, backgroundColor: gewaehltFlaeche[modus] }
                : { borderColor: farben.linien, backgroundColor: farben.flaeche },
            ]}
          >
            {/* Ein einzelnes Wort bricht bei großer Schrift nie mitten durch („Gemütli/ch“, 10b),
                sondern wird etwas kleiner. */}
            <Schrift
              art="textFett"
              mittig
              numberOfLines={/\s/.test(option.titel) ? undefined : 1}
              adjustsFontSizeToFit={!/\s/.test(option.titel)}
            >
              {option.titel}
            </Schrift>
            {option.zusatz ? (
              <Schrift
                art="klein"
                gedaempft
                mittig
                testID={testID && `${testID}-${option.wert}-zusatz`}
              >
                {option.zusatz}
              </Schrift>
            ) : null}
            {gewaehlt ? (
              <View style={[styles.haken, { backgroundColor: farben.akzent }]}>
                <Haken size={12} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
              </View>
            ) : null}
          </Taste>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  gruppe: { flexDirection: 'row', flexWrap: 'wrap', gap: abstand.s },
  gruppeKompakt: { gap: abstand.xs },
  kompakt: { minWidth: 0, paddingHorizontal: abstand.xs },
  haken: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  option: {
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 88,
    minHeight: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: abstand.s,
    paddingVertical: abstand.xs,
    borderWidth: 2,
    borderBottomWidth: 2 + kante.kachel,
    borderRadius: radius.kachel - 4,
  },
});
