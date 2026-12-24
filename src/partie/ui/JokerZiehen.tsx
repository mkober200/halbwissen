/**
 * Joker ziehen zu Beginn der Partie (DECISIONS.md „Joker ziehen“): Vor jedem Spieler liegen vier
 * Karten verdeckt. Er tippt eine an, sie dreht sich um und zeigt seinen Joker. Danach drehen
 * sich die anderen drei leiser um, damit man sieht, was man hätte haben können.
 */
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { JokerTyp } from '@/engine/joker';
import type { Spieler } from '@/engine/typen';
import { useKlang } from '@/ui/klang';
import { Avatar } from '@/ui/Avatar';
import { JokerKarte } from '@/ui/JokerKarte';
import { Knopf } from '@/ui/Knopf';
import { KARTEN_VERHAELTNIS, KartenRueckseite } from '@/ui/SaeulenKarte';
import { Schrift } from '@/ui/Schrift';
import { abstand, bewegung, federSanft, radius } from '@/ui/tokens';
import { useBewegungReduziert } from '@/ui/zugang';
import { Taste } from '@/ui/Taste';
import { useTheme } from '@/ui/theme';
import { BandBlock, useKurzerBildschirm } from './gemeinsam';

/** Abstand, mit dem die vier Karten nacheinander hereinfliegen. */
const AUSTEILEN_MS = 110;
/** Dauer einer Drehung. */
const DREHEN_MS = 520;
/** So lange nach der eigenen Karte drehen sich die anderen um. */
const ANDERE_NACH_MS = 900;
const ANDERE_ABSTAND_MS = 120;

type Props = {
  spieler: Spieler;
  /** Die vier verdeckten Karten, in der Reihenfolge, in der sie liegen. */
  hand: readonly JokerTyp[];
  /** Welche Karte er gezogen hat; null, solange noch keine. */
  gezogen: number | null;
  onZiehen: (index: number) => void;
  /** Nach dem Aufdecken: weiter zum nächsten Spieler oder zur ersten Runde. */
  weiterTitel: string;
  onWeiter: () => void;
  /**
   * Lobby: statt des Weiter-Knopfs nach dem Aufdecken, z. B. „Warten auf Host“ oder beim Host
   * „Spiel auslosen“ (DECISIONS.md „Lobby: Joker-Ziehen und Walze gleichzeitig“).
   */
  fuss?: ReactNode;
};

export function JokerZiehen({
  spieler,
  hand,
  gezogen,
  onZiehen,
  weiterTitel,
  onWeiter,
  fuss,
}: Props) {
  const { t } = useTranslation();
  const kurz = useKurzerBildschirm();
  const { farben } = useTheme();
  const [platz, setPlatz] = useState({ breite: 0, hoehe: 0 });
  // Zwei Spalten, zwei Reihen; die Karte so groß, wie es Breite und Höhe erlauben.
  // Vor dem ersten Messen eine mittlere Größe, damit die Karten sofort da sind.
  const breite =
    platz.breite > 0
      ? Math.min(
          (platz.breite - abstand.m) / 2,
          (platz.hoehe - abstand.m) / 2 / KARTEN_VERHAELTNIS / 1.08,
          170,
        )
      : 120;
  const typ = gezogen !== null ? hand[gezogen] : undefined;

  return (
    <View style={styles.ganz} testID="joker-ziehen">
      {/* Wer zieht, steht im Farbband wie bei „Lars ist dran“; solange er wählt, überlegt die Figur. */}
      <BandBlock einzug={abstand.l}>
        <View style={styles.kopf}>
          <Avatar
            wahl={spieler.avatar}
            groesse={kurz ? 40 : 52}
            stimmung={typ ? undefined : 'dran'}
          />
          {/* Höchstens zwei Zeilen, bei großer Schrift kleiner: Sonst lief der Satz bei 360 pt
              Breite bis in die Knopfzeile oben (10b). */}
          <Schrift
            art="ueberschrift"
            style={styles.flex}
            accessibilityRole="header"
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {typ
              ? t('joker.deinJoker', { name: spieler.name })
              : t('joker.ziehenTitel', { name: spieler.name })}
          </Schrift>
        </View>
      </BandBlock>
      {typ ? (
        <View
          style={[styles.wirkung, { backgroundColor: farben.flaeche, borderColor: farben.linien }]}
        >
          <Schrift art="textFett" testID="joker-ziehen-text">
            {t(`joker.typ.${typ}.wirkung`)}
          </Schrift>
        </View>
      ) : (
        <Schrift gedaempft mittig testID="joker-ziehen-text">
          {t('joker.ziehenHinweis')}
        </Schrift>
      )}
      <View
        style={styles.tisch}
        onLayout={(e: LayoutChangeEvent) =>
          setPlatz({ breite: e.nativeEvent.layout.width, hoehe: e.nativeEvent.layout.height })
        }
      >
        {breite > 0 ? (
          <View style={[styles.raster, { width: breite * 2 + abstand.m }]}>
            {hand.map((karte, i) => (
              <VerdeckteKarte
                key={i}
                index={i}
                typ={karte}
                breite={breite}
                gezogen={gezogen}
                onTippen={() => onZiehen(i)}
              />
            ))}
          </View>
        ) : null}
      </View>
      {typ ? (
        fuss !== undefined ? (
          fuss
        ) : (
          <Knopf titel={weiterTitel} onPress={onWeiter} testID="joker-weiter" />
        )
      ) : null}
    </View>
  );
}

