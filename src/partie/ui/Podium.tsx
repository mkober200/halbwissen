import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { Spieler } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { ChipAnzeige } from '@/ui/ChipAnzeige';
import { CHIP_FARBEN, ChipSeite } from '@/ui/ChipSeite';
import { useKlang } from '@/ui/klang';
import { Schrift } from '@/ui/Schrift';
import { SpielChip } from '@/ui/SpielChip';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, bewegung, radius } from '@/ui/tokens';
import { formatiereZahl } from '@/ui/zahlen';
import { useBewegungReduziert } from '@/ui/zugang';
import { Taste } from '@/ui/Taste';

export type PodiumEintrag = { spieler: Spieler; platz: number };

/**
 * Ablauf der Siegerehrung in Millisekunden ab dem Endstand (DECISIONS.md „Siegerehrung mit
 * Podium“): erst Platz 3, dann Platz 2, nach einer längeren Pause Platz 1, danach der Rest.
 * Zusammen etwa 12 Sekunden; ein Tipp aufs Podium zeigt sofort alles.
 */
export const PODIUM_ABLAUF = [600, 3200, 7000, 9200] as const;

/** Höhe des Chipstapels je Platz; wer höher steht, hat den höheren Turm. */
const TURM_HOEHE: Record<1 | 2 | 3, number> = { 1: 176, 2: 128, 3: 96 };
/** Höhe einer Chip-Scheibe im Stapel. */
const SCHEIBE = 12;
/** So viele Chips regnen bei Platz 1. */
const REGEN = 14;

function turmHoehe(platz: number): number {
  return TURM_HOEHE[Math.min(Math.max(platz, 1), 3) as 1 | 2 | 3];
}

/**
 * Podium mit drei Chipstapeln (Platz 2 links, 1 in der Mitte, 3 rechts). Auf jedem Stapel
 * stehen der Platz und die Chips, darüber Avatar und Name. Bei Gleichstand teilen sich
 * Spieler die Platzzahl. `stufe` zählt, wie viele Plätze schon aufgedeckt sind (0–4).
 */
