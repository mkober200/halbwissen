import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { CHIPTURM } from '@/engine/scoring';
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
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { GleichstandHinweis, wettText } from '@/partie/ui/Gleichstand';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Avatar } from '@/ui/Avatar';
import { CHIP_FARBEN, ChipSeite } from '@/ui/ChipSeite';
import { useKlang } from '@/ui/klang';
import { useTheme } from '@/ui/theme';
import { Schrift } from '@/ui/Schrift';
import { abstand, harteKante, radius, spieltisch } from '@/ui/tokens';
import { useBewegungReduziert, useHaptik } from '@/ui/zugang';
import {
  chipFaellt,
  chipturm,
  type ChipturmAktion,
  type ChipturmZustand,
  istGewachsen,
  type Turm,
  UHR_AB_MS,
  UNTAETIG_MS,
} from '../logic';
import { Taste } from '@/ui/Taste';

type Props = RundenProps<ChipturmZustand, ChipturmAktion>;

/** Höhe eines Chips im Bild, in pt. */
const CHIP_HOEHE = 14;
/** Abstand des gleitenden Chips vom oberen Rand und des Turms vom unteren Rand, in pt. */
const OBEN = 22;
const BODEN = 24;
/**
 * Geschwindigkeit in Einheiten pro Sekunde (DECISIONS.md „Chipturm ohne Timer, immer
 * schneller“): am Anfang 63 (30 % langsamer als früher), mit jedem Chip 8 % schneller, ohne
 * Obergrenze. So kommt niemand unendlich weit.
 */
export function tempo(hoehe: number): number {
  return 63 * 1.08 ** hoehe;
}

/**
 * Ein Schritt des gleitenden Chips: `weg` Einheiten in Richtung `richtung`, an den Wänden bei
 * ±`rand` umgedreht. Bleibt immer zwischen den Wänden, auch bei sehr hohem Tempo oder einem langen
 * Ruckler (Lars 25.12.2026: Hänger auf dem iPhone). Vorher wurde nur einmal umgedreht; bei großem
 * Weg schaukelte sich die Lage bis ins Unendliche auf.
 */
export function gleite(
  x: number,
  richtung: 1 | -1,
  weg: number,
  rand: number,
): { x: number; richtung: 1 | -1 } {
  if (!(rand > 0) || !Number.isFinite(weg) || !Number.isFinite(x)) return { x: 0, richtung };
  let neu = Math.min(rand, Math.max(-rand, x)) + richtung * weg;
  let r = richtung;
  for (let i = 0; i < 8 && (neu > rand || neu < -rand); i += 1) {
    if (neu > rand) {
      neu = 2 * rand - neu;
      r = -1;
    } else {
      neu = -2 * rand - neu;
      r = 1;
    }
  }
  return { x: Math.min(rand, Math.max(-rand, neu)), richtung: r };
}

/** Längster Zeitschritt pro Bild: Nach einem Ruckler springt der Chip nicht wild umher. */
const SCHRITT_MAX_S = 0.05;

/**
 * Chipturm (DECISIONS.md): Erst wettet jeder geheim, wer am höchsten baut. Dann baut reihum
 * jeder, bis ein Chip danebenfällt, offen, alle schauen zu.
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

/** So lange darf der eigene Turm vom Stand des Hosts abweichen, dann gilt der des Hosts. */
const ABGLEICH_MS = 4000;