function VerdeckteKarte({
  index,
  typ,
  breite,
  gezogen,
  onTippen,
}: {
  index: number;
  typ: JokerTyp;
  breite: number;
  gezogen: number | null;
  onTippen: () => void;
}) {
  const { t } = useTranslation();
  const reduziert = useBewegungReduziert();
  // 0 = noch nicht da, 1 = liegt auf dem Tisch
  const ankunft = useSharedValue(reduziert ? 1 : 0);
  // 0 = Rückseite oben, 1 = Vorderseite oben
  const seite = useSharedValue(0);
  const hervor = useSharedValue(0);
  const leiser = useSharedValue(0);
  const gewaehlt = gezogen === index;
  const klang = useKlang();

  // Austeilen: von unten hereinfliegen, leicht gedreht, nacheinander.
  useEffect(() => {
    if (reduziert) return;
    ankunft.set(withDelay(index * AUSTEILEN_MS, withSpring(1, federSanft)));
  }, [ankunft, index, reduziert]);

  // Aufdecken: die eigene sofort mit kleinem Sprung, die anderen danach und leiser.
  useEffect(() => {
    if (gezogen === null) return;
    const dauer = reduziert ? bewegung.kurz : DREHEN_MS;
    const andere = gezogen !== index;
    const reihe = (index - gezogen + 4) % 4;
    const verzoegerung = andere ? ANDERE_NACH_MS + reihe * ANDERE_ABSTAND_MS : 0;
    seite.set(
      withDelay(
        verzoegerung,
        withTiming(1, { duration: dauer, easing: Easing.inOut(Easing.quad) }),
      ),
    );
    if (andere) {
      leiser.set(withDelay(verzoegerung, withTiming(1, { duration: dauer })));
    } else {
      klang('karte');
    }
    if (!andere && !reduziert) {
      hervor.set(
        withSequence(
          withTiming(1, { duration: dauer / 2, easing: Easing.out(Easing.quad) }),
          withSpring(0.6, federSanft),
        ),
      );
    }
  }, [gezogen, hervor, index, leiser, reduziert, seite, klang]);

  const neigung = [-4, 3, -2, 5][index] ?? 0;
  const lage = useAnimatedStyle(() => ({
    opacity: interpolate(ankunft.value, [0, 0.3], [0, 1], 'clamp') * (1 - leiser.value * 0.55),
    zIndex: hervor.value > 0 ? 2 : 1,
    transform: [
      { translateY: interpolate(ankunft.value, [0, 1], [420, 0]) - hervor.value * 14 },
      { rotate: `${interpolate(ankunft.value, [0, 1], [neigung * 4, neigung])}deg` },
      { scale: 1 + hervor.value * 0.1 - leiser.value * 0.08 },
    ],
  }));
  const rueckseite = useAnimatedStyle(() => ({
    transform: [
      { perspective: 800 },
      { rotateY: `${interpolate(seite.value, [0, 0.5], [0, 90], 'clamp')}deg` },
    ],
    opacity: seite.value < 0.5 ? 1 : 0,
  }));
  const vorderseite = useAnimatedStyle(() => ({
    transform: [
      { perspective: 800 },
      { rotateY: `${interpolate(seite.value, [0.5, 1], [-90, 0], 'clamp')}deg` },
    ],
    opacity: seite.value >= 0.5 ? 1 : 0,
  }));

  return (
    <Animated.View style={[styles.zelle, lage]}>
      <Taste
        auswahl
        accessibilityRole="button"
        accessibilityLabel={
          gezogen === null
            ? t('joker.karteNummer', { nummer: index + 1 })
            : t(`joker.typ.${typ}.name`)
        }
        accessibilityState={{ disabled: gezogen !== null, selected: gewaehlt }}
        disabled={gezogen !== null}
        onPress={onTippen}
        testID={`joker-verdeckt-${index}`}
      >
        <View style={{ width: breite, height: breite * KARTEN_VERHAELTNIS }}>
          <Animated.View style={[StyleSheet.absoluteFill, rueckseite]}>
            <KartenRueckseite breite={breite} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, vorderseite]}>
            <JokerKarte typ={typ} breite={breite} />
          </Animated.View>
        </View>
      </Taste>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ganz: { flex: 1, gap: abstand.m },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
  wirkung: {
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s + 2,
    borderWidth: 1.5,
    borderRadius: radius.kachel,
  },
  // minHeight 0: Der Tisch darf schrumpfen, wenn nach dem Ziehen Wirkung und Knopf dazukommen.
  // Sonst behielt er im Browser die Höhe der Karten, und die untere Reihe wurde abgeschnitten
  // (Nachtest 10c, 496×808); so misst er neu, und die Karten werden kleiner.
  tisch: { flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center' },
  raster: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: abstand.m,
  },
  zelle: {},
});
