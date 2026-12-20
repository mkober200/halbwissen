import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { jokerTimer } from '@/engine/joker';
import { CHIPTURM } from '@/engine/scoring';
import { TIMER_MS } from '@/engine/timer';
import type { SpielerId } from '@/engine/typen';
import { useJokerWirkung } from '@/partie/ui/JokerKontext';
import {
  ChipDelta,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Avatar } from '@/ui/Avatar';
import { CHIP_FARBEN, ChipSeite } from '@/ui/ChipSeite';
import { useKlang } from '@/ui/klang';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { Timer } from '@/ui/Timer';
import { abstand, radius, spieltisch } from '@/ui/tokens';
import { useBewegungReduziert, useHaptik } from '@/ui/zugang';
import { chipturm, type ChipturmAktion, type ChipturmZustand, type Turm } from '../logic';

type Props = RundenProps<ChipturmZustand, ChipturmAktion>;

/** Höhe eines Chips im Bild, in pt. */
const CHIP_HOEHE = 14;
/** Abstand des gleitenden Chips vom oberen Rand und des Turms vom unteren Rand, in pt. */
const OBEN = 22;
const BODEN = 24;
/** Geschwindigkeit in Einheiten pro Sekunde: am Anfang ruhig, mit jedem Chip schneller. */
function tempo(hoehe: number): number {
  return Math.min(90 + hoehe * 8, 260);
}

/**
 * Chipturm (DECISIONS.md): Erst wettet jeder geheim, wer am höchsten baut. Dann baut reihum
 * jeder 20 Sekunden lang, offen, alle schauen zu.
 */
