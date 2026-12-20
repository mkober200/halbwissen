import { useEffect, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { SAEULEN, type Saeule } from '../engine/saeulen';
import { KARTEN_VERHAELTNIS, KartenRueckseite, SaeulenKarte } from './SaeulenKarte';
import { abstand, bewegung, introZeit } from './tokens';
import { useBewegungReduziert } from './zugang';

/**
 * - `austeilen`: Karten fliegen offen in den Fächer.
 * - `austeilenUndAufdecken`: Karten kommen verdeckt und werden danach einzeln umgedreht (Intro).
 * - `stehend`: Der Fächer liegt schon da, ohne Animation.
 */
export type FaecherAblauf = 'austeilen' | 'austeilenUndAufdecken' | 'stehend';

type Props = {
  /** Verzögerung in ms, bevor die erste Karte ausgeteilt wird. */
  verzoegerung?: number;
  ablauf?: FaecherAblauf;
};

// Der Fächer wird nur im Intro animiert, darum läuft er im Tempo des Intros (DECISIONS.md).
// Austeilen und Umdrehen sind bewusst ruhig, damit man jede Karte einzeln sieht.
/** Abstand zwischen zwei ausgeteilten Karten. */
const AUSTEILEN = introZeit(240);
/** Dauer, bis eine ausgeteilte Karte liegt. */
const FLUG = introZeit(350);
/** Pause zwischen dem Austeilen der letzten Karte und dem ersten Umdrehen. */
const PAUSE_VOR_AUFDECKEN = introZeit(400);
/** Abstand zwischen zwei umgedrehten Karten. */
const ABSTAND_AUFDECKEN = introZeit(320);
/** Dauer des Umdrehens einer Karte. */
const UMDREHEN = introZeit(400);

/** Zeitpunkt in ms, zu dem der Fächer fertig ist. Das Intro richtet sich danach. */
export function faecherDauer(ablauf: FaecherAblauf, verzoegerung: number, anzahl: number): number {
  if (ablauf === 'stehend') return 0;
  const ausgeteilt = verzoegerung + (anzahl - 1) * AUSTEILEN + FLUG;
  if (ablauf === 'austeilen') return ausgeteilt;
  return ausgeteilt + PAUSE_VOR_AUFDECKEN + (anzahl - 1) * ABSTAND_AUFDECKEN + UMDREHEN;
}

const MAX_KARTENBREITE = 116;
const MIN_KARTENBREITE = 84;
/** Halbe Breite des längsten Säulennamens („Soziales“, 61 pt in Bricolage Bold 15 pt) plus Luft. */
const NAME_HALB = 34;
/** Mögliche Neigungen pro Platz vom Mittelpunkt, in Grad. Schmale Bildschirme bekommen einen flacheren Fächer. */
const NEIGUNGEN = [6, 3, 0] as const;

export type Faechermasse = { kartenbreite: number; abstandX: number; neigung: number };
type Lage = { x: number; y: number; drehung: number };

/**
 * Maße des Fächers für eine verfügbare Breite: Karten so groß wie möglich,
 * jeder Name bleibt neben der nächsten Karte lesbar, nichts ragt über die Breite hinaus.
 */
export function faecherMasse(breite: number, anzahl: number): Faechermasse {
  const kartenbreite = Math.min(MAX_KARTENBREITE, Math.max(MIN_KARTENBREITE, breite * 0.24));
  const minAbstand = kartenbreite / 2 + NAME_HALB;
  let masse: Faechermasse = { kartenbreite, abstandX: 0, neigung: 0 };
  for (const neigung of NEIGUNGEN) {
    const aussen = (((anzahl - 1) / 2) * neigung * Math.PI) / 180;
    const ausladung = kartenbreite * KARTEN_VERHAELTNIS * Math.sin(aussen);
    const abstandX = Math.min(
      kartenbreite * 0.92,
      (breite - kartenbreite - 2 * ausladung) / (anzahl - 1),
    );
    masse = { kartenbreite, abstandX, neigung };
    if (abstandX >= minAbstand) break;
  }
  return masse;
}

/** Lage einer Karte im Fächer, wie eine Hand voll Spielkarten. */
export function faecherLage(
  index: number,
  anzahl: number,
  abstandX: number,
  neigung: number,
): Lage {
  const versatz = index - (anzahl - 1) / 2;
  return {
    x: versatz * abstandX,
    y: versatz * versatz * (neigung > 0 ? 4 : 0),
    drehung: versatz * neigung,
  };
}

/**
 * Die vier Säulen als Spielkarten, die aus der Mitte zu einem Fächer ausgeteilt werden.
 * Mit „Bewegung reduzieren“ werden sie nur eingeblendet (SPEC 16.5).
 */
export function Kartenfaecher({ verzoegerung = 0, ablauf = 'austeilen' }: Props) {
  const [breite, setBreite] = useState(0);
  const reduziert = useBewegungReduziert();
  // Mit „Bewegung reduzieren“ ist das Intro zu kurz zum Umdrehen (etwa 1,5 s): Die Karten
  // blenden gemeinsam und gleich offen ein.
  const aufdecken = ablauf === 'austeilenUndAufdecken' && !reduziert;
  const { kartenbreite, abstandX, neigung } = faecherMasse(breite, SAEULEN.length);
  const kartenhoehe = kartenbreite * KARTEN_VERHAELTNIS;

  return (
    <View
      testID="kartenfaecher"
      style={[styles.flaeche, { height: kartenhoehe + abstand.xl }]}
      onLayout={(e: LayoutChangeEvent) => setBreite(e.nativeEvent.layout.width)}
    >
      {breite > 0 &&
        SAEULEN.map((saeule, index) => (
          <AusgeteilteKarte
            key={saeule}
            saeule={saeule}
            lage={faecherLage(index, SAEULEN.length, abstandX, neigung)}
            kartenbreite={kartenbreite}
            links={(breite - kartenbreite) / 2}
            verzoegerung={verzoegerung + (reduziert ? 0 : index * AUSTEILEN)}
            aufdeckenNach={
              aufdecken
                ? verzoegerung +
                  (SAEULEN.length - 1) * AUSTEILEN +
                  FLUG +
                  PAUSE_VOR_AUFDECKEN +
                  index * ABSTAND_AUFDECKEN
                : null
            }
            stehend={ablauf === 'stehend'}
          />
        ))}
    </View>
  );
}

type KartenProps = {
  saeule: Saeule;
  lage: Lage;
  kartenbreite: number;
  links: number;
  verzoegerung: number;
  /** Zeitpunkt in ms, zu dem die verdeckte Karte umgedreht wird. `null`: kommt offen. */
  aufdeckenNach: number | null;
  stehend: boolean;
};

function AusgeteilteKarte({
  saeule,
  lage,
  kartenbreite,
  links,
  verzoegerung,
  aufdeckenNach,
  stehend,
}: KartenProps) {
  const reduziert = useBewegungReduziert();
  const fortschritt = useSharedValue(reduziert || stehend ? 1 : 0);
  const sichtbar = useSharedValue(stehend ? 1 : 0);
  // 0 = Rückseite oben, 1 = Vorderseite oben
  const seite = useSharedValue(aufdeckenNach === null || stehend ? 1 : 0);

  useEffect(() => {
    if (stehend) return;
    sichtbar.set(
      withDelay(verzoegerung, withTiming(1, { duration: reduziert ? bewegung.lang : FLUG / 2 })),
    );
    if (!reduziert) {
      fortschritt.set(
        withDelay(
          verzoegerung,
          withTiming(1, { duration: FLUG, easing: Easing.out(Easing.cubic) }),
        ),
      );
    }
    if (aufdeckenNach !== null) {
      seite.set(
        withDelay(
          aufdeckenNach,
          withTiming(1, { duration: UMDREHEN, easing: Easing.inOut(Easing.quad) }),
        ),
      );
    }
  }, [fortschritt, sichtbar, seite, reduziert, verzoegerung, aufdeckenNach, stehend]);

  const stil = useKartenStil(fortschritt, sichtbar, lage);
  // Umdrehen wie eine Spielkarte: Die Karte wird schmal, kippt auf die andere Seite und wird
  // wieder breit. Flach über die Breite statt mit 3D-Perspektive, denn die wirkte auf manchen
  // Geräten falsch (wie beim Logo-Chip). Dabei hebt sie sich etwas an.
  const wende = useAnimatedStyle(() => {
    const winkel = seite.value * Math.PI;
    return {
      transform: [
        { translateY: -10 * Math.sin(winkel) },
        { scale: 1 + 0.08 * Math.sin(winkel) },
        { scaleX: Math.max(0.02, Math.abs(Math.cos(winkel))) },
      ],
    };
  });
  const vorne = useAnimatedStyle(() => ({ opacity: seite.value < 0.5 ? 0 : 1 }));
  const hinten = useAnimatedStyle(() => ({ opacity: seite.value < 0.5 ? 1 : 0 }));

  return (
    <Animated.View style={[styles.karte, { left: links }, stil]}>
      <Animated.View style={wende}>
        <Animated.View style={vorne}>
          <SaeulenKarte saeule={saeule} breite={kartenbreite} />
        </Animated.View>
        {aufdeckenNach !== null && (
          <Animated.View style={[styles.rueckseite, hinten]} pointerEvents="none">
            <KartenRueckseite breite={kartenbreite} />
          </Animated.View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

function useKartenStil(
  fortschritt: SharedValue<number>,
  sichtbar: SharedValue<number>,
  lage: Lage,
) {
  return useAnimatedStyle(() => ({
    opacity: sichtbar.value,
    transform: [
      { translateX: interpolate(fortschritt.value, [0, 1], [0, lage.x]) },
      { translateY: interpolate(fortschritt.value, [0, 1], [48, lage.y]) },
      { rotate: `${interpolate(fortschritt.value, [0, 1], [0, lage.drehung])}deg` },
    ],
  }));
}

const styles = StyleSheet.create({
  flaeche: {
    // Der Fächer darf in den Seitenrand ragen, aber nicht bis an die Bildschirmkante.
    alignSelf: 'stretch',
    marginHorizontal: -abstand.m,
  },
  karte: {
    position: 'absolute',
    top: abstand.s,
    transformOrigin: 'center bottom',
  },
  rueckseite: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