export function Podium({
  eintraege,
  onStufe,
}: {
  /** Nach Plätzen sortiert, die besten zuerst. */
  eintraege: readonly PodiumEintrag[];
  /** Meldet jede neue Stufe, z. B. um den Rest der Rangliste einzublenden. */
  onStufe?: (stufe: number) => void;
}) {
  const { t } = useTranslation();
  const reduziert = useBewegungReduziert();
  const [stufe, setStufe] = useState(0);

  useEffect(() => {
    const zeiten = PODIUM_ABLAUF.map((ms, i) =>
      setTimeout(() => setStufe((s) => Math.max(s, i + 1)), ms),
    );
    return () => zeiten.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    onStufe?.(stufe);
  }, [stufe, onStufe]);

  const oben = eintraege.slice(0, 3);

  // Siegerehrung mit Ton (Wunsch des Nutzers 21.12.): Vor Platz 1 läuft der Trommelwirbel, sein
  // Schlussschlag fällt genau auf Platz 1, dann kommt die Fanfare. Wer überspringt, hört nur
  // die Fanfare.
  const klang = useKlang();
  const stufeRef = useRef(stufe);
  useEffect(() => {
    stufeRef.current = stufe;
  }, [stufe]);
  useEffect(() => {
    const zeit = setTimeout(() => {
      if (stufeRef.current < oben.length) klang('trommel');
    }, PODIUM_ABLAUF[2] - bewegung.trommelwirbel);
    return () => clearTimeout(zeit);
    // Nur einmal beim Erscheinen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const fanfareGespielt = useRef(false);
  useEffect(() => {
    if (stufe >= oben.length && !fanfareGespielt.current) {
      fanfareGespielt.current = true;
      klang('fanfare');
    }
  }, [stufe, oben.length, klang]);
  // Sichtbare Reihenfolge: 2 – 1 – 3. `index` ist der Rang in der Liste (0 = bester).
  const spalten = [1, 0, 2].filter((index) => index < oben.length);
  // Platz 3 kommt zuerst, Platz 1 zuletzt.
  const sichtbarAb = (index: number) => oben.length - index;

  return (
    <Taste
      onPress={() => setStufe(PODIUM_ABLAUF.length)}
      accessibilityRole="summary"
      accessibilityHint={t('podium.ueberspringen')}
      testID="podium"
      style={styles.podium}
    >
      <View style={styles.reihe}>
        {spalten.map((index) => {
          const eintrag = oben[index];
          if (!eintrag) return null;
          return (
            <Turm
              key={eintrag.spieler.id}
              eintrag={eintrag}
              sichtbar={stufe >= sichtbarAb(index)}
              reduziert={reduziert}
            />
          );
        })}
      </View>
      {stufe >= oben.length && !reduziert ? <ChipRegen /> : null}
    </Taste>
  );
}

/** So schnell landet ein Chip nach dem anderen auf dem Turm (ms). */
const CHIP_TAKT = 55;

function Turm({
  eintrag,
  sichtbar,
  reduziert,
}: {
  eintrag: PodiumEintrag;
  sichtbar: boolean;
  reduziert: boolean;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const { spieler, platz } = eintrag;
  const hoehe = turmHoehe(platz);
  const anzahl = Math.floor(hoehe / SCHEIBE);
  // Erst steht der Turm, dann kommen Schild und Figur.
  const gebaut = reduziert ? 0 : anzahl * CHIP_TAKT + 200;
  const Krone = symbol.krone;
  const schild = useSharedValue(0);
  const figur = useSharedValue(0);
  const krone = useSharedValue(0);
  const [breite, setBreite] = useState(0);
  const klang = useKlang();

  // Der Stapel rattert hoch: ein Klang pro Turm, nicht pro Chip.
  useEffect(() => {
    if (sichtbar) klang('stapel');
  }, [sichtbar, klang]);

  useEffect(() => {
    if (!sichtbar) return;
    if (reduziert) {
      // Nur Überblendungen (SPEC 15.1).
      const blende = withTiming(1, { duration: bewegung.lang * 2 });
      schild.set(blende);
      figur.set(blende);
      krone.set(blende);
      return;
    }
    schild.set(withDelay(gebaut, withTiming(1, { duration: bewegung.lang })));
    // Die Figur springt mit Schwung auf den Turm und federt nach.
    figur.set(withDelay(gebaut + 150, withSpring(1, { damping: 9, stiffness: 170 })));
    krone.set(withDelay(gebaut + 600, withSpring(1, { damping: 7, stiffness: 220 })));
  }, [sichtbar, reduziert, gebaut, schild, figur, krone]);

  const schildStil = useAnimatedStyle(() => ({
    opacity: Math.min(1, schild.get()),
    transform: [{ scale: reduziert ? 1 : 0.8 + 0.2 * schild.get() }],
  }));
  const figurStil = useAnimatedStyle(() => ({
    opacity: Math.min(1, figur.get() * 2),
    transform: reduziert
      ? []
      : [
          { translateY: (1 - figur.get()) * 60 },
          { scale: figur.get() },
          { rotate: `${(1 - figur.get()) * -20}deg` },
        ],
  }));
  const kronenStil = useAnimatedStyle(() => ({
    opacity: Math.min(1, krone.get()),
    transform: reduziert ? [] : [{ scale: krone.get() }, { translateY: (1 - krone.get()) * -30 }],
  }));

  return (
    <View
      style={styles.spalte}
      accessible={sichtbar}
      accessibilityLabel={
        sichtbar
          ? t('podium.beschriftung', {
              platz,
              name: spieler.name,
              chips: formatiereZahl(spieler.chips),
            })
          : undefined
      }
      testID={`podium-${spieler.id}`}
    >
      <View style={styles.oben}>
        {platz === 1 ? (
          <Animated.View style={kronenStil}>
            <Krone size={28} color={farben.chips} weight={SYMBOL_GEWICHT} />
          </Animated.View>
        ) : (
          <View style={styles.kronenPlatz} />
        )}
        <Animated.View style={[styles.figur, figurStil]}>
          <Avatar wahl={spieler.avatar} groesse={platz === 1 ? 64 : 52} />
          <Schrift art="textFett" numberOfLines={1} mittig>
            {spieler.name}
          </Schrift>
        </Animated.View>
      </View>
      <View style={[styles.turm, { height: hoehe }]}>
        <View
          style={styles.stapel}
          accessible={false}
          onLayout={(e) => setBreite(e.nativeEvent.layout.width)}
        >
          {Array.from({ length: anzahl }, (_, i) => (
            <Scheibe key={i} index={i} breite={breite} sichtbar={sichtbar} reduziert={reduziert} />
          ))}
        </View>
        {sichtbar ? (
          <Animated.View
            style={[
              styles.schild,
              { backgroundColor: farben.flaeche, borderColor: farben.text },
              schildStil,
            ]}
          >
            <Schrift art="titel" mittig>
              {platz}
            </Schrift>
            <ChipAnzeige betrag={spieler.chips} />
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Ein Pokerchip von der Seite wie im Chipturm: rot, schwarz und gold im Wechsel, mit weißen
 * Einlagen, Licht und Schatten. Die Chips fallen von unten nach oben einer nach dem anderen.
 */
function Scheibe({
  index,
  breite,
  sichtbar,
  reduziert,
}: {
  index: number;
  breite: number;
  sichtbar: boolean;
  reduziert: boolean;
}) {
  const landen = useSharedValue(0);
  useEffect(() => {
    if (!sichtbar) return;
    landen.set(
      reduziert
        ? withTiming(1, { duration: bewegung.lang * 2 })
        : withDelay(
            index * CHIP_TAKT,
            withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) }),
          ),
    );
  }, [sichtbar, reduziert, index, landen]);
  const stil = useAnimatedStyle(() => ({
    opacity: landen.get(),
    transform: reduziert ? [] : [{ translateY: (1 - landen.get()) * -36 }],
  }));
  return (
    <Animated.View style={[styles.scheibe, stil]}>
      <ChipSeite
        breite={breite}
        hoehe={SCHEIBE}
        farbe={CHIP_FARBEN[index % CHIP_FARBEN.length]!}
        versatz={index}
      />
    </Animated.View>
  );
}

/** Bei Platz 1 regnet es Chips (DECISIONS.md); nicht bei „Bewegung reduzieren“. */
function ChipRegen() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: REGEN }, (_, i) => (
        <FallenderChip key={i} index={i} />
      ))}
    </View>
  );
}

