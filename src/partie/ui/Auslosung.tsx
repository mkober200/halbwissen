import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import type { SpielId } from '@/engine/typen';
import { MINISPIELE, SPIEL_IDS } from '@/games';
import { KARTEN, prinzipText } from '@/games/karten';
import { WALZE_KLACKS, WALZE_MS } from '@/partie/walzeTakt';
import { stoppeKlang, useKlang } from '@/ui/klang';
import { Schrift } from '@/ui/Schrift';
import { spielSymbol, SYMBOL_GEWICHT } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, kante, kraeftigerRand, radius } from '@/ui/tokens';
import { trenneName } from '@/ui/trennung';
import { useBewegungReduziert, useHaptik } from '@/ui/zugang';
import { Taste } from '@/ui/Taste';

export { WALZE_MS };
/** So lange bleibt das geloste Spiel stehen, bevor die Spielkarte kommt. */
export const WALZE_HALTEN_MS = 1100;
/** Mit „Bewegung reduzieren“: nur das geloste Spiel, kurz. */
export const WALZE_REDUZIERT_MS = 900;

const KACHEL_BREITE = 112;
const KACHEL_HOEHE = 104;
const KACHEL_ABSTAND = abstand.s;
/** So viele Zeichen passen sicher in eine Zeile der Kachel; längere Wörter werden getrennt. */
const KACHEL_ZEICHEN = 10;
const SCHRITT = KACHEL_BREITE + KACHEL_ABSTAND;

/**
 * Feste Reihenfolge der Kacheln für eine Runde: alle Spiele gemischt, mehrmals hintereinander,
 * das geloste Spiel am Ende. Nie zweimal dasselbe Spiel nebeneinander.
 */
export function walzenKacheln(
  ziel: SpielId,
  runde: number,
  aus: readonly SpielId[] = SPIEL_IDS,
): SpielId[] {
  // In der Lobby läuft nur durch, was dort auch gelost werden kann. Unter 3 Spielen wäre die
  // Walze kein Los mehr; dann laufen alle durch.
  const auswahl = aus.includes(ziel) ? [...aus] : [...aus, ziel];
  const alle = auswahl.length >= 3 ? auswahl : [...SPIEL_IDS];
  let s = (runde + 1) * 2654435761;
  const zufall = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
  const gemischt = () => {
    const liste = [...alle];
    for (let i = liste.length - 1; i > 0; i -= 1) {
      const j = Math.floor(zufall() * (i + 1));
      [liste[i], liste[j]] = [liste[j]!, liste[i]!];
    }
    return liste;
  };
  // Immer gleich lang, damit die Walze mit wenigen Spielen genauso schnell läuft und der
  // Klang (walze.wav, ein Klack pro Kachel) immer passt.
  const laenge = WALZE_KLACKS;
  const kacheln: SpielId[] = [];
  while (kacheln.length < laenge) {
    for (const id of gemischt()) {
      if (kacheln.length >= laenge) break;
      if (kacheln.at(-1) !== id) kacheln.push(id);
    }
  }
  // Ziel ans Ende; davor kein gleiches Spiel (dann wird die letzte Kachel getauscht, die Länge
  // bleibt), dahinter zwei weitere, damit rechts nichts leer ist.
  if (kacheln.at(-1) === ziel) {
    const vorletzte = kacheln.at(-2);
    kacheln[kacheln.length - 1] = alle.find((id) => id !== ziel && id !== vorletzte)!;
  }
  kacheln.push(ziel);
  const danach = alle.filter((id) => id !== ziel);
  kacheln.push(danach[runde % danach.length]!, danach[(runde + 3) % danach.length]!);
  return kacheln;
}

/**
 * Auslosung vor jeder Runde (DECISIONS.md „Auslosung als Walze“): Ein Balken mit allen
 * Minispielen läuft durch, wird immer langsamer und bleibt unter der Markierung auf dem
 * gelosten Spiel stehen. Bei jeder Kachel, die die Mitte passiert, klackt ein Chip (eine
 * durchgehende Datei, walze.wav, damit kein Klack verloren geht). Tippen überspringt und
 * schaltet den Klang sofort ab: Das geloste Spiel steht dann sofort da und bleibt kurz stehen,
 * ein zweites Tippen geht gleich weiter. Mit „Bewegung reduzieren“ steht das Spiel sofort da.
 */
