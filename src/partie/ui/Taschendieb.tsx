import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutRectangle, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import type { Diebstahl } from '@/engine/joker';
import type { Spieler, SpielerId } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { useKlang } from '@/ui/klang';
import { Schrift } from '@/ui/Schrift';
import { SpielChip } from '@/ui/SpielChip';
import { useTheme } from '@/ui/theme';
import { abstand, goldFlaeche, harteKante, radius, textAufGold } from '@/ui/tokens';

/**
 * Ablauf eines Diebstahls im Zwischenstand (DECISIONS.md „Taschendieb: Szene im Zwischenstand“):
 * Die Figur des Diebs schleicht zur Zeile des Ziels, die Chips fliegen von dort zu ihr, sie geht
 * mit der Beute zurück, kurze Pause. Gibt es nichts zu holen, schüttelt sie den Kopf.
 */
export const DIEB_PHASEN_MS = { hin: 900, nehmen: 800, zurueck: 800, pause: 400 } as const;

const PHASE_SUMME =
  DIEB_PHASEN_MS.hin + DIEB_PHASEN_MS.nehmen + DIEB_PHASEN_MS.zurueck + DIEB_PHASEN_MS.pause;

/** So lange dauert die ganze Szene; danach läuft die Uhr des Zwischenstands. */
export function diebSzeneMs(anzahl: number): number {
  return anzahl * PHASE_SUMME;
}

/** So viele Chips fliegen höchstens; je 60 Beute einer, mindestens einer. */
const CHIPS_MAX = 5;
/** Sind die Zeilen nach dieser Zeit nicht vermessen, endet die Szene ohne Bewegung. */
export const NOTFALL_MS = 1500;
const FIGUR = 52;
const CHIP = 28;
const SCHILD_BREITE = 180;

type Phase = 'hin' | 'nehmen' | 'zurueck' | 'pause';

/**
 * Die Szene liegt über der Rangliste. `lagen`: wo die Zeilen stehen (relativ zur Rangliste),
 * `breite`: Breite der Rangliste. `onSchritt` meldet erledigte Schritte (zwei je Diebstahl:
 * erst verliert das Ziel, dann bekommt der Dieb), `onFertig` das Ende.
 */
