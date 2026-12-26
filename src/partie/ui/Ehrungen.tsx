import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { Award } from '@/engine/awards';
import type { Spieler } from '@/engine/typen';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';
import { useBewegungReduziert } from '@/ui/zugang';
import { EhrungsKarte } from './EhrungsKarte';

/** Abstand, in dem die Ehrungen nacheinander erscheinen. */
export const EHRUNG_ABSTAND_MS = 900;
/** Pause nach dem Sieger, bevor die erste Ehrung erscheint. */
export const EHRUNG_START_MS = 1000;

/**
 * Ehrungen unter dem Podium (DECISIONS.md „Rollen mit dem Podium, etwa fünf“): Die Rollen
 * werden nacheinander als Spielkarten mit Erklärung ausgeteilt (DECISIONS.md „Ergebnis-Bild als
 * Spieltisch, Ehrungen als Spielkarten“). Die Fläche scrollt nicht von selbst, damit
 * Podium und Chip-Regen oben sichtbar bleiben. Mit „Bewegung reduzieren“ stehen alle sofort da.
 */
export function Ehrungen({
  awards,
  spieler,
  eng = false,
}: {
  awards: readonly Award[];
  spieler: readonly Spieler[];
  /**
   * Großer Bildschirm: drei Karten je Reihe und ohne Erklärung, damit auch die fünfte Rolle zu
   * sehen ist; dort kann niemand scrollen (DECISIONS „Vorschläge aus dem Prüfbericht“, 25).
   */
  eng?: boolean;
}) {
  const { t } = useTranslation();
  const reduziert = useBewegungReduziert();
  const [sichtbar, setSichtbar] = useState(reduziert ? awards.length : 0);

  useEffect(() => {
    if (sichtbar >= awards.length) return;
    const timer = setTimeout(
      () => setSichtbar((n) => n + 1),
      sichtbar === 0 ? EHRUNG_START_MS : EHRUNG_ABSTAND_MS,
    );
    return () => clearTimeout(timer);
  }, [sichtbar, awards.length]);

  return (
    <View style={styles.block} testID="ehrungen">
      <Schrift art="ueberschrift" mittig accessibilityRole="header">
        {t('ehrungen.titel')}
      </Schrift>
      {awards.length === 0 ? (
        <Schrift gedaempft mittig>
          {t('ehrungen.keine')}
        </Schrift>
      ) : null}
      <View style={styles.karten}>
        {awards.slice(0, sichtbar).map((a, i) => (
          <AwardKarte
            key={a.typ}
            award={a}
            spieler={spieler.find((x) => x.id === a.spieler)}
            index={i}
            anzahl={awards.length}
            reduziert={reduziert}
            eng={eng}
          />
        ))}
      </View>
    </View>
  );
}

function AwardKarte({
  award,
  spieler,
  index,
  anzahl,
  reduziert,
  eng,
}: {
  award: Award;
  spieler: Spieler | undefined;
  index: number;
  anzahl: number;
  reduziert: boolean;
  eng: boolean;
}) {
  const da = useSharedValue(reduziert ? 1 : 0);
  useEffect(() => {
    da.set(
      reduziert
        ? withTiming(1, { duration: 0 })
        : withSpring(1, { damping: 13, stiffness: 140, mass: 0.9 }),
    );
  }, [da, reduziert]);
  // Wie hingeworfen: jede Karte liegt leicht schräg, abwechselnd nach links und rechts.
  const neigung = index % 2 === 0 ? -NEIGUNG : NEIGUNG;
  const stil = useAnimatedStyle(() => ({
    opacity: Math.min(1, da.get() * 1.5),
    transform: [
      { translateY: (1 - da.get()) * 120 },
      { rotate: `${neigung + (1 - da.get()) * (index % 2 === 0 ? -25 : 25)}deg` },
      { scale: 0.7 + 0.3 * da.get() },
    ],
  }));
  return (
    <Animated.View
      style={[eng ? styles.platzEng : styles.platz, anzahl === 1 && styles.platzAllein, stil]}
      testID={`ehrung-${award.typ}`}
    >
      <EhrungsKarte award={award} spieler={spieler} ohneErklaerung={eng} />
    </Animated.View>
  );
}

/** So schräg liegt eine Karte (Grad). */
const NEIGUNG = 1.5;

const styles = StyleSheet.create({
  block: { gap: abstand.s },
  karten: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: abstand.s,
  },
  platz: { width: '48%' },
  platzEng: { width: '31%' },
  platzAllein: { width: '60%' },
});
