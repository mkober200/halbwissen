import { staffelSatz } from '@/partie/staffelText';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type GestureResponderEvent,
  type HostInstance,
  type LayoutChangeEvent,
  StyleSheet,
  View,
} from 'react-native';
import Svg from 'react-native-svg';

import { RUHIGE_HAND } from '@/engine/scoring';
import type { SpielerId } from '@/engine/typen';
import {
  BandBlock,
  Bereit,
  ChipDelta,
  ErgebnisKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
  Zeilen,
  Block,
} from '@/partie/ui/gemeinsam';
import { GleichstandHinweis, wettText } from '@/partie/ui/Gleichstand';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Avatar } from '@/ui/Avatar';
import { Kreis } from '@/ui/Formen';
import { HalbChip } from '@/ui/HalbChip';
import { Schrift } from '@/ui/Schrift';
import { useScrollSperre } from '@/ui/Scrollflaeche';
import { useTheme } from '@/ui/theme';
import { abstand, harteKante, radius, spieltisch } from '@/ui/tokens';
import { NUR_DAS_SPIEL_ZIEHT } from '@/ui/webBeruehrung';
import { useHaptik } from '@/ui/zugang';
import { aboNeigung, erlaubeSensor, pruefeSensor, type SensorStand } from './neigung';
import {
  angezeigteZeit,
  type Pfad,
  ruhigeHand,
  type RuhigeHandAktion,
  type RuhigeHandZustand,
  zielBei,
} from '../logic';

type Props = RundenProps<RuhigeHandZustand, RuhigeHandAktion>;

/** Radien als Anteil der Feldbreite. Drin ist, wessen Mitte im inneren Kreis liegt. */
const ZIEL_R = 0.15;
const CHIP_R = 0.075;
/** Das Feld nutzt die freie Höhe, höchstens anderthalbmal so hoch wie breit. */
const HOCH_MAX = 1.5;
const DRIN_R = ZIEL_R - CHIP_R * 0.3;
/** Wie stark Neigen beschleunigt (Feldbreiten pro s² und g) und wie schnell es bremst. */
const BESCHLEUNIGUNG = 2.4;
const BREMSE = 2.5;
/** Ohne Bewegungssensor folgt der Chip dem Finger so schnell (pro s). */
const FINGER_ZUG = 6;
const COUNTDOWN_S = 3;
/** So lange steht das Ergebnis, bevor es weitergeht. */
const ERGEBNIS_MS = 1800;

const jetzt = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

const sekunden = (ms: number) => (angezeigteZeit(ms) / 1000).toFixed(1).replace('.', ',');

/**
 * Ruhige Hand (DECISIONS.md): Erst wettet jeder geheim, wer am längsten im Ziel bleibt. Dann ist
 * reihum jeder 10 Sekunden dran und hält den Chip durch Neigen im wandernden Ziel.
 */
export function RuhigeHandRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = ruhigeHand.schritt(z);
  const am = schritt.offen[0];
  if (z.schritt === 'wetten' && am) {
    return (
      <Reihum
        key={`rh-wette-${am}`}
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
  if (z.schritt === 'spielen' && am) return <Zug key={`rh-${am}`} {...props} wer={am} />;
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="rh-aufloesung">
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
      frage={t('ruhigeHand.wetteFrage')}
      knopf={(wette) =>
        wette.einsatz > 0 && wette.auf
          ? t('ruhigeHand.setzenMit', { betrag: wette.einsatz, name: nameVon(wette.auf) })
          : t('ruhigeHand.setzenOhne')
      }
      onAbgeben={(wette) => senden({ typ: 'wette', spieler: wer, ...wette })}
    />
  );
}

/** Steht ein Bewegungssensor zur Verfügung? `null`, solange es noch nicht feststeht. */
function useSensor(): [SensorStand | null, (stand: SensorStand) => void] {
  const [stand, setStand] = useState<SensorStand | null>(null);
  useEffect(() => {
    let aktiv = true;
    void pruefeSensor().then((s) => aktiv && setStand(s));
    return () => {
      aktiv = false;
    };
  }, []);
  return [stand, setStand];
}