/** Ein Zug: erst das Handy weitergeben und starten, dann bauen, bis ein Chip danebenfällt. */
function Zug(props: Props & { wer: SpielerId }) {
  const { zustand: z, spieler, pausiert, senden, wer } = props;
  const { t } = useTranslation();
  const [gestartet, setGestartet] = useState(false);
  const s = spielerMitId(spieler, wer);
  // Lobby: Der Host rechnet denselben Turm nach, sein Stand kommt aber einen Moment später an.
  // Darum baut das eigene Handy hier selbst weiter, sonst passt der nächste Chip nicht zum Turm.
  const lobby = useLobbyZug();
  const [eigener, setEigener] = useState<Turm | undefined>(z.tuerme[wer]);
  const turm = lobby ? eigener : z.tuerme[wer];
  // Kommt ein Chip beim Host nie an (z. B. Funkloch), stünde das Handy sonst für immer still: Weicht
  // sein Stand länger ab, gilt wieder der Stand des Hosts, und man baut von dort weiter
  // (Lars 25.12.2026: Hänger bei Chipturm).
  const vomHost = z.tuerme[wer];
  useEffect(() => {
    if (!lobby || !vomHost || !eigener) return;
    if (vomHost.hoehe === eigener.hoehe && vomHost.fertig === eigener.fertig) return;
    const zeit = setTimeout(() => setEigener(vomHost), ABGLEICH_MS);
    return () => clearTimeout(zeit);
  }, [lobby, vomHost, eigener]);
  // Am einen Handy: 45 Sekunden ohne Tipp beenden den Zug, der Turm zählt (DECISIONS.md).
  const rest = useUntaetigkeit(
    !lobby && !pausiert && turm !== undefined && !turm.fertig,
    `${gestartet}-${turm?.hoehe ?? 0}`,
    () => senden({ typ: 'zeitAbgelaufen', spieler: wer }),
  );
  if (!turm) return null;
  const uhr = rest <= UHR_AB_MS ? <Restzeit ms={rest} /> : null;

  if (!gestartet) {
    return (
      <View style={styles.zug}>
        {uhr}
        <Bereit
          spieler={s}
          titel={t('chipturm.bereit', { name: s.name })}
          text={t(lobby ? 'chipturm.bereitTextLobby' : 'chipturm.bereitText')}
          knopf={t('chipturm.los', { name: s.name })}
          onLos={() => setGestartet(true)}
          testID="ct-bereit"
          knopfTestID="ct-start"
        />
      </View>
    );
  }

  return (
    <View style={styles.zug} testID={`ct-zug-${wer}`}>
      <BandBlock>
        <View style={styles.dran}>
          <Avatar wahl={s.avatar} groesse={44} stimmung="dran" />
          <Schrift art="ueberschrift" numberOfLines={1} style={styles.flex}>
            {s.name}
          </Schrift>
          <Schrift art="titel" testID="ct-hoehe" accessibilityLiveRegion="polite">
            {t('chipturm.hoehe', { count: turm.hoehe })}
          </Schrift>
        </View>
      </BandBlock>
      {uhr}
      <Spielfeld
        turm={turm}
        laeuft={!pausiert && !turm.fertig}
        pausiert={pausiert}
        onFallen={(versatz) => {
          if (lobby) setEigener(chipFaellt(turm, versatz));
          senden({ typ: 'chip', spieler: wer, versatz });
        }}
      />
    </View>
  );
}

/**
 * Zählt die Zeit seit dem letzten Tipp. Ändert sich `schluessel` (neuer Chip, „Los“ getippt),
 * beginnt sie neu. Läuft sie ab, kommt `onAbgelaufen`. Gibt die Restzeit in ms zurück.
 */
function useUntaetigkeit(laeuft: boolean, schluessel: string, onAbgelaufen: () => void): number {
  const [stand, setStand] = useState({ schluessel, rest: UNTAETIG_MS });
  if (stand.schluessel !== schluessel) setStand({ schluessel, rest: UNTAETIG_MS });
  const ablauf = useRef(onAbgelaufen);
  useEffect(() => {
    ablauf.current = onAbgelaufen;
  });
  useEffect(() => {
    if (!laeuft) return;
    let letzter = Date.now();
    const uhr = setInterval(() => {
      const jetzt = Date.now();
      const vergangen = jetzt - letzter;
      letzter = jetzt;
      setStand((s) => (s.schluessel === schluessel ? { ...s, rest: s.rest - vergangen } : s));
    }, 250);
    return () => clearInterval(uhr);
  }, [laeuft, schluessel]);
  const abgelaufen = laeuft && stand.schluessel === schluessel && stand.rest <= 0;
  useEffect(() => {
    if (abgelaufen) ablauf.current();
  }, [abgelaufen]);
  return stand.schluessel === schluessel ? Math.max(0, stand.rest) : UNTAETIG_MS;
}