export function ChipturmRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = chipturm.schritt(z);
  const am = schritt.offen[0];

  if (z.schritt === 'wetten' && am) {
    return (
      <Reihum
        key={`ct-wette-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Wetten {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'bauen' && am) return <Zug key={`ct-zug-${am}`} {...props} wer={am} />;
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="ct-aufloesung">
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

function Wetten({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  const nameVon = (id: SpielerId | null) => (id ? spielerMitId(spieler, id).name : '');
  return (
    <SiegerwetteEingabe
      spieler={teilnehmer}
      chips={spielerMitId(spieler, wer).chips}
      frage={t('chipturm.wetteFrage')}
      knopf={(wette) =>
        wette.einsatz > 0 && wette.auf
          ? t('chipturm.setzenMit', { betrag: wette.einsatz, name: nameVon(wette.auf) })
          : t('chipturm.setzenOhne')
      }
      onAbgeben={(wette) => senden({ typ: 'wette', spieler: wer, ...wette })}
    />
  );
}

/** Der Turm des letzten Spielers, der schon fertig ist, für die Ansage vor dem nächsten Zug. */
function letzterFertiger(z: ChipturmZustand): SpielerId | null {
  const fertige = z.teilnehmer.filter((id) => z.tuerme[id]?.fertig);
  return fertige[fertige.length - 1] ?? null;
}

/** Der höchste Turm der anderen, die schon fertig sind (für die goldene Linie). */
function rekordVon(
  z: ChipturmZustand,
  spieler: Props['spieler'],
  wer: SpielerId,
): { name: string; hoehe: number } | null {
  let bester: { name: string; hoehe: number } | null = null;
  for (const id of z.teilnehmer) {
    const turm = z.tuerme[id];
    if (id === wer || !turm?.fertig || turm.hoehe === 0) continue;
    if (!bester || turm.hoehe > bester.hoehe) {
      bester = { name: spielerMitId(spieler, id).name, hoehe: turm.hoehe };
    }
  }
  return bester;
}

/** Ein Zug: erst das Handy weitergeben und starten, dann 20 s bauen. */
function Zug(props: Props & { wer: SpielerId }) {
  const { zustand: z, spieler, pausiert, senden, wer } = props;
  const { t } = useTranslation();
  const { halbiert } = useJokerWirkung();
  const [gestartet, setGestartet] = useState(false);
  const s = spielerMitId(spieler, wer);
  const turm = z.tuerme[wer];
  if (!turm) return null;

  if (!gestartet) {
    const vorher = letzterFertiger(z);
    return (
      <View style={styles.block} testID="ct-bereit">
        {vorher ? (
          <Schrift gedaempft>
            {t('chipturm.vorher', {
              name: spielerMitId(spieler, vorher).name,
              hoehe: t('chipturm.hoehe', { count: z.tuerme[vorher]?.hoehe ?? 0 }),
            })}
          </Schrift>
        ) : null}
        <View style={styles.dran}>
          <Avatar wahl={s.avatar} groesse={56} />
          <Schrift art="titel" style={styles.flex}>
            {t('chipturm.bereit', { name: s.name })}
          </Schrift>
        </View>
        <Schrift>{t('chipturm.bereitText')}</Schrift>
        <Knopf
          titel={t('chipturm.los', { name: s.name })}
          onPress={() => setGestartet(true)}
          testID="ct-start"
        />
      </View>
    );
  }

  const dauer = jokerTimer(TIMER_MS.chipturm, wer, halbiert) ?? TIMER_MS.chipturm;
  return (
    <View style={styles.zug} testID={`ct-zug-${wer}`}>
      <View style={styles.dran}>
        <Avatar wahl={s.avatar} groesse={40} />
        <View style={styles.flex}>
          <Schrift art="ueberschrift" numberOfLines={1}>
            {s.name}
          </Schrift>
          <Schrift art="textFett" testID="ct-hoehe" accessibilityLiveRegion="polite">
            {t('chipturm.hoehe', { count: turm.hoehe })}
          </Schrift>
        </View>
        <Timer
          dauerMs={dauer}
          laeuft={!pausiert}
          onAbgelaufen={() => senden({ typ: 'fertig', spieler: wer })}
          groesse={56}
          testID="ct-timer"
        />
      </View>
      <Spielfeld
        turm={turm}
        laeuft={!pausiert}
        rekord={rekordVon(z, spieler, wer)}
        onFallen={(versatz) => senden({ typ: 'chip', spieler: wer, versatz })}
      />
    </View>
  );
}

/** Ein Rest, der beim Danebenfallen über den Rand kippt und vom Tisch fällt. */
type Rest = {
  id: number;
  links: number;
  breite: number;
  ebene: number;
  farbe: string;
  seite: 1 | -1;
};

/**
 * Das Spielfeld, ein Spieltisch aus grünem Filz mit Holzrand (DECISIONS.md): Der Chip gleitet
 * oben hin und her, ein Tipp irgendwo lässt ihn fallen. Er landet mit einem Klack, was übersteht,
 * kippt herunter. Die Engine bekommt nur den Abstand zur Mitte des Turms.
 */
function Spielfeld({
  turm,
  laeuft,
  rekord,
  onFallen,
}: {
  turm: Turm;
  laeuft: boolean;
  /** Der bisher höchste Turm dieser Runde, als goldene Linie. */
  rekord: { name: string; hoehe: number } | null;
  onFallen: (versatz: number) => void;
}) {
  const { t } = useTranslation();
  const klang = useKlang();
  const haptik = useHaptik();
  const [feld, setFeld] = useState({ breite: 0, hoehe: 0 });
  // Position der Chip-Mitte in Einheiten; Richtung +1 oder −1.
  const [x, setX] = useState(-CHIPTURM.feldBreite / 2);
  const lage = useRef({ x: -CHIPTURM.feldBreite / 2, richtung: 1 });
  const [reste, setReste] = useState<Rest[]>([]);
  const [perfekt, setPerfekt] = useState(0);
  const restZaehler = useRef(0);

  useEffect(() => {
    if (!laeuft) return;
    let rahmen = 0;
    let zuletzt: number | null = null;
    const schritt = (jetzt: number) => {
      const dt = zuletzt === null ? 0 : (jetzt - zuletzt) / 1000;
      zuletzt = jetzt;
      const rand = CHIPTURM.feldBreite / 2;
      let neu = lage.current.x + lage.current.richtung * tempo(turm.hoehe) * dt;
      if (neu > rand) {
        neu = 2 * rand - neu;
        lage.current.richtung = -1;
      } else if (neu < -rand) {
        neu = -2 * rand - neu;
        lage.current.richtung = 1;
      }
      lage.current.x = neu;
      setX(neu);
      rahmen = requestAnimationFrame(schritt);
    };
    rahmen = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(rahmen);
  }, [laeuft, turm.hoehe]);

  const masstab = feld.breite / CHIPTURM.feldBreite;
  const inPt = (einheiten: number) => einheiten * masstab;
  const mitteZuLinks = (mitte: number, breite: number) =>
    inPt(mitte + CHIPTURM.feldBreite / 2 - breite / 2);
  // So viele Chips passen unter den gleitenden Chip; ältere rutschen unten aus dem Bild.
  const sichtbar = Math.max(4, Math.floor((feld.hoehe - OBEN - BODEN) / CHIP_HOEHE) - 3);
  const versteckt = Math.max(0, turm.stapel.length - sichtbar);
  const sichtbare = turm.stapel.slice(versteckt);
  const ebeneZuUnten = (ebene: number) => BODEN + ebene * CHIP_HOEHE;
  const gleiterOben = OBEN;
  const gleiterUnten = feld.hoehe - OBEN - CHIP_HOEHE;
  const rekordEbene = rekord ? rekord.hoehe - versteckt : -1;

  const fallenLassen = () => {
    const versatz = Math.round((lage.current.x - turm.mitte) * 10) / 10;
    const abstand = Math.abs(versatz);
    const ebene = sichtbare.length;
    const farbe = CHIP_FARBEN[turm.stapel.length % CHIP_FARBEN.length]!;
    if (abstand <= CHIPTURM.genau) {
      if (turm.hoehe > 0) setPerfekt((n) => n + 1);
    } else {
      // Der Teil, der nicht auf dem Turm liegt, kippt herunter.
      const breite = Math.min(abstand, turm.breite);
      const seite = versatz > 0 ? 1 : -1;
      const links =
        seite > 0 ? lage.current.x + turm.breite / 2 - breite : lage.current.x - turm.breite / 2;
      restZaehler.current += 1;
      const rest: Rest = { id: restZaehler.current, links, breite, ebene, farbe, seite };
      setReste((alt) => [...alt.slice(-3), rest]);
    }
    if (abstand < turm.breite) {
      // Landet: kurzer Klack, wenn der Chip aufsetzt.
      setTimeout(() => {
        klang('chip');
        haptik('tipp');
      }, LANDEN_MS);
    }
    onFallen(versatz);
    // Der nächste Chip kommt wieder vom Rand.
    lage.current = { x: -CHIPTURM.feldBreite / 2, richtung: 1 };
    setX(lage.current.x);
  };

  return (
    <View style={styles.tisch}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('chipturm.feld')}
        accessibilityHint={t('chipturm.tippen')}
        disabled={!laeuft}
        onPress={fallenLassen}
        onLayout={(e: LayoutChangeEvent) =>
          setFeld({ breite: e.nativeEvent.layout.width, hoehe: e.nativeEvent.layout.height })
        }
        style={styles.filz}
        testID="ct-feld"
      >
        {/* Die Linie auf dem Filz wie auf einem Spieltisch. */}
        <View style={styles.tischLinie} pointerEvents="none" />
        {feld.breite > 0 ? (
          <>
            {/* Schatten des Turms auf dem Filz. */}
            <View
              style={[
                styles.schatten,
                {
                  left: mitteZuLinks(0, CHIPTURM.startBreite * 1.15),
                  width: inPt(CHIPTURM.startBreite * 1.15),
                },
              ]}
            />
            {rekord && rekordEbene > 0 && rekordEbene <= sichtbar ? (
              <View
                style={[styles.rekord, { bottom: ebeneZuUnten(rekordEbene) }]}
                pointerEvents="none"
                testID="ct-rekord"
              >
                <Schrift art="klein" style={styles.rekordText}>
                  {t('chipturm.rekord', { name: rekord.name, count: rekord.hoehe })}
                </Schrift>
              </View>
            ) : null}
            {sichtbare.map((l, i) => {
              const index = versteckt + i;
              const chip = (
                <ChipSeite
                  breite={inPt(l.breite)}
                  hoehe={CHIP_HOEHE}
                  farbe={CHIP_FARBEN[index % CHIP_FARBEN.length]!}
                  versatz={index}
                />
              );
              const stil = {
                bottom: ebeneZuUnten(i),
                left: mitteZuLinks(l.mitte, l.breite),
              };
              // Der oberste Chip fällt von oben auf den Turm.
              return i === sichtbare.length - 1 ? (
                <Landung key={index} stil={stil} fallhoehe={gleiterUnten - ebeneZuUnten(i)}>
                  {chip}
                </Landung>
              ) : (
                <View key={index} style={[styles.lage, stil]}>
                  {chip}
                </View>
              );
            })}
            {reste.map((r) => (
              <Herunterfallen
                key={r.id}
                rest={r}
                stil={{
                  bottom: ebeneZuUnten(r.ebene),
                  left: mitteZuLinks(r.links + r.breite / 2, r.breite),
                }}
                breite={inPt(r.breite)}
                onFertig={() => setReste((alt) => alt.filter((a) => a.id !== r.id))}
              />
            ))}
            {perfekt > 0 ? (
              <Perfekt key={perfekt} unten={ebeneZuUnten(sichtbare.length) + abstand.s} />
            ) : null}
            {/* Der gleitende Chip, so breit wie der oberste Chip des Turms. */}
            <View style={[styles.lage, { top: gleiterOben, left: mitteZuLinks(x, turm.breite) }]}>
              <ChipSeite
                breite={inPt(turm.breite)}
                hoehe={CHIP_HOEHE}
                farbe={CHIP_FARBEN[turm.stapel.length % CHIP_FARBEN.length]!}
                versatz={turm.stapel.length}
              />
            </View>
          </>
        ) : null}
      </Pressable>
    </View>
  );
}

/** Wie lange ein Chip vom Gleiter bis auf den Turm braucht. */
const LANDEN_MS = 140;

function Landung({
  stil,
  fallhoehe,
  children,
}: {
  stil: { bottom: number; left: number };
  fallhoehe: number;
  children: React.ReactNode;
}) {
  const reduziert = useBewegungReduziert();
  const y = useSharedValue(reduziert ? 0 : -Math.max(0, fallhoehe));
  useEffect(() => {
    y.set(withTiming(0, { duration: LANDEN_MS, easing: Easing.in(Easing.quad) }));
  }, [y]);
  const animiert = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return <Animated.View style={[styles.lage, stil, animiert]}>{children}</Animated.View>;
}

function Herunterfallen({
  rest,
  stil,
  breite,
  onFertig,
}: {
  rest: Rest;
  stil: { bottom: number; left: number };
  breite: number;
  onFertig: () => void;
}) {
  const reduziert = useBewegungReduziert();
  const p = useSharedValue(0);
  const fertig = useRef(onFertig);
  useEffect(() => {
    fertig.current = onFertig;
  }, [onFertig]);
  useEffect(() => {
    p.set(withTiming(1, { duration: reduziert ? 300 : 750, easing: Easing.in(Easing.quad) }));
    const zeit = setTimeout(() => fertig.current(), reduziert ? 320 : 780);
    return () => clearTimeout(zeit);
  }, [p, reduziert]);
  const animiert = useAnimatedStyle(() =>
    reduziert
      ? { opacity: 1 - p.get() }
      : {
          opacity: p.get() < 0.7 ? 1 : (1 - p.get()) / 0.3,
          transform: [
            { translateX: rest.seite * p.get() * 40 },
            { translateY: p.get() * 420 },
            { rotate: `${rest.seite * p.get() * 70}deg` },
          ],
        },
  );
  return (
    <Animated.View style={[styles.lage, stil, animiert]} pointerEvents="none">
      <ChipSeite breite={breite} hoehe={CHIP_HOEHE} farbe={rest.farbe} versatz={rest.id} />
    </Animated.View>
  );
}

/** „Perfekt!“ steigt kurz über dem Turm auf, wenn ein Chip genau trifft. */
function Perfekt({ unten }: { unten: number }) {
  const { t } = useTranslation();
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withTiming(1, { duration: 900 }));
  }, [p]);
  const animiert = useAnimatedStyle(() => ({
    opacity: p.get() < 0.6 ? 1 : (1 - p.get()) / 0.4,
    transform: [{ translateY: -p.get() * 30 }],
  }));
  return (
    <Animated.View
      style={[styles.perfekt, { bottom: unten }, animiert]}
      pointerEvents="none"
      testID="ct-perfekt"
    >
      <Schrift art="ueberschrift" style={styles.perfektText}>
        {t('chipturm.perfekt')}
      </Schrift>
    </Animated.View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const e = z.ergebnis;
  if (!e) return null;
  const reihenfolge = [...z.teilnehmer].sort((a, b) => (e.hoehen[b] ?? 0) - (e.hoehen[a] ?? 0));
  const namen = e.erste.map((id) => spielerMitId(spieler, id).name).join(', ');
  return (
    <View style={styles.block} testID="aufloesung">
      <Schrift art="ueberschrift" accessibilityRole="header">
        {e.erste.length === 0 ? t('chipturm.niemand') : `${t('chipturm.hoechster')}: ${namen}`}
      </Schrift>
      {reihenfolge.map((id) => {
        const s = spielerMitId(spieler, id);
        const wette = e.wetten[id];
        const teile = [t('chipturm.hoehe', { count: e.hoehen[id] ?? 0 })];
        if (e.zweite.includes(id)) teile.push(t('chipturm.zweiter'));
        if (wette && wette.auf && wette.einsatz > 0) {
          teile.push(
            t('chipturm.gesetztAuf', {
              betrag: wette.einsatz,
              name: spielerMitId(spieler, wette.auf).name,
            }),
          );
        }
        return (
          <SpielerZeile
            key={id}
            name={s.name}
            avatar={s.avatar}
            zusatz={teile.join(' · ')}
            hinten={<ChipDelta betrag={e.chips[id] ?? 0} spieler={id} />}
            hervorgehoben={e.erste.includes(id)}
          />
        );
      })}
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  zug: { flex: 1, gap: abstand.m },
  dran: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
  tisch: {
    flex: 1,
    minHeight: 320,
    padding: 8,
    borderRadius: radius.karte,
    backgroundColor: spieltisch.holz,
  },
  filz: {
    flex: 1,
    borderRadius: radius.karte - 6,
    overflow: 'hidden',
    backgroundColor: spieltisch.filz,
  },
  tischLinie: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    bottom: 10,
    borderWidth: 2,
    borderRadius: radius.karte - 12,
    borderColor: spieltisch.linie,
  },
  lage: { position: 'absolute' },
  schatten: {
    position: 'absolute',
    bottom: BODEN - 6,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  rekord: {
    position: 'absolute',
    left: 14,
    right: 14,
    borderTopWidth: 2,
    borderStyle: 'dashed',
    borderColor: spieltisch.rekord,
    alignItems: 'flex-end',
  },
  rekordText: { color: spieltisch.schrift, marginTop: -20 },
  perfekt: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  perfektText: { color: spieltisch.schrift },
});