export function TaschendiebSzene({
  liste,
  spieler,
  lagen,
  breite,
  onSchritt,
  onFertig,
}: {
  liste: readonly Diebstahl[];
  spieler: readonly Spieler[];
  lagen: Readonly<Record<SpielerId, LayoutRectangle>>;
  breite: number;
  onSchritt: (schritte: number) => void;
  onFertig: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('hin');
  const klang = useKlang();
  const d = liste[index];
  const vonLage = d ? lagen[d.dieb] : undefined;
  const zuLage = d ? lagen[d.ziel] : undefined;
  const bereit = !!vonLage && !!zuLage && breite > 0;

  useEffect(() => {
    if (!d) {
      onFertig();
      return;
    }
    // Die Zeilen sind noch nicht vermessen (erstes Bild): kurz warten. Klappt das nicht,
    // steht nach einer Weile einfach das Ergebnis da.
    if (!bereit) {
      const notfall = setTimeout(onFertig, NOTFALL_MS);
      return () => clearTimeout(notfall);
    }
    const zeiten = [
      setTimeout(() => {
        setPhase('nehmen');
        klang(d.beute > 0 ? 'chip' : 'falsch');
        onSchritt(2 * index + 1);
      }, DIEB_PHASEN_MS.hin),
      setTimeout(() => setPhase('zurueck'), DIEB_PHASEN_MS.hin + DIEB_PHASEN_MS.nehmen),
      setTimeout(
        () => {
          setPhase('pause');
          if (d.beute > 0) klang('chipsPlus');
          onSchritt(2 * index + 2);
        },
        DIEB_PHASEN_MS.hin + DIEB_PHASEN_MS.nehmen + DIEB_PHASEN_MS.zurueck,
      ),
      setTimeout(() => {
        setPhase('hin');
        setIndex((i) => i + 1);
      }, PHASE_SUMME),
    ];
    return () => zeiten.forEach(clearTimeout);
    // Ein Ablauf je Diebstahl; die Rückrufe ändern sich nicht.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, bereit]);

  if (!d || !vonLage || !zuLage || breite <= 0) return null;
  const dieb = spieler.find((s) => s.id === d.dieb);
  if (!dieb) return null;
  const mitte = (lage: LayoutRectangle) => lage.y + lage.height / 2;
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      testID="taschendieb-szene"
    >
      <Figur
        key={index}
        dieb={dieb}
        phase={phase}
        x={breite / 2 - FIGUR / 2}
        vonY={mitte(vonLage) - FIGUR / 2}
        zuY={mitte(zuLage) - FIGUR / 2}
        beute={d.beute}
      />
      {phase === 'nehmen' && d.beute > 0
        ? Array.from({ length: Math.min(CHIPS_MAX, Math.max(1, Math.ceil(d.beute / 60))) }).map(
            (_, i) => (
              <FliegenderChip
                key={`${index}-${i}`}
                nummer={i}
                vonX={breite - 80}
                zuX={breite / 2 - CHIP / 2}
                y={mitte(zuLage) - CHIP / 2}
              />
            ),
          )
        : null}
    </View>
  );
}

/** Die Figur des Diebs: schleicht wackelnd hin, wartet, geht mit der Beute zurück. */
function Figur({
  dieb,
  phase,
  x,
  vonY,
  zuY,
  beute,
}: {
  dieb: Spieler;
  phase: Phase;
  x: number;
  vonY: number;
  zuY: number;
  beute: number;
}) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const y = useSharedValue(vonY);
  const drehung = useSharedValue(0);
  const sichtbar = useSharedValue(0);

  useEffect(() => {
    const wackeln = withRepeat(
      withSequence(withTiming(-10, { duration: 140 }), withTiming(10, { duration: 140 })),
      -1,
      true,
    );
    if (phase === 'hin') {
      sichtbar.set(withTiming(1, { duration: 150 }));
      y.set(
        withTiming(zuY, { duration: DIEB_PHASEN_MS.hin - 100, easing: Easing.inOut(Easing.quad) }),
      );
      drehung.set(wackeln);
    } else if (phase === 'nehmen') {
      cancelAnimation(drehung);
      // Nichts zu holen: Kopfschütteln. Sonst steht die Figur still und hält die Hand auf.
      drehung.set(
        beute > 0
          ? withTiming(0, { duration: 100 })
          : withSequence(
              withTiming(-14, { duration: 120 }),
              withTiming(14, { duration: 160 }),
              withTiming(-14, { duration: 160 }),
              withTiming(0, { duration: 120 }),
            ),
      );
    } else if (phase === 'zurueck') {
      y.set(
        withTiming(vonY, {
          duration: DIEB_PHASEN_MS.zurueck - 100,
          easing: Easing.inOut(Easing.quad),
        }),
      );
      drehung.set(wackeln);
    } else {
      cancelAnimation(drehung);
      drehung.set(withTiming(0, { duration: 100 }));
      sichtbar.set(withDelay(150, withTiming(0, { duration: 200 })));
    }
  }, [phase, beute, vonY, zuY, y, drehung, sichtbar]);

  const stil = useAnimatedStyle(() => ({
    opacity: sichtbar.get(),
    transform: [{ translateX: x }, { translateY: y.get() }, { rotate: `${drehung.get()}deg` }],
  }));

  const schild =
    phase === 'zurueck' || phase === 'pause'
      ? beute > 0
        ? t('joker.diebPlus', { beute })
        : null
      : phase === 'nehmen' && beute === 0
        ? t('joker.nichtsZuHolen')
        : null;

  return (
    <Animated.View style={[styles.figur, stil]}>
      <Avatar
        wahl={dieb.avatar}
        groesse={FIGUR}
        stimmung={phase === 'nehmen' && beute === 0 ? 'traurig' : 'froh'}
      />
      {schild ? (
        <View style={styles.schildPlatz}>
          <View
            style={[
              styles.schild,
              beute > 0
                ? { backgroundColor: goldFlaeche.basis, borderColor: harteKante[modus] }
                : { backgroundColor: farben.flaeche, borderColor: farben.linien },
            ]}
          >
            <Schrift
              art="textFett"
              numberOfLines={1}
              style={{ color: beute > 0 ? textAufGold : farben.text }}
            >
              {schild}
            </Schrift>
          </View>
        </View>
      ) : null}
    </Animated.View>
  );
}

/** Ein Chip fliegt im Bogen von den Chips des Ziels zur Figur. */
function FliegenderChip({
  nummer,
  vonX,
  zuX,
  y,
}: {
  nummer: number;
  vonX: number;
  zuX: number;
  y: number;
}) {
  const weg = useSharedValue(0);
  useEffect(() => {
    weg.set(
      withDelay(nummer * 90, withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) })),
    );
  }, [weg, nummer]);
  const stil = useAnimatedStyle(() => {
    const p = weg.get();
    return {
      opacity: p >= 1 ? 0 : 1,
      transform: [
        { translateX: vonX + (zuX - vonX) * p },
        // kleiner Bogen nach oben
        { translateY: y - Math.sin(p * Math.PI) * 26 },
        { rotate: `${p * 360}deg` },
      ],
    };
  });
  return (
    <Animated.View style={[styles.chip, stil]}>
      <SpielChip groesse={CHIP} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  figur: { position: 'absolute', left: 0, top: 0, alignItems: 'center' },
  chip: { position: 'absolute', left: 0, top: 0 },
  // Das Schild steht über der Figur, damit es keine Chipzahl verdeckt.
  schildPlatz: {
    position: 'absolute',
    bottom: FIGUR + 2,
    left: FIGUR / 2 - SCHILD_BREITE / 2,
    width: SCHILD_BREITE,
    alignItems: 'center',
  },
  schild: {
    paddingHorizontal: abstand.s,
    paddingVertical: 2,
    borderRadius: radius.klein,
    borderWidth: 2,
    minWidth: 48,
    alignItems: 'center',
  },
});