/** Die Uhr in den letzten Sekunden: „Noch 12 s – tippe, sonst ist dein Zug vorbei“. */
function Restzeit({ ms }: { ms: number }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  return (
    <Schrift
      art="textFett"
      mittig
      farbe={farben.falsch}
      accessibilityLiveRegion="polite"
      testID="ct-restzeit"
    >
      {t('chipturm.restzeit', { sekunden: Math.ceil(ms / 1000) })}
    </Schrift>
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
  pausiert,
  onFallen,
}: {
  turm: Turm;
  laeuft: boolean;
  pausiert: boolean;
  onFallen: (versatz: number) => void;
}) {
  const { t } = useTranslation();
  const klang = useKlang();
  const haptik = useHaptik();
  const [feld, setFeld] = useState({ breite: 0, hoehe: 0 });
  // Position der Chip-Mitte in Einheiten; Richtung +1 oder −1.
  const startX = -(CHIPTURM.feldBreite - turm.breite) / 2;
  const [x, setX] = useState(startX);
  const lage = useRef<{ x: number; richtung: 1 | -1 }>({ x: startX, richtung: 1 });
  // Ein Chip, der ganz danebengeht, fällt sichtbar am Turm vorbei; erst dann endet der Zug.
  const [vorbei, setVorbei] = useState<{ versatz: number; links: number; farbe: string } | null>(
    null,
  );
  const [breiter, setBreiter] = useState(0);
  const [reste, setReste] = useState<Rest[]>([]);
  const [perfekt, setPerfekt] = useState(0);
  const restZaehler = useRef(0);

  useEffect(() => {
    if (!laeuft) return;
    let rahmen = 0;
    let zuletzt: number | null = null;
    const schritt = (jetzt: number) => {
      const dt = zuletzt === null ? 0 : Math.min(SCHRITT_MAX_S, (jetzt - zuletzt) / 1000);
      zuletzt = jetzt;
      // Der Chip bleibt ganz auf dem Filz: Seine Kante dreht an der Holzwand um.
      const rand = (CHIPTURM.feldBreite - turm.breite) / 2;
      const neu = gleite(
        lage.current.x,
        lage.current.richtung > 0 ? 1 : -1,
        tempo(turm.hoehe) * dt,
        rand,
      );
      lage.current = neu;
      setX(neu.x);
      rahmen = requestAnimationFrame(schritt);
    };
    rahmen = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(rahmen);
  }, [laeuft, turm.hoehe, turm.breite]);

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

  // Zur Sicherheit: Wächst der Turm doch weiter, ist der vorbeigefallene Chip erledigt, und das Feld
  // nimmt wieder Tipps an.
  // Ebenso, wenn das Lobby-Handy den Stand des Hosts übernimmt und der Zug dort noch läuft.
  const turmStand = `${turm.hoehe}:${turm.fertig ? 1 : 0}`;
  const [vorbeiBei, setVorbeiBei] = useState(turmStand);
  if (vorbeiBei !== turmStand) {
    setVorbeiBei(turmStand);
    if (!turm.fertig && vorbei) setVorbei(null);
  }
  // Ist der Chip vorbeigefallen, während pausiert ist, geht die Meldung erst nach der Pause ab:
  // In der Pause lehnt der Host jede Eingabe ab (Lobby-Test A2, Chipturm).
  const meldungWartet = useRef<number | null>(null);
  useEffect(() => {
    const versatz = meldungWartet.current;
    if (versatz === null || pausiert) return;
    meldungWartet.current = null;
    onFallen(versatz);
  }, [pausiert, onFallen]);

  const fallenLassen = () => {
    if (vorbei) return;
    const versatz = Math.round((lage.current.x - turm.mitte) * 10) / 10;
    const abstand = Math.abs(versatz);
    const ebene = sichtbare.length;
    const farbe = CHIP_FARBEN[turm.stapel.length % CHIP_FARBEN.length]!;
    if (abstand >= turm.breite) {
      // Ganz daneben: Der Chip fällt am Turm vorbei vom Tisch, danach ist der Zug vorbei.
      setVorbei({ versatz, links: lage.current.x, farbe });
      return;
    }
    const nachher = chipFaellt(turm, versatz);
    if (istGewachsen(turm, nachher)) setBreiter((n) => n + 1);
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
    // Landet: kurzer Klack, wenn der Chip aufsetzt.
    setTimeout(() => {
      klang('chip');
      haptik('tipp');
    }, LANDEN_MS);
    onFallen(versatz);
    // Der nächste Chip kommt wieder vom linken Rand.
    lage.current = { x: -(CHIPTURM.feldBreite - nachher.breite) / 2, richtung: 1 };
    setX(lage.current.x);
  };

  return (
    <View style={styles.tisch}>
      <Taste
        accessibilityRole="button"
        accessibilityLabel={t('chipturm.feld')}
        accessibilityHint={t('chipturm.tippen')}
        disabled={!laeuft || vorbei !== null}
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
            {breiter > 0 ? (
              <Perfekt
                key={`breiter-${breiter}`}
                unten={ebeneZuUnten(sichtbare.length) + abstand.s + 34}
                text={t('chipturm.breiter')}
                testID="ct-breiter"
              />
            ) : null}
            {vorbei ? (
              <Vorbeifallen
                oben={gleiterOben}
                tiefe={feld.hoehe + CHIP_HOEHE}
                links={mitteZuLinks(vorbei.links, turm.breite)}
                breite={inPt(turm.breite)}
                farbe={vorbei.farbe}
                seite={vorbei.versatz > 0 ? 1 : -1}
                onFertig={() =>
                  pausiert ? (meldungWartet.current = vorbei.versatz) : onFallen(vorbei.versatz)
                }
              />
            ) : (
              /* Der gleitende Chip, so breit wie der oberste Chip des Turms. */
              <View style={[styles.lage, { top: gleiterOben, left: mitteZuLinks(x, turm.breite) }]}>
                <ChipSeite
                  breite={inPt(turm.breite)}
                  hoehe={CHIP_HOEHE}
                  farbe={CHIP_FARBEN[turm.stapel.length % CHIP_FARBEN.length]!}
                  versatz={turm.stapel.length}
                />
              </View>
            )}
          </>
        ) : null}
      </Taste>
    </View>
  );
}