type Phase = 'bereit' | 'countdown' | 'spielen' | 'ergebnis';

function Zug({ zustand: z, spieler, pausiert, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const [sensor, setSensor] = useSensor();
  const [phase, setPhase] = useState<Phase>('bereit');
  const [ergebnis, setErgebnis] = useState(0);
  const s = spielerMitId(spieler, wer);

  const ende = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (ende.current) clearTimeout(ende.current);
    },
    [],
  );

  if (phase === 'bereit' && sensor === 'erlaubnis') {
    // Web-App auf dem iPhone: Safari fragt einmal, ob die Seite die Neigung lesen darf. Die Frage
    // kommt nur beim Loslassen eines Tipps, darum hier ohne „sofort“. Danach geht es direkt los.
    return (
      <Bereit
        spieler={s}
        titel={t('ruhigeHand.bereit', { name: s.name })}
        text={[t('ruhigeHand.bereitText'), t('ruhigeHand.erlaubnisText')].join(' ')}
        fett={staffelSatz(t, RUHIGE_HAND.besterBonus, z.teilnehmer.length)}
        knopf={t('ruhigeHand.bewegungErlauben')}
        sofort={false}
        onLos={() => {
          void erlaubeSensor().then((ja) => {
            setSensor(ja ? 'da' : 'fehlt');
            setPhase('countdown');
          });
        }}
        // Lobby: Läuft die Zeit ab, ohne dass jemand tippt, geht es mit dem Finger los.
        onAbgelaufen={() => {
          setSensor('fehlt');
          setPhase('countdown');
        }}
        deaktiviert={pausiert}
        testID="rh-bereit"
        knopfTestID="rh-erlauben"
      />
    );
  }

  if (phase === 'bereit') {
    return (
      <Bereit
        spieler={s}
        titel={t('ruhigeHand.bereit', { name: s.name })}
        text={[
          t('ruhigeHand.bereitText'),
          ...(sensor === 'fehlt' ? [t('ruhigeHand.ohneSensor')] : []),
        ].join(' ')}
        fett={staffelSatz(t, RUHIGE_HAND.besterBonus, z.teilnehmer.length)}
        knopf={t('ruhigeHand.los', { name: s.name })}
        onLos={() => setPhase('countdown')}
        deaktiviert={pausiert || sensor === null}
        testID="rh-bereit"
        knopfTestID="rh-start"
      />
    );
  }

  return (
    <View style={styles.zug} testID={`rh-zug-${wer}`}>
      <BandBlock>
        <View style={styles.dran}>
          <Avatar wahl={s.avatar} groesse={44} stimmung="dran" />
          <Schrift art="ueberschrift" numberOfLines={1} style={styles.flex}>
            {s.name}
          </Schrift>
        </View>
      </BandBlock>
      <Spielfeld
        pfad={z.pfad}
        phase={phase}
        mitSensor={sensor === 'da'}
        pausiert={pausiert}
        onCountdownVorbei={() => setPhase('spielen')}
        onFertig={(drinMs) => {
          setErgebnis(drinMs);
          setPhase('ergebnis');
          ende.current = setTimeout(
            () => senden({ typ: 'ergebnis', spieler: wer, drinMs }),
            ERGEBNIS_MS,
          );
        }}
      />
      {phase === 'ergebnis' ? (
        <Schrift art="ueberschrift" testID="rh-ergebnis" accessibilityLiveRegion="assertive">
          {t('ruhigeHand.zeit', { sekunden: sekunden(ergebnis) })}
        </Schrift>
      ) : null}
    </View>
  );
}

/**
 * Das Spielfeld: ein Spieltisch aus Filz mit Holzrand. Das Ziel wandert auf seiner Bahn, der Chip
 * rollt in die Richtung, in die das Handy geneigt ist. Ohne Sensor (Web) folgt er dem Finger.
 */
