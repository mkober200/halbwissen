import type { Icon } from 'phosphor-react-native';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { CHAOS_REGELN, type ChaosRegel, type ChaosZustand } from '@/engine/chaos';
import { zeitFuer } from '@/partie/walzeTakt';
import { chaosDerRunde, type PartieZustand } from '@/engine/partie';
import { CHAOS } from '@/engine/scoring';
import { CHAOS_LESEN_MS, CHAOS_TEXT_MS } from '@/engine/timer';
import { Knopf } from '@/ui/Knopf';
import { useKlang } from '@/ui/klang';
import { Schrift } from '@/ui/Schrift';
import { SpielChip } from '@/ui/SpielChip';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  akzentFlaeche,
  goldFlaeche,
  kante,
  radius,
  textAufFlaeche,
  textAufGold,
} from '@/ui/tokens';
import { useBewegungReduziert, useHaptik } from '@/ui/zugang';
import { ENGE_KNAPP, ENGE_MAX, useEnge } from '@/ui/enge';

/* eslint-disable @typescript-eslint/no-require-imports */
const { LightningIcon } = require('phosphor-react-native/src/icons/Lightning') as {
  LightningIcon: Icon;
};
const { NumberCircleTwoIcon } = require('phosphor-react-native/src/icons/NumberCircleTwo') as {
  NumberCircleTwoIcon: Icon;
};
const { LifebuoyIcon } = require('phosphor-react-native/src/icons/Lifebuoy') as {
  LifebuoyIcon: Icon;
};
const { TrendUpIcon } = require('phosphor-react-native/src/icons/TrendUp') as {
  TrendUpIcon: Icon;
};
const { CoinsIcon } = require('phosphor-react-native/src/icons/Coins') as { CoinsIcon: Icon };
/* eslint-enable @typescript-eslint/no-require-imports */

/** Symbol je Chaos-Regel. */
export const chaosSymbol: Record<ChaosRegel, Icon> = {
  allesDoppelt: NumberCircleTwoIcon,
  sicherheitsnetz: LifebuoyIcon,
  aufholjagd: TrendUpIcon,
  jackpot: CoinsIcon,
};

/**
 * Zeitplan der Ankündigung in ms: Stempel fällt und landet, Chips fliegen, die Karte mit der
 * Regel-Walze erscheint, die Walze dreht und steht, dann kommt der Text der Regel.
 */
export const CHAOS_ABLAUF = {
  stempel: 120,
  landet: 420,
  chips: 440,
  karte: 750,
  walze: 900,
  walzeMs: 2300,
  text: CHAOS_TEXT_MS,
} as const;

export { CHAOS_LESEN_MS };

/** So viele Regeln laufen durch die Walze, die geloste zuletzt (knapp vier Runden durch alle). */
export const CHAOS_WALZE_LAUF = 15;
const KACHEL_HOEHE = 76;

/** Die Regeln in der Walze: der Reihe nach, so begonnen, dass die geloste am Ende steht. */
export function chaosWalze(regel: ChaosRegel): ChaosRegel[] {
  const n = CHAOS_REGELN.length;
  const ziel = CHAOS_REGELN.indexOf(regel);
  const start = (((ziel - (CHAOS_WALZE_LAUF - 1)) % n) + n) % n;
  return Array.from({ length: CHAOS_WALZE_LAUF }, (_, i) => CHAOS_REGELN[(start + i) % n]!);
}

/** Ein Klick, wenn eine Regel die Markierung passiert (wie bei der Auslosung). */
export function chaosWalzeKlicks(): number[] {
  const schritte = CHAOS_WALZE_LAUF - 1;
  return Array.from(
    { length: schritte },
    (_, i) => CHAOS_ABLAUF.walze + zeitFuer((i + 0.5) / schritte) * CHAOS_ABLAUF.walzeMs,
  );
}

/** So viele Chips fliegen auseinander, wenn der Stempel landet. */
const CHIPS = 10;

/** Werte für die Texte einer Regel, z. B. „+200“ beim Jackpot. */
export function chaosWerte() {
  return { jackpot: CHAOS.jackpot };
}

