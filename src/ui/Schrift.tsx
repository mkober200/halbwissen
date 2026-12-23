import { createContext, useContext } from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from './theme';
import { schriftfamilie, schriftgroesse, zeilenhoehe, ziffernTabellarisch } from './tokens';
import { useSchriftFaktor } from './zugang';

export type SchriftArt =
  | 'logo'
  | 'titel'
  | 'ueberschrift'
  | 'prinzip'
  | 'text'
  | 'textFett'
  | 'klein'
  | 'etikett'
  | 'knopf'
  | 'zahl';

type Art = { familie: string; groesse: number; zeile: number; extra?: TextStyle };

/** Schriftarten nach SPEC 16.3: Bricolage für Überschriften, Zahlen und Namen, Atkinson für Text. */
const ARTEN: Record<SchriftArt, Art> = {
  logo: {
    familie: schriftfamilie.titelExtra,
    groesse: schriftgroesse.logo,
    zeile: zeilenhoehe.titel,
  },
  titel: {
    familie: schriftfamilie.titelExtra,
    groesse: schriftgroesse.titel,
    zeile: zeilenhoehe.titel,
  },
  ueberschrift: {
    familie: schriftfamilie.titel,
    groesse: schriftgroesse.ueberschrift,
    zeile: zeilenhoehe.titel + 0.1,
  },
  prinzip: { familie: schriftfamilie.textFett, groesse: schriftgroesse.prinzip, zeile: 1.25 },
  text: { familie: schriftfamilie.text, groesse: schriftgroesse.text, zeile: zeilenhoehe.text },
  textFett: {
    familie: schriftfamilie.textFett,
    groesse: schriftgroesse.text,
    zeile: zeilenhoehe.text,
  },
  klein: { familie: schriftfamilie.text, groesse: schriftgroesse.minimum, zeile: zeilenhoehe.text },
  etikett: {
    familie: schriftfamilie.textFett,
    groesse: schriftgroesse.minimum,
    zeile: zeilenhoehe.text,
    extra: { letterSpacing: 1.2, textTransform: 'uppercase' },
  },
  knopf: {
    familie: schriftfamilie.titel,
    groesse: schriftgroesse.knopf,
    zeile: zeilenhoehe.titel + 0.1,
  },
  zahl: {
    familie: schriftfamilie.titelExtra,
    groesse: schriftgroesse.zahl,
    zeile: zeilenhoehe.titel,
    extra: ziffernTabellarisch,
  },
};

/**
 * Schriftfarbe für alles innerhalb einer Farbfläche (Kopfband, Sieger-Zeile in Gold): Dort gilt
 * nicht die Textfarbe des Modus, sondern die der Fläche. Auch gedämpfter Text nimmt sie, weil
 * Grau auf kräftigen Farben zu wenig Kontrast hat.
 */
const SchriftFarbe = createContext<string | null>(null);
export const SchriftFarbeProvider = SchriftFarbe.Provider;

type Props = TextProps & {
  art?: SchriftArt;
  /** Eigene Farbe; sonst Textfarbe des Modus. */
  farbe?: string;
  gedaempft?: boolean;
  mittig?: boolean;
  /** Macht die Schrift um diesen Faktor kleiner (z. B. damit ein langes Wort in die Zeile passt). */
  verkleinern?: number;
};

/**
 * Text im Design der App. Skaliert mit der Systemschriftgröße und zusätzlich
 * mit der Einstellung „Groß“ (SPEC 15.1, 16.3).
 */
export function Schrift({
  art = 'text',
  farbe,
  gedaempft,
  mittig,
  verkleinern = 1,
  style,
  ...rest
}: Props) {
  const { farben } = useTheme();
  const faktor = useSchriftFaktor();
  const aufFlaeche = useContext(SchriftFarbe);
  const { familie, groesse, zeile, extra } = ARTEN[art];
  const skaliert = groesse * faktor * verkleinern;

  return (
    <Text
      {...rest}
      style={[
        {
          fontFamily: familie,
          fontSize: skaliert,
          lineHeight: Math.round(skaliert * zeile),
          color: farbe ?? aufFlaeche ?? (gedaempft ? farben.textGedaempft : farben.text),
        },
        mittig && { textAlign: 'center' },
        extra,
        style,
      ]}
    />
  );
}
