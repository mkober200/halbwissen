import { useMemo } from 'react';
// Nur hier dürfen die Zeichnungen aus fertigem SVG-Text herkommen: Alle anderen Dateien nehmen
// `SvgZeichnung`, damit keine Form der Bibliothek an ihnen vorbei entsteht.
// eslint-disable-next-line no-restricted-imports
import { Path, type PathProps, SvgXml, type XmlProps } from 'react-native-svg';

import { formenAlsPfade, kreisPfad, rechteckPfad } from './formPfade';

type OhnePfad = Omit<PathProps, 'd'>;

/**
 * Ein Kreis. Gezeichnet wird er als Pfad, nicht als Kreis der Grafik-Bibliothek: Deren Kreis
 * lässt die App auf Android abstürzen, wenn er gezeichnet wird, bevor seine Maße angekommen sind
 * (DECISIONS.md „Zeichnungen: Formen nur noch als Pfad“).
 */
export function Kreis({ cx, cy, r, ...rest }: OhnePfad & { cx: number; cy: number; r: number }) {
  return <Path {...rest} d={kreisPfad(cx, cy, r)} />;
}

/** Ein Rechteck, auf Wunsch mit runden Ecken. Gezeichnet als Pfad, siehe `Kreis`. */
export function Rechteck({
  x = 0,
  y = 0,
  breite,
  hoehe,
  ecke = 0,
  ...rest
}: OhnePfad & { x?: number; y?: number; breite: number; hoehe: number; ecke?: number }) {
  return <Path {...rest} d={rechteckPfad(x, y, breite, hoehe, ecke)} />;
}

/**
 * Eine fertige Zeichnung aus SVG-Text (Figuren, Flaggen). Kreise, Ellipsen, Rechtecke und Linien
 * darin werden vorher in Pfade umgewandelt, siehe `Kreis`.
 */
export function SvgZeichnung({ xml, ...rest }: XmlProps) {
  const sicher = useMemo(() => (xml ? formenAlsPfade(xml) : xml), [xml]);
  return <SvgXml {...rest} xml={sicher} />;
}