/**
 * Ankündigung der Chaos-Runde (DECISIONS.md „Chaos-Runde“): Der Bildschirm wackelt, ein roter
 * Stempel „Chaos-Runde!“ kracht herunter, Chips fliegen auseinander, dann dreht sich die Karte
 * mit der Sonderregel um. Mit „Bewegung reduzieren“ steht alles sofort still da. „Weiter“ geht
 * jederzeit.
 */
export function ChaosAnkuendigung({
  regel,
  onWeiter,
  weiterTitel,
  wartetText,
  vorab,
  vonSelbst = false,
}: {
  regel: ChaosRegel;
  /** Am Stück: Satz über dem Stempel, z. B. „Die nächste Runde ist eine Chaos-Runde!“. */
  vorab?: (t: TFunction) => string;
  onWeiter?: () => void;
  /** Standard „Weiter“. */
  weiterTitel?: string;
  /** Lobby: Statt des Knopfs steht hier, worauf dieses Handy wartet. */
  wartetText?: string;
  /** Lobby: geht `CHAOS_LESEN_MS` nach dem Erscheinen der Regel von selbst weiter. */
  vonSelbst?: boolean;
}) {
  const { t } = useTranslation();
  const klang = useKlang();
  const haptik = useHaptik();
  const ruhig = useBewegungReduziert();
  // Passt die Ansage nicht auf den Bildschirm, rücken Stempel und Karte zusammen, damit „Weiter“
  // im Bild bleibt (DECISIONS.md „Kleinstes Android-Handy: Knöpfe ganz im Bild“).
  const enge = useEnge();
  const knapp = enge >= ENGE_KNAPP;
  const sehrEng = enge >= ENGE_MAX;

  const wackeln = useSharedValue(0);
  const stempel = useSharedValue(ruhig ? 1 : 0);
  const karte = useSharedValue(ruhig ? 1 : 0);
  const chips = useSharedValue(0);
  const walzeY = useSharedValue(ruhig ? 1 : 0);
  const text = useSharedValue(ruhig ? 1 : 0);
  const kacheln = chaosWalze(regel);
  // Lobby: Niemand muss tippen, damit es weitergeht; „Weiter“ geht trotzdem früher.
  const weiterRef = useRef(onWeiter);
  useEffect(() => {
    weiterRef.current = onWeiter;
  }, [onWeiter]);
  useEffect(() => {
    if (!vonSelbst) return;
    const zeit = setTimeout(
      () => weiterRef.current?.(),
      (ruhig ? 0 : CHAOS_ABLAUF.text) + CHAOS_LESEN_MS,
    );
    return () => clearTimeout(zeit);
  }, [vonSelbst, ruhig]);

  useEffect(() => {
    const zeiten: ReturnType<typeof setTimeout>[] = [];
    const spaeter = (ms: number, f: () => void) => zeiten.push(setTimeout(f, ms));
    if (ruhig) {
      klang('hammer3');
      haptik('schlag');
      return () => zeiten.forEach(clearTimeout);
    }
    stempel.value = withDelay(
      CHAOS_ABLAUF.stempel,
      withTiming(1, {
        duration: CHAOS_ABLAUF.landet - CHAOS_ABLAUF.stempel,
        easing: Easing.in(Easing.cubic),
      }),
    );
    wackeln.value = withDelay(
      CHAOS_ABLAUF.landet,
      withSequence(
        withTiming(-10, { duration: 50 }),
        withTiming(9, { duration: 60 }),
        withTiming(-7, { duration: 60 }),
        withTiming(5, { duration: 60 }),
        withTiming(-3, { duration: 60 }),
        withTiming(0, { duration: 60 }),
      ),
    );
    chips.value = withDelay(
      CHAOS_ABLAUF.chips,
      withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }),
    );
    karte.value = withDelay(CHAOS_ABLAUF.karte, withSpring(1, { damping: 16, stiffness: 140 }));
    // Die Regel-Walze: schnell los, immer langsamer, wie die Auslosung der Spiele.
    walzeY.value = withDelay(
      CHAOS_ABLAUF.walze,
      withTiming(1, { duration: CHAOS_ABLAUF.walzeMs, easing: Easing.out(Easing.quad) }),
    );
    text.value = withDelay(CHAOS_ABLAUF.text, withTiming(1, { duration: 300 }));
    spaeter(CHAOS_ABLAUF.landet, () => {
      klang('hammer3');
      haptik('schlag');
    });
    spaeter(CHAOS_ABLAUF.chips + 60, () => klang('chipsPlus'));
    for (const ms of chaosWalzeKlicks())
      spaeter(ms, () => {
        klang('tick');
        haptik('auswahl');
      });
    spaeter(CHAOS_ABLAUF.text, () => {
      klang('karte');
      haptik('erfolg');
    });
    return () => zeiten.forEach(clearTimeout);
    // Nur einmal beim Erscheinen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const wackelStil = useAnimatedStyle(() => ({ transform: [{ translateX: wackeln.value }] }));
  const stempelStil = useAnimatedStyle(() => ({
    opacity: Math.min(1, stempel.value * 3),
    transform: [{ scale: 3 - 2 * stempel.value }, { rotate: `${-14 + 8 * stempel.value}deg` }],
  }));
  const karteStil = useAnimatedStyle(() => ({
    opacity: Math.min(1, karte.value * 2),
    transform: [{ scale: 0.6 + 0.4 * karte.value }],
  }));
  const walzeStil = useAnimatedStyle(() => ({
    transform: [{ translateY: -walzeY.value * (CHAOS_WALZE_LAUF - 1) * KACHEL_HOEHE }],
  }));
  const textStil = useAnimatedStyle(() => ({ opacity: text.value }));
  const frageStil = useAnimatedStyle(() => ({ opacity: 1 - text.value }));

  const werte = chaosWerte();
  return (
    <View
      style={[styles.wurzel, knapp && styles.wurzelKnapp]}
      testID={`chaos-ankuendigung-${regel}`}
    >
      <Animated.View
        style={[
          styles.buehne,
          knapp && styles.buehneKnapp,
          sehrEng && styles.buehneEng,
          wackelStil,
        ]}
        testID="chaos-buehne"
      >
        {vorab ? (
          <Schrift art="ueberschrift" mittig>
            {vorab(t)}
          </Schrift>
        ) : null}
        <View style={styles.chipsEbene} pointerEvents="none">
          {ruhig
            ? null
            : Array.from({ length: CHIPS }, (_, i) => (
                <FliegenderChip key={i} index={i} weg={chips} />
              ))}
        </View>
        <Animated.View
          style={[styles.stempel, sehrEng && styles.stempelEng, stempelStil]}
          accessible
          accessibilityRole="header"
          accessibilityLabel={t('chaos.titel')}
        >
          <LightningIcon size={34} color={textAufFlaeche} weight="fill" />
          <Schrift
            art="titel"
            farbe={textAufFlaeche}
            allowFontScaling={false}
            style={styles.stempelText}
          >
            {t('chaos.titel')}
          </Schrift>
        </Animated.View>
        <Animated.View
          style={[styles.karte, knapp && styles.karteKnapp, karteStil]}
          testID="chaos-regel"
        >
          {/* Fenster der Walze: Die Regeln laufen von unten nach oben durch, die geloste bleibt
              stehen. Links und rechts zeigen Pfeile auf die Mitte. */}
          <View style={styles.fensterZeile}>
            <View style={[styles.pfeil, styles.pfeilLinks]} />
            <View
              style={styles.fenster}
              accessible
              accessibilityLabel={t(`chaos.regel.${regel}.name`)}
            >
              <Animated.View style={walzeStil}>
                {kacheln.map((r, i) => {
                  const Symbol = chaosSymbol[r];
                  return (
                    <View
                      key={i}
                      style={styles.kachel}
                      importantForAccessibility="no-hide-descendants"
                    >
                      <View style={styles.symbol}>
                        <Symbol size={30} color={textAufGold} weight="bold" />
                      </View>
                      <Schrift
                        art="titel"
                        farbe={textAufGold}
                        allowFontScaling={false}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.6}
                        style={styles.kachelText}
                      >
                        {t(`chaos.regel.${r}.name`)}
                      </Schrift>
                    </View>
                  );
                })}
              </Animated.View>
            </View>
            <View style={[styles.pfeil, styles.pfeilRechts]} />
          </View>
          <View>
            {/* Solange die Walze dreht, steht hier die Frage; dann die Regel an ihrer Stelle. */}
            <Animated.View style={[styles.frage, frageStil]} pointerEvents="none">
              <Schrift art="textFett" mittig farbe={textAufGold}>
                {t('chaos.welche')}
              </Schrift>
            </Animated.View>
            <Animated.View style={textStil}>
              <Schrift
                mittig
                farbe={textAufGold}
                accessibilityLiveRegion="polite"
                testID="chaos-regel-text"
              >
                {t(`chaos.regel.${regel}.text`, werte)}
              </Schrift>
            </Animated.View>
          </View>
        </Animated.View>
      </Animated.View>
      {wartetText ? (
        <Schrift mittig gedaempft testID="chaos-wartet">
          {wartetText}
        </Schrift>
      ) : onWeiter ? (
        <Knopf titel={weiterTitel ?? t('partie.weiter')} onPress={onWeiter} testID="chaos-weiter" />
      ) : null}
    </View>
  );
}

