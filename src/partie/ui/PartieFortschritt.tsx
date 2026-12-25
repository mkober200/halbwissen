import { StyleSheet, View } from 'react-native';

import type { Durchgang } from '@/engine/minispiel';
import { INHALT_MAX } from '@/ui/Kopfband';
import { abstand, textAufFlaeche } from '@/ui/tokens';

/**
 * Wie weit die Partie ist, als Anteil von 0 bis 1 (Lars 25.12.2026: „wie weit die Partie ist als
 * Balken, aber unauffällig“). Jede Runde zählt gleich viel; im Spiel rückt der Balken mit den
 * Durchgängen weiter („Frage 2 von 3“), im Zwischenstand ist die Runde ganz voll.
 */
export function partieAnteil(z: {
  phase: string;
  rundeIndex: number;
  planLaenge: number;
  durchgang?: Durchgang | null;
}): number {
  if (z.planLaenge <= 0) return 0;
  if (z.phase === 'endstand' || z.phase === 'stechen') return 1;
  const inRunde =
    z.phase === 'zwischenstand'
      ? 1
      : z.phase === 'spiel' && z.durchgang
        ? (z.durchgang.nummer - 1) / z.durchgang.anzahl
        : 0;
  return Math.min(1, Math.max(0, (z.rundeIndex + inRunde) / z.planLaenge));
}

/**
 * Dünner Balken unten im Kopfband. Er liegt über dem Band und nimmt keinen Platz weg, damit kein
 * Bildschirm neu eingepasst werden muss. Nur zur Orientierung: Vorlesehilfen lesen „Runde 3 von 8“
 * schon im Rundenschild.
 */
export function PartieFortschritt({ anteil }: { anteil: number }) {
  return (
    <View
      style={styles.rahmen}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="partie-fortschritt"
    >
      <View style={styles.breite}>
        <View style={styles.spur}>
          <View style={[styles.fuellung, { width: `${Math.round(anteil * 1000) / 10}%` }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rahmen: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
  breite: {
    width: '100%',
    maxWidth: INHALT_MAX,
    paddingHorizontal: abstand.m,
  },
  spur: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  fuellung: {
    height: 3,
    borderRadius: 2,
    backgroundColor: textAufFlaeche,
    opacity: 0.5,
  },
});
