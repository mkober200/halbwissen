import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, PanResponder, StyleSheet, View } from 'react-native';

import { useScrollSperre } from './Scrollflaeche';
import { useTheme } from './theme';
import { formatiereZahl } from './zahlen';
import { useKlang } from './klang';
import { abstand, goldFlaeche, kraeftigerRand, TIPPFLAECHE_MIN } from './tokens';
import { NUR_DAS_SPIEL_ZIEHT } from './webBeruehrung';
import { useHaptik } from './zugang';

/** Mindestabstand zwischen zwei Klicks beim Ziehen. */
export const TICK_ABSTAND_MS = 35;

/** Schrittweite des Reglers: grob genug für den Daumen, fein genug bei wenigen Chips. */
export function reglerSchritt(max: number): number {
  return max >= 1000 ? 10 : 1;
}

/** Wert aus der Position auf der Spur, gerundet auf die Schrittweite (0 bis max). */
export function wertAusPosition(
  x: number,
  breite: number,
  max: number,
  schritt = reglerSchritt(max),
): number {
  if (breite <= 0 || max <= 0) return 0;
  const anteil = Math.min(1, Math.max(0, x / breite));
  const wert = Math.round((anteil * max) / schritt) * schritt;
  return Math.min(max, wert);
}

/**
 * Schieberegler für einen Einsatz: im Finale 0 bis zum ganzen Chipstand (SPEC 7), beim Wetten
 * 0 bis 500 in Zehnerschritten (DECISIONS.md).
 */
export function EinsatzRegler({
  wert,
  max,
  onAendern,
  schritt: festerSchritt,
  beschriftung,
  testID = 'einsatz-regler',
}: {
  wert: number;
  max: number;
  onAendern: (wert: number) => void;
  /** Feste Schrittweite; ohne Angabe 1 bzw. 10 ab 1.000 Chips. */
  schritt?: number;
  /** Vorgelesener Name des Reglers; ohne Angabe der des Finales. */
  beschriftung?: string;
  testID?: string;
}) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const [breite, setBreite] = useState(0);
  // Die Gesten-Handler entstehen einmal und lesen die aktuellen Werte aus `stand`. `startX` ist,
  // wo der Finger aufgesetzt hat: Beim Ziehen zählt nur der Weg seitdem. So springt der Wert
  // nicht, wenn der Finger über den Griff oder aus dem Regler rutscht.
  const klang = useKlang();
  const haptik = useHaptik();
  const sperre = useScrollSperre();
  // Bei jedem neuen Wert ein leises Klicken und ein ganz leichtes Ticken (Wunsch des Nutzers),
  // höchstens alle 35 ms, damit schnelles Ziehen nicht rattert.
  const rueckmeldung = (neu: number) => {
    const s = stand.current;
    if (neu === s.letzter) return;
    s.letzter = neu;
    const jetzt = Date.now();
    if (jetzt - s.zuletztGeklickt < TICK_ABSTAND_MS) return;
    s.zuletztGeklickt = jetzt;
    s.klang('tick');
    s.haptik('auswahl');
  };
  const stand = useRef({
    breite,
    max,
    onAendern,
    festerSchritt,
    startX: 0,
    letzter: wert,
    zuletztGeklickt: 0,
    klang,
    haptik,
    sperre,
  });
  useEffect(() => {
    Object.assign(stand.current, { breite, max, onAendern, festerSchritt, klang, haptik, sperre });
  });
  // Der Ref wird nur in den Gesten-Handlern gelesen, nie beim Zeichnen.
  // eslint-disable-next-line react-hooks/refs
  const [handler] = useState(() => {
    const setze = (x: number) => {
      const s = stand.current;
      const neu = wertAusPosition(x, s.breite, s.max, s.festerSchritt);
      rueckmeldung(neu);
      s.onAendern(neu);
    };
    return PanResponder.create({
      // Der Regler gewinnt gegen umgebende Flächen (Scrollen, Antippen), sobald er berührt wird.
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderGrant: (e) => {
        stand.current.sperre(true);
        stand.current.startX = e.nativeEvent.locationX;
        setze(stand.current.startX);
      },
      onPanResponderMove: (_, g) => setze(stand.current.startX + g.dx),
      onPanResponderRelease: () => stand.current.sperre(false),
      onPanResponderTerminate: () => stand.current.sperre(false),
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
    }).panHandlers;
  });

  const anteil = max > 0 ? wert / max : 0;
  const schritt = festerSchritt ?? Math.max(reglerSchritt(max), Math.round(max / 20));

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={beschriftung ?? t('finale.regler')}
      accessibilityValue={{
        min: 0,
        max,
        now: wert,
        text: t('chips.betrag', { betrag: formatiereZahl(wert) }),
      }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        const neu = e.nativeEvent.actionName === 'increment' ? wert + schritt : wert - schritt;
        const begrenzt = Math.min(max, Math.max(0, neu));
        rueckmeldung(begrenzt);
        onAendern(begrenzt);
      }}
      onLayout={(e: LayoutChangeEvent) => {
        setBreite(e.nativeEvent.layout.width);
      }}
      style={[styles.flaeche, NUR_DAS_SPIEL_ZIEHT]}
      testID={testID}
      {...handler}
    >
      <View
        pointerEvents="none"
        style={[
          styles.spur,
          { backgroundColor: farben.flaeche, borderColor: kraeftigerRand[modus] },
        ]}
      >
        <View style={[styles.voll, { width: `${anteil * 100}%`, backgroundColor: farben.chips }]} />
      </View>
      {/* Der Griff ist ein Chip: Gold mit Tintenrand und gestricheltem Innenring. */}
      <View
        pointerEvents="none"
        style={[
          styles.griff,
          {
            left: anteil * breite - GRIFF / 2,
            backgroundColor: goldFlaeche.basis,
            borderColor: kraeftigerRand[modus],
            borderBottomColor: kraeftigerRand[modus],
          },
        ]}
      >
        <View style={[styles.ring, { borderColor: goldFlaeche.kante }]} />
      </View>
    </View>
  );
}

/** Großer Griff und hohe Tippfläche, damit der Daumen den Regler leicht trifft und zieht. */
const GRIFF = 44;

const styles = StyleSheet.create({
  flaeche: {
    height: TIPPFLAECHE_MIN + abstand.m,
    justifyContent: 'center',
    marginHorizontal: GRIFF / 2,
  },
  spur: { height: 16, borderRadius: 8, borderWidth: 2.5, overflow: 'hidden' },
  voll: { height: '100%' },
  griff: {
    position: 'absolute',
    width: GRIFF,
    height: GRIFF,
    borderRadius: GRIFF / 2,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    width: GRIFF - 18,
    height: GRIFF - 18,
    borderRadius: (GRIFF - 18) / 2,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
});