/** Ein Chip, der aus der Mitte schräg nach außen fliegt, sich dreht und verblasst. */
function FliegenderChip({ index, weg }: { index: number; weg: SharedValue<number> }) {
  // Feste Richtung je Chip: gleichmäßig im Kreis, leicht versetzt, unterschiedlich weit.
  const winkel = (index / CHIPS) * Math.PI * 2 + (index % 2 ? 0.25 : -0.1);
  const weite = 130 + ((index * 37) % 70);
  const drehung = (index % 2 ? 1 : -1) * (200 + index * 25);
  const stil = useAnimatedStyle(() => ({
    opacity: weg.value === 0 ? 0 : 1 - weg.value * weg.value,
    transform: [
      { translateX: Math.cos(winkel) * weite * weg.value },
      // Leichte Schwerkraft: nach oben raus, dann etwas nach unten.
      { translateY: Math.sin(winkel) * weite * weg.value + 60 * weg.value * weg.value },
      { rotate: `${drehung * weg.value}deg` },
    ],
  }));
  return (
    <Animated.View style={[styles.chip, stil]}>
      <SpielChip groesse={index % 3 === 0 ? 40 : 30} />
    </Animated.View>
  );
}

/**
 * Kleiner Hinweis unter der Spielkarte der Chaos-Runde, damit die Regel beim Joker-Einsetzen
 * noch zu sehen ist.
 */