export function Auslosung({
  ziel,
  runde,
  aus,
  fest = false,
  hinweis,
  anhalten = false,
  lobby = false,
  onFertig,
}: {
  ziel: SpielId;
  runde: number;
  /** Nur diese Spiele laufen durch (Lobby). Ohne Angabe alle. */
  aus?: readonly SpielId[];
  /**
   * Lobby, Mitspieler: Tippen überspringt nicht. So läuft die Walze auf allen Handys gleich,
   * und der Host bestimmt, wann es weitergeht.
   */
  fest?: boolean;
  /** Text unter der Walze statt „Tippen überspringt“ (Lobby, Host). */
  hinweis?: string;
  /** Lobby, Mitspieler: Der Host ist weiter; das Ergebnis noch kurz zeigen, dann `onFertig`. */
  anhalten?: boolean;
  /** In der Lobby gilt der allgemeine Satz der Spielkarte, am einen Handy ggf. ein eigener. */
  lobby?: boolean;
  onFertig: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { farben, modus } = useTheme();
  const reduziert = useBewegungReduziert();
  const klang = useKlang();
  const haptik = useHaptik();
  const kacheln = useMemo(() => walzenKacheln(ziel, runde, aus), [ziel, runde, aus]);
  const zielIndex = kacheln.length - 3;
  const [steht, setSteht] = useState(reduziert);
  const fertigRef = useRef(onFertig);
  useEffect(() => {
    fertigRef.current = onFertig;
  }, [onFertig]);

  // Der Lauf beginnt in der Mitte des Balkens (dort steht die Markierung), erste Kachel mittig.
  const startX = -KACHEL_BREITE / 2;
  const zielX = startX - zielIndex * SCHRITT;
  const x = useSharedValue(reduziert ? zielX : startX);
  const timer = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Das geloste Spiel steht schon (am Ende des Laufs, nach Antippen oder weil der Host weiter ist).
  const gehalten = useRef(reduziert);

  /**
   * Springt auf das geloste Spiel und lässt es kurz stehen, bevor es weitergeht (Lars 23.12.2026:
   * „dass sie dann eine Sekunde da steht, bevor man auf die nächste Seite geht“).
   */
  const stehenLassen = (sofortFertig = false) => {
    timer.current.forEach(clearTimeout);
    timer.current = [];
    if (sofortFertig) {
      fertigRef.current();
      return;
    }
    stoppeKlang('walze');
    cancelAnimation(x);
    x.value = zielX;
    if (!gehalten.current) {
      gehalten.current = true;
      setSteht(true);
      haptik('erfolg');
    }
    timer.current.push(setTimeout(() => fertigRef.current(), WALZE_HALTEN_MS));
  };

  useEffect(() => {
    if (reduziert) {
      timer.current.push(setTimeout(() => fertigRef.current(), WALZE_REDUZIERT_MS));
      return () => timer.current.forEach(clearTimeout);
    }
    x.value = withTiming(zielX, { duration: WALZE_MS, easing: Easing.out(Easing.quad) });
    // Ein Klack für jede Kachel, die die Markierung passiert, erst schnell, dann immer seltener:
    // alles in einer Datei, im selben Takt wie die Bewegung (walzeTakt.ts).
    klang('walze');
    timer.current.push(setTimeout(() => stehenLassen(), WALZE_MS));
    return () => {
      timer.current.forEach(clearTimeout);
      // Übersprungen oder weitergeschaltet (Lobby): kein Klack mehr danach.
      stoppeKlang('walze');
    };
    // Nur einmal pro Auslosung starten.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lobby: Der Host ist schon weiter. Wer die Walze noch laufen sieht, bekommt das Ergebnis
  // trotzdem kurz zu sehen.
  useEffect(() => {
    if (anhalten && !gehalten.current) stehenLassen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anhalten]);

  const laufStil = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const karte = KARTEN[ziel];

  return (
    <Taste
      style={styles.wurzel}
      onPress={() => {
        if (fest) return;
        // Erstes Tippen zeigt sofort das Ergebnis, ein zweites geht gleich weiter.
        stehenLassen(gehalten.current);
      }}
      accessibilityRole={fest ? 'text' : 'button'}
      accessibilityLabel={
        steht ? t('auslosung.gelost', { name: t(karte.name) }) : t('auslosung.titel')
      }
      accessibilityHint={fest ? undefined : t('auslosung.ueberspringen')}
      testID="auslosung"
    >
      <Schrift art="etikett" gedaempft style={styles.mittig}>
        {t('auslosung.runde', { nummer: runde + 1 })}
      </Schrift>
      <Schrift art="ueberschrift" style={styles.mittig}>
        {steht ? t(karte.name) : t('auslosung.titel')}
      </Schrift>
      <View
        style={[
          styles.balken,
          { backgroundColor: farben.flaeche, borderColor: kraeftigerRand[modus] },
        ]}
      >
        <Animated.View style={[styles.lauf, laufStil]}>
          {kacheln.map((id, i) => (
            <Kachel key={`${id}-${i}`} id={id} gewaehlt={steht && i === zielIndex} />
          ))}
        </Animated.View>
        <View pointerEvents="none" style={[styles.marke, styles.markeOben]}>
          <View style={[styles.dreieckUnten, { borderTopColor: farben.akzent }]} />
        </View>
        <View pointerEvents="none" style={[styles.marke, styles.markeUnten]}>
          <View style={[styles.dreieckOben, { borderBottomColor: farben.akzent }]} />
        </View>
      </View>
      <Schrift art="klein" gedaempft style={styles.mittig}>
        {steht
          ? prinzipText(t, (s) => i18n.exists(s), ziel, lobby)
          : fest
            ? ' '
            : (hinweis ?? t('auslosung.ueberspringen'))}
      </Schrift>
    </Taste>
  );
}

function Kachel({ id, gewaehlt }: { id: SpielId; gewaehlt: boolean }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const Symbol = spielSymbol[id];
  const farbe = farben.saeule[MINISPIELE[id].saeule];
  return (
    <View
      style={[
        styles.kachel,
        {
          backgroundColor: farben.hintergrund,
          borderColor: gewaehlt ? farben.akzent : farben.linien,
        },
        gewaehlt && styles.kachelGewaehlt,
      ]}
      testID={gewaehlt ? `auslosung-ziel-${id}` : undefined}
    >
      <View style={[styles.streifen, { backgroundColor: farbe }]} />
      <Symbol size={32} color={farbe} weight={SYMBOL_GEWICHT} />
      <Schrift art="klein" numberOfLines={2} style={styles.mittig}>
        {trenneName(t(KARTEN[id].name), KACHEL_ZEICHEN)}
      </Schrift>
    </View>
  );
}

const PFEIL = 10;

const styles = StyleSheet.create({
  wurzel: { flex: 1, justifyContent: 'center', gap: abstand.m },
  mittig: { textAlign: 'center' },
  balken: {
    height: KACHEL_HOEHE + 2 * abstand.m,
    borderRadius: radius.karte,
    borderWidth: 2.5,
    borderBottomWidth: 2.5 + kante.kachel,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  lauf: { flexDirection: 'row', gap: KACHEL_ABSTAND, position: 'absolute', left: '50%' },
  kachel: {
    width: KACHEL_BREITE,
    height: KACHEL_HOEHE,
    borderRadius: radius.kachel - 4,
    borderWidth: 2,
    borderBottomWidth: 2 + kante.kachel,
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.xs,
    paddingHorizontal: abstand.xs,
    overflow: 'hidden',
  },
  kachelGewaehlt: { borderWidth: 3, borderBottomWidth: 3 + kante.kachel },
  streifen: { position: 'absolute', top: 0, left: 0, right: 0, height: 6 },
  marke: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  markeOben: { top: 0 },
  markeUnten: { bottom: 0 },
  dreieckUnten: {
    width: 0,
    height: 0,
    borderLeftWidth: PFEIL,
    borderRightWidth: PFEIL,
    borderTopWidth: PFEIL,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  dreieckOben: {
    width: 0,
    height: 0,
    borderLeftWidth: PFEIL,
    borderRightWidth: PFEIL,
    borderBottomWidth: PFEIL,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
});