function Spielfeld({
  pfad,
  phase,
  mitSensor,
  pausiert,
  onCountdownVorbei,
  onFertig,
}: {
  pfad: Pfad;
  phase: Phase;
  mitSensor: boolean;
  pausiert: boolean;
  onCountdownVorbei: () => void;
  onFertig: (drinMs: number) => void;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const haptik = useHaptik();
  const sperre = useScrollSperre();
  const [mass, setMass] = useState({ breite: 0, hoehe: 0 });
  const [platz, setPlatz] = useState({ breite: 0, hoehe: 0 });
  const breite = mass.breite;
  /** Feldhöhe in Feldbreiten: x läuft von 0 bis 1, y von 0 bis `hoch`. */
  const hoch = breite > 0 ? Math.min(HOCH_MAX, Math.max(1, mass.hoehe / breite)) : 1;
  const hochRef = useRef(hoch);
  useEffect(() => {
    hochRef.current = hoch;
  }, [hoch]);
  const [bild, setBild] = useState({
    chip: { x: 0.5, y: 0.5 },
    ziel: zielBei(pfad, 0),
    drin: false,
  });
  const [anzeige, setAnzeige] = useState({ rest: COUNTDOWN_S, drinMs: 0 });

  // Alles, was sich pro Bild ändert, liegt in einer Ref; der Zustand nur fürs Zeichnen.
  const lauf = useRef({
    chip: { x: 0.5, y: 0.5 },
    tempo: { x: 0, y: 0 },
    neigung: { x: 0, y: 0 },
    finger: null as { x: number; y: number } | null,
    countdownMs: 0,
    spielMs: 0,
    drinMs: 0,
    drin: false,
    fertig: false,
  });
  const rueckrufe = useRef({ onCountdownVorbei, onFertig });
  useEffect(() => {
    rueckrufe.current = { onCountdownVorbei, onFertig };
  });

  // Bewegungssensor: Neigung in Bildschirmrichtung (x nach rechts, y nach unten).
  useEffect(() => {
    if (!mitSensor) return;
    return aboNeigung((neigung) => {
      lauf.current.neigung = neigung;
    });
  }, [mitSensor]);

  useEffect(() => {
    if (pausiert || (phase !== 'countdown' && phase !== 'spielen')) return;
    let rahmen = 0;
    let zuletzt: number | null = null;
    const schritt = () => {
      const zeit = jetzt();
      const dt = zuletzt === null ? 0 : Math.min(0.05, (zeit - zuletzt) / 1000);
      zuletzt = zeit;
      const l = lauf.current;
      if (phase === 'countdown') {
        // Bis zum Start liegt der Chip in der Mitte des Felds.
        l.chip = { x: 0.5, y: hochRef.current / 2 };
        const start = zielBei(pfad, 0);
        setBild({
          chip: { ...l.chip },
          ziel: { x: start.x, y: start.y * hochRef.current },
          drin: false,
        });
        l.countdownMs += dt * 1000;
        const rest = Math.ceil(COUNTDOWN_S - l.countdownMs / 1000);
        setAnzeige((a) => (a.rest === rest ? a : { ...a, rest }));
        if (rest <= 0) {
          rueckrufe.current.onCountdownVorbei();
          return;
        }
      } else {
        // Der Chip rollt: Neigung beschleunigt, Reibung bremst; ohne Sensor zieht der Finger.
        if (mitSensor) {
          l.tempo.x += (l.neigung.x * BESCHLEUNIGUNG - l.tempo.x * BREMSE) * dt;
          l.tempo.y += (l.neigung.y * BESCHLEUNIGUNG - l.tempo.y * BREMSE) * dt;
        } else if (l.finger) {
          l.tempo.x = (l.finger.x - l.chip.x) * FINGER_ZUG;
          l.tempo.y = (l.finger.y - l.chip.y) * FINGER_ZUG;
        } else {
          l.tempo = { x: 0, y: 0 };
        }
        l.chip.x += l.tempo.x * dt;
        l.chip.y += l.tempo.y * dt;
        // Am Holzrand prallt der Chip ab und verliert Schwung.
        for (const achse of ['x', 'y'] as const) {
          if (l.chip[achse] < CHIP_R) {
            l.chip[achse] = CHIP_R;
            l.tempo[achse] = Math.abs(l.tempo[achse]) * 0.3;
          } else if (l.chip[achse] > (achse === 'x' ? 1 : hochRef.current) - CHIP_R) {
            l.chip[achse] = (achse === 'x' ? 1 : hochRef.current) - CHIP_R;
            l.tempo[achse] = -Math.abs(l.tempo[achse]) * 0.3;
          }
        }
        const roh = zielBei(pfad, l.spielMs);
        const ziel = { x: roh.x, y: roh.y * hochRef.current };
        const drin = Math.hypot(l.chip.x - ziel.x, l.chip.y - ziel.y) < DRIN_R;
        if (drin) l.drinMs += dt * 1000;
        if (drin !== l.drin && !drin) haptik('tipp');
        l.drin = drin;
        l.spielMs += dt * 1000;
        setBild({ chip: { ...l.chip }, ziel, drin });
        const rest = Math.max(0, Math.ceil((RUHIGE_HAND.dauerMs - l.spielMs) / 1000));
        // Gerundet wie das Ergebnis darunter: Sonst stand oben „0,6 s“ und unten „0,7 s“
        // (Lobby-Test 25.12., B10).
        const drinMs = angezeigteZeit(l.drinMs);
        setAnzeige((a) => (a.rest === rest && a.drinMs === drinMs ? a : { rest, drinMs }));
        if (l.spielMs >= RUHIGE_HAND.dauerMs && !l.fertig) {
          l.fertig = true;
          haptik('erfolg');
          rueckrufe.current.onFertig(Math.min(RUHIGE_HAND.dauerMs, Math.round(l.drinMs)));
          return;
        }
      }
      rahmen = requestAnimationFrame(schritt);
    };
    rahmen = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(rahmen);
  }, [phase, pausiert, mitSensor, pfad, haptik]);

  const feldRef = useRef<HostInstance>(null);
  const feldLage = useRef({ x: 0, y: 0 });
  const fingerBei = (e: GestureResponderEvent) => {
    if (mitSensor || breite === 0) return;
    lauf.current.finger = {
      x: (e.nativeEvent.pageX - feldLage.current.x) / breite,
      y: (e.nativeEvent.pageY - feldLage.current.y) / breite,
    };
  };
  const messen = () =>
    feldRef.current?.measureInWindow((x, y) => {
      feldLage.current = { x, y };
    });

  const px = (anteil: number) => anteil * breite;
  const zielFarbe = bild.drin ? farben.richtig : spieltisch.schrift;

  return (
    <View style={styles.spalte}>
      <View style={styles.anzeige}>
        <Schrift art="textFett" testID="rh-drin" accessibilityLiveRegion="polite">
          {t('ruhigeHand.imZiel', { sekunden: sekunden(anzeige.drinMs) })}
        </Schrift>
        <Schrift art="textFett" testID="rh-rest">
          {phase === 'spielen' ? t('ruhigeHand.rest', { sekunden: anzeige.rest }) : ' '}
        </Schrift>
      </View>
      <View
        style={styles.platz}
        onLayout={(e: LayoutChangeEvent) => {
          const { width, height } = e.nativeEvent.layout;
          setPlatz({ breite: width, hoehe: height });
        }}
      >
        <View
          style={[
            styles.tisch,
            platz.breite > 0
              ? { height: Math.max(platz.breite, Math.min(platz.hoehe, platz.breite * HOCH_MAX)) }
              : styles.quadrat,
          ]}
        >
          <View
            style={[styles.filz, NUR_DAS_SPIEL_ZIEHT]}
            accessible
            accessibilityLabel={t('ruhigeHand.feld')}
            ref={feldRef}
            onLayout={(e: LayoutChangeEvent) => {
              const { width, height } = e.nativeEvent.layout;
              setMass({ breite: width, hoehe: height });
              messen();
            }}
            onStartShouldSetResponder={() => !mitSensor}
            onMoveShouldSetResponder={() => !mitSensor}
            onResponderGrant={(e) => {
              sperre(true);
              messen();
              fingerBei(e);
            }}
            onResponderMove={fingerBei}
            onResponderTerminationRequest={() => false}
            onResponderTerminate={() => {
              sperre(false);
              lauf.current.finger = null;
            }}
            onResponderRelease={() => {
              sperre(false);
              lauf.current.finger = null;
            }}
            testID="rh-feld"
          >
            {breite > 0 ? (
              <>
                <Svg width={breite} height={mass.hoehe} pointerEvents="none">
                  {/* Das Ziel: ein Ring mit leichter Fläche. */}
                  <Kreis
                    cx={px(bild.ziel.x)}
                    cy={px(bild.ziel.y)}
                    r={px(ZIEL_R)}
                    fill={zielFarbe}
                    fillOpacity={bild.drin ? 0.35 : 0.15}
                    stroke={zielFarbe}
                    strokeWidth={4}
                  />
                  {/* Schatten des Chips */}
                  <Kreis
                    cx={px(bild.chip.x)}
                    cy={px(bild.chip.y) + 3}
                    r={px(CHIP_R)}
                    fill="#000"
                    fillOpacity={0.25}
                  />
                </Svg>
                {/* Der Chip: das Markenzeichen mit Schriftzug HALBWISSEN, wie auf dem Startbildschirm. */}
                <View
                  pointerEvents="none"
                  style={[
                    styles.chip,
                    { left: px(bild.chip.x - CHIP_R), top: px(bild.chip.y - CHIP_R) },
                  ]}
                >
                  <HalbChip groesse={px(2 * CHIP_R)} />
                </View>
              </>
            ) : null}
            {phase === 'countdown' ? (
              <View style={styles.countdown} pointerEvents="none">
                <Schrift
                  art="titel"
                  farbe={spieltisch.schrift}
                  style={styles.countdownZahl}
                  testID="rh-countdown"
                >
                  {String(Math.max(1, anzeige.rest))}
                </Schrift>
              </View>
            ) : null}
          </View>
        </View>
      </View>
      {!mitSensor && phase !== 'ergebnis' ? (
        <Schrift gedaempft>{t('ruhigeHand.fingerHinweis')}</Schrift>
      ) : null}
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const e = z.ergebnis;
  if (!e) return null;
  const zeit = (id: SpielerId) => e.zeiten[id] ?? -1;
  const reihe = [...z.teilnehmer].sort((a, b) => zeit(b) - zeit(a));
  const namen = e.erste.map((id) => spielerMitId(spieler, id).name).join(', ');
  return (
    <Block testID="aufloesung">
      <ErgebnisKopf
        wert={e.erste.length > 0 ? t('ruhigeHand.ruhigste', { namen }) : t('ruhigeHand.niemand')}
        klein
      />
      <GleichstandHinweis vorn={e.erste} spieler={spieler} />
      <Zeilen>
        {reihe.map((id) => {
          const p = spielerMitId(spieler, id);
          const ms = e.zeiten[id];
          const teile = [
            ms === null || ms === undefined
              ? t('ruhigeHand.nichtGespielt')
              : t('ruhigeHand.imZiel', { sekunden: sekunden(ms) }),
          ];
          if (e.zweite.includes(id)) teile.push(t('ruhigeHand.zweiter'));
          const zuWette = wettText(t, spieler, z.wetten[id], e.erste);
          if (zuWette) teile.push(zuWette);
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={teile.join(' · ')}
              hinten={<ChipDelta betrag={e.chips[id] ?? 0} spieler={id} />}
              hervorgehoben={e.erste.includes(id)}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}

const styles = StyleSheet.create({
  zug: { flex: 1, gap: abstand.m },
  dran: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
  spalte: { flex: 1, gap: abstand.s },
  platz: { flex: 1 },
  quadrat: { aspectRatio: 1 },
  chip: { position: 'absolute' },
  anzeige: { flexDirection: 'row', justifyContent: 'space-between' },
  tisch: {
    width: '100%',
    padding: 6,
    borderRadius: radius.karte,
    borderWidth: 2.5,
    borderBottomWidth: 8,
    borderColor: harteKante.hell,
    backgroundColor: spieltisch.holz,
  },
  filz: {
    flex: 1,
    borderRadius: radius.karte - 6,
    overflow: 'hidden',
    backgroundColor: spieltisch.filz,
  },
  countdown: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  countdownZahl: { fontSize: 120, lineHeight: 132 },
});