export function ChaosHinweis({ regel }: { regel: ChaosRegel }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const Symbol = chaosSymbol[regel];
  return (
    <View
      style={[styles.hinweis, { borderColor: farben.text }]}
      testID="chaos-hinweis"
      accessible
      accessibilityLabel={`${t('chaos.titel')} ${t(`chaos.regel.${regel}.name`)}: ${t(`chaos.regel.${regel}.text`, chaosWerte())}`}
    >
      <View style={styles.hinweisSymbol}>
        <Symbol size={22} color={textAufGold} weight="bold" />
      </View>
      {/* Knapp, damit die Spielkarte auch auf kleinen Handys passt; die Regel stand eben groß da. */}
      <Schrift art="textFett" style={styles.hinweisText}>
        {t('chaos.kurz', { name: t(`chaos.regel.${regel}.name`) })}
      </Schrift>
    </View>
  );
}

const styles = StyleSheet.create({
  wurzel: { flex: 1, gap: abstand.m, paddingBottom: abstand.m },
  buehne: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: abstand.xl },
  wurzelKnapp: { gap: abstand.s, paddingBottom: abstand.s },
  buehneKnapp: { gap: abstand.m },
  buehneEng: { gap: abstand.s },
  stempelEng: { paddingVertical: abstand.s },
  karteKnapp: { padding: abstand.m },
  chipsEbene: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: { position: 'absolute' },
  stempel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    paddingHorizontal: abstand.l,
    paddingVertical: abstand.m,
    borderRadius: radius.karte,
    borderBottomWidth: kante.knopf,
    backgroundColor: akzentFlaeche.basis,
    borderBottomColor: akzentFlaeche.kante,
  },
  // Immer eine Zeile, nie „Chaos-“ und „Runde!“ untereinander.
  stempelText: { flexShrink: 0, fontSize: 32, lineHeight: 38 },
  karte: {
    alignSelf: 'stretch',
    marginHorizontal: abstand.m,
    alignItems: 'center',
    gap: abstand.s,
    padding: abstand.l,
    borderRadius: radius.gross,
    borderBottomWidth: kante.knopf,
    backgroundColor: goldFlaeche.basis,
    borderBottomColor: goldFlaeche.kante,
  },
  frage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fensterZeile: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  fenster: {
    flex: 1,
    height: KACHEL_HOEHE,
    overflow: 'hidden',
    borderRadius: radius.kachel,
    borderWidth: 3,
    borderColor: textAufGold,
  },
  kachel: {
    height: KACHEL_HOEHE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.s,
    paddingHorizontal: abstand.s,
  },
  kachelText: { fontSize: 28, lineHeight: 34, flexShrink: 1 },
  symbol: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: textAufGold,
  },
  // Zwei kleine Dreiecke wie die Zunge der Auslosung.
  pfeil: {
    width: 0,
    height: 0,
    borderTopWidth: 10,
    borderBottomWidth: 10,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
  },
  pfeilLinks: { borderLeftWidth: 12, borderLeftColor: textAufGold, marginRight: abstand.xs },
  pfeilRechts: { borderRightWidth: 12, borderRightColor: textAufGold, marginLeft: abstand.xs },
  hinweis: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    paddingVertical: abstand.xs,
    paddingHorizontal: abstand.s,
    borderRadius: radius.kachel,
    borderWidth: 2,
  },
  hinweisSymbol: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: goldFlaeche.basis,
  },
  hinweisText: { flex: 1 },
  wirkung: { gap: abstand.xs },
});