/** Wie lange ein Chip vom Gleiter bis auf den Turm braucht. */
const LANDEN_MS = 182;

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

/** Wie lange ein Chip braucht, der am Turm vorbei vom Tisch fällt. */
export const VORBEI_MS = 1100;

/** Ein Chip, der ganz danebengeht, fällt am Turm vorbei nach unten aus dem Bild. */
function Vorbeifallen({
  oben,
  tiefe,
  links,
  breite,
  farbe,
  seite,
  onFertig,
}: {
  oben: number;
  tiefe: number;
  links: number;
  breite: number;
  farbe: string;
  seite: 1 | -1;
  onFertig: () => void;
}) {
  const reduziert = useBewegungReduziert();
  const p = useSharedValue(0);
  const fertig = useRef(onFertig);
  useEffect(() => {
    fertig.current = onFertig;
  }, [onFertig]);
  useEffect(() => {
    const dauer = reduziert ? 400 : VORBEI_MS;
    p.set(withTiming(1, { duration: dauer, easing: Easing.in(Easing.quad) }));
    const zeit = setTimeout(() => fertig.current(), dauer + 150);
    return () => clearTimeout(zeit);
  }, [p, reduziert]);
  const animiert = useAnimatedStyle(() =>
    reduziert
      ? { opacity: 1 - p.get() }
      : {
          transform: [{ translateY: p.get() * tiefe }, { rotate: `${seite * p.get() * 50}deg` }],
        },
  );
  return (
    <Animated.View
      style={[styles.lage, { top: oben, left: links }, animiert]}
      pointerEvents="none"
      testID="ct-vorbei"
    >
      <ChipSeite breite={breite} hoehe={CHIP_HOEHE} farbe={farbe} versatz={0} />
    </Animated.View>
  );
}

/** „Perfekt!“ (oder „Breiter!“) steigt kurz über dem Turm auf. */
function Perfekt({
  unten,
  text,
  testID = 'ct-perfekt',
}: {
  unten: number;
  text?: string;
  testID?: string;
}) {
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
      testID={testID}
    >
      <Schrift art="ueberschrift" style={styles.perfektText}>
        {text ?? t('chipturm.perfekt')}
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
    <Block testID="aufloesung">
      {e.erste.length === 0 ? (
        <ErgebnisKopf wert={t('chipturm.niemand')} klein />
      ) : (
        <ErgebnisKopf oben={t('chipturm.hoechster')} wert={namen} klein />
      )}
      <GleichstandHinweis vorn={e.erste} spieler={spieler} />
      <Zeilen>
        {reihenfolge.map((id) => {
          const s = spielerMitId(spieler, id);
          const wette = e.wetten[id];
          const teile = [t('chipturm.hoehe', { count: e.hoehen[id] ?? 0 })];
          if (e.zweite.includes(id)) teile.push(t('chipturm.zweiter'));
          const zuWette = wettText(t, spieler, wette, e.erste);
          if (zuWette) teile.push(zuWette);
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
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}

const styles = StyleSheet.create({
  zug: { flex: 1, gap: abstand.m },
  dran: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
  tisch: {
    flex: 1,
    minHeight: 320,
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
  perfekt: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  perfektText: { color: spieltisch.schrift },
});