function FallenderChip({ index }: { index: number }) {
  // Feste Verteilung statt Zufall: gleiches Bild bei jedem Endstand, gut testbar.
  const links = `${((index * 37) % 92) + 2}%` as const;
  const fallen = useSharedValue(0);
  useEffect(() => {
    fallen.set(
      withDelay(
        (index % 7) * 140,
        withTiming(1, { duration: 1400 + (index % 4) * 250, easing: Easing.in(Easing.quad) }),
      ),
    );
  }, [fallen, index]);
  const stil = useAnimatedStyle(() => ({
    opacity: fallen.get() < 0.85 ? 1 : (1 - fallen.get()) / 0.15,
    transform: [
      { translateY: -40 + fallen.get() * 420 },
      { rotate: `${fallen.get() * (index % 2 === 0 ? 300 : -300)}deg` },
    ],
  }));
  return (
    <Animated.View style={[styles.regenChip, { left: links }, stil]}>
      <SpielChip groesse={22 + (index % 3) * 4} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  podium: { overflow: 'hidden', paddingTop: abstand.s },
  reihe: { flexDirection: 'row', alignItems: 'flex-end', gap: abstand.s },
  spalte: { flex: 1, alignItems: 'stretch', gap: abstand.xs },
  oben: { alignItems: 'center', gap: abstand.xs },
  kronenPlatz: { height: 28 },
  turm: { justifyContent: 'flex-end', overflow: 'hidden' },
  stapel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'column-reverse',
  },
  figur: { alignItems: 'center', gap: abstand.xs, alignSelf: 'stretch' },
  scheibe: { height: SCHEIBE },
  schild: {
    position: 'absolute',
    top: abstand.s,
    left: abstand.xs,
    right: abstand.xs,
    alignItems: 'center',
    paddingVertical: abstand.xs,
    borderWidth: 2,
    borderRadius: radius.klein,
  },
  regenChip: { position: 'absolute', top: 0 },
});