/**
 * Am Stück: Läuft in der Chaos-Runde ein Spiel weiter, gibt es keine Spielkarte. Dann kommt die
 * Ankündigung vor dem Zwischenstand davor; ihr „Weiter“ zeigt den Zwischenstand.
 */
export function ChaosVorZwischenstand({
  chaos,
  vonSelbst = false,
  children,
}: {
  /** Die Chaos-Runde, wenn sie jetzt angekündigt wird (`chaosAnkuendigen`); sonst nichts. */
  chaos: ChaosZustand | null | undefined;
  /** Lobby: geht von selbst weiter (`CHAOS_LESEN_MS`). */
  vonSelbst?: boolean;
  children: ReactNode;
}) {
  const [gesehen, setGesehen] = useState(false);
  if (!gesehen && chaos) {
    return (
      <ChaosAnkuendigung
        regel={chaos.regel}
        vorab={(t) => t('chaos.naechste')}
        onWeiter={() => setGesehen(true)}
        vonSelbst={vonSelbst}
      />
    );
  }
  return <>{children}</>;
}

/** Im Zwischenstand der Chaos-Runde: was die Regel jedem gebracht hat. */
export function ChaosWirkung({ zustand: z }: { zustand: PartieZustand }) {
  const { t } = useTranslation();
  const chaos = chaosDerRunde(z);
  if (!chaos?.wirkung) return null;
  const name = (id: string) => z.spieler.find((s) => s.id === id)?.name ?? '';
  const eintraege = Object.entries(chaos.wirkung).filter(([id, d]) => d !== 0 && name(id));
  return (
    <View style={styles.wirkung} testID="chaos-wirkung">
      <Schrift art="textFett">
        {t('chaos.wirkungTitel', { name: t(`chaos.regel.${chaos.regel}.name`) })}
      </Schrift>
      {eintraege.length === 0 ? <Schrift>{t('chaos.nichts')}</Schrift> : null}
      {eintraege.map(([id, d]) => (
        <Schrift key={id}>
          {t(d > 0 ? 'chaos.wirkungPlus' : 'chaos.wirkungMinus', {
            name: name(id),
            betrag: Math.abs(d).toLocaleString('de-DE'),
          })}
        </Schrift>
      ))}
    </View>
  );
}
