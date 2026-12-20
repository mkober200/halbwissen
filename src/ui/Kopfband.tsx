import { createContext, type ReactNode, useContext, useLayoutEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { SchriftFarbeProvider } from './Schrift';
import { abstand, akzentFlaeche, type Flaechenfarbe, textAufFlaeche } from './tokens';

/** Höhe des Bogens, mit dem jede Farbfläche unten endet. */
export const BOGEN = 28;
/** Breiter als das wird der Inhalt nie (wie in `Bildschirm`). */
export const INHALT_MAX = 560;

/** Die Farbe des Kopfbands, damit Bausteine im Inhalt es fortsetzen können. */
const BandFarbe = createContext<Flaechenfarbe>(akzentFlaeche);
export const BandFarbeProvider = BandFarbe.Provider;
export function useBandFarbe(): Flaechenfarbe {
  return useContext(BandFarbe);
}

/** So viel Platz lässt der Inhalt unter dem Kopfband frei: der Bogen und etwas Luft. */
export const BAND_ABSTAND = BOGEN + abstand.xs;
/** Kleine Handys (unter 720 pt Höhe): flacherer Bogen, damit im Spiel nichts scrollt. */
const BOGEN_KURZ = 14;

/** Tiefe des Bogens und freier Platz darunter, passend zur Höhe des Bildschirms. */
export function useBandMasse(): { bogen: number; abstand: number } {
  const kurz = useWindowDimensions().height < 720;
  return kurz
    ? { bogen: BOGEN_KURZ, abstand: BOGEN_KURZ + abstand.xs }
    : { bogen: BOGEN, abstand: BAND_ABSTAND };
}

const BandVoll = createContext<(an: boolean) => void>(() => undefined);
export const BandVollProvider = BandVoll.Provider;
/**
 * Färbt den ganzen Bildschirm in der Bandfarbe, solange der Baustein zu sehen ist: für den
 * Weitergabe-Screen, der wie eine einzige Farbfläche wirkt. Ohne Rahmen darum passiert nichts.
 */
export function useBandVoll(): void {
  const setze = useContext(BandVoll);
  useLayoutEffect(() => {
    setze(true);
    return () => setze(false);
  }, [setze]);
}

/** Der Bogen unter einer Farbfläche: in der Mitte am tiefsten. */
export function Bandbogen({
  farbe,
  breite,
  tiefe = BOGEN,
}: {
  farbe: string;
  breite: number;
  /** So weit hängt der Bogen in der Mitte durch. */
  tiefe?: number;
}) {
  return (
    <Svg width={breite} height={tiefe} style={styles.bogen}>
      <Path d={`M0 0H${breite}Q${breite / 2} ${tiefe * 2} 0 0Z`} fill={farbe} />
    </Svg>
  );
}

/** Gestrichelte Chip-Ringe als leises Muster auf der Farbfläche (wie der Rand eines Pokerchips). */
export function Muster({ farbe, breite, hoehe }: { farbe: string; breite: number; hoehe: number }) {
  const ringe = [
    [-6, 0.42, 34],
    [breite - 30, 0.2, 26],
    [breite + 4, 0.86, 44],
  ] as const;
  return (
    <Svg width={breite} height={hoehe} style={StyleSheet.absoluteFill} pointerEvents="none">
      {ringe.map(([x, y, r], i) => (
        <Circle
          key={i}
          cx={x}
          cy={y * hoehe}
          r={r}
          fill="none"
          stroke={farbe}
          strokeWidth={r * 0.38}
          strokeDasharray={`${r * 0.55} ${r * 0.38}`}
          opacity={0.55}
        />
      ))}
    </Svg>
  );
}

type KopfbandProps = {
  farbe: Flaechenfarbe;
  children?: ReactNode;
  /** Unten mit Bogen abschließen. Ohne Bogen setzt der Inhalt die Fläche mit `BandFuss` fort. */
  bogen?: boolean;
  /** Chip-Ringe als Muster. */
  muster?: boolean;
  testID?: string;
};

/**
 * Die kräftige Farbfläche oben auf dem Bildschirm (DECISIONS.md „Neues Design“). Sie reicht bis
 * unter die Statusleiste und zeigt sofort, wo man ist: Signalrot am Start, die Säulenfarbe im
 * Spiel. Schrift und Symbole darauf sind hell (`textAufFlaeche`).
 */
export function Kopfband({ farbe, children, bogen = true, muster = false, testID }: KopfbandProps) {
  const oben = useSafeAreaInsets().top;
  const { width } = useWindowDimensions();
  return (
    <View testID={testID} style={styles.band}>
      <View style={[styles.flaeche, { backgroundColor: farbe.basis, paddingTop: oben }]}>
        {muster ? <MusterFlaeche farbe={farbe.kante} breite={width} /> : null}
        <View style={styles.inhalt}>
          <SchriftFarbeProvider value={textAufFlaeche}>{children}</SchriftFarbeProvider>
        </View>
      </View>
      {bogen ? <Bandbogen farbe={farbe.basis} breite={width} /> : null}
    </View>
  );
}

/** Das Muster füllt die ganze Fläche; die Höhe kommt aus dem Layout. */
function MusterFlaeche({ farbe, breite }: { farbe: string; breite: number }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Muster farbe={farbe} breite={breite} hoehe={220} />
    </View>
  );
}

type FussProps = {
  children?: ReactNode;
  /** Eigene Farbe statt der des Kopfbands, z. B. auf der Spielkarte. */
  farbe?: Flaechenfarbe;
  /** Seitlicher Innenabstand des umgebenden Inhalts, den die Fläche überbrückt. */
  einzug?: number;
  /** Abstand nach oben, den die Fläche überbrückt: der freie Platz unter dem Kopfband. */
  hoch?: number;
  testID?: string;
};

/**
 * Setzt das Kopfband im Inhalt fort und schließt es mit dem Bogen ab: für „Lars ist dran“,
 * die richtige Antwort oder den Namen auf dem Weitergabe-Screen. Reicht über die volle Breite.
 */
export function BandFuss({ children, einzug = abstand.m, hoch, farbe: eigene, testID }: FussProps) {
  const band = useBandFarbe();
  const masse = useBandMasse();
  const farbe = eigene ?? band;
  const { width } = useWindowDimensions();
  const rand = einzug + Math.max(0, (width - INHALT_MAX) / 2);
  return (
    <View testID={testID} style={{ marginHorizontal: -rand, marginTop: -(hoch ?? masse.abstand) }}>
      <View style={[styles.fuss, { backgroundColor: farbe.basis, paddingHorizontal: rand }]}>
        <SchriftFarbeProvider value={textAufFlaeche}>{children}</SchriftFarbeProvider>
      </View>
      <Bandbogen farbe={farbe.basis} breite={width} tiefe={masse.bogen} />
    </View>
  );
}

const styles = StyleSheet.create({
  band: { zIndex: 1 },
  flaeche: { overflow: 'hidden' },
  inhalt: { width: '100%', maxWidth: INHALT_MAX, alignSelf: 'center' },
  // Ein Pixel Überlappung, damit zwischen Fläche und Bogen nie eine Haarlinie blitzt.
  bogen: { marginTop: -1 },
  fuss: { paddingBottom: abstand.xs },
});
