/** Bausteine, die alle Runden der Partie nutzen. */
import type { Icon } from 'phosphor-react-native';
import { Children, type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View, type ViewProps } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { jokerTimer, jokerZusatz } from '@/engine/joker';
import { type BasisAktion, LOBBY_BEREIT_MS } from '@/engine/minispiel';
import type { Spieler, SpielerId } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { Dialog } from '@/ui/Dialog';
import { WEITER_SPERRE_MS } from '@/ui/zeichnen';
import { BandFuss, OhneBandHoch, useBandFarbe, useBandVoll } from '@/ui/Kopfband';
import { SpielChip } from '@/ui/SpielChip';
import { useKlang } from '@/ui/klang';
import { Knopf } from '@/ui/Knopf';
import { gemeinsamerNameFaktor, PassenderName } from '@/ui/PassenderName';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import {
  abstand,
  bewegung,
  gewaehltFlaeche,
  harteKante,
  kante,
  kraeftigerRand,
  minusFlaeche,
  plusFlaeche,
  radius,
  schriftfamilie,
  schriftgroesse,
  textAufFlaeche,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { Weitergabe } from '@/ui/Weitergabe';
import { formatiereZahl } from '@/ui/zahlen';
import { useBewegungReduziert, useSchriftFaktor } from '@/ui/zugang';
import { HalbiertZeile, useHalbiertVon, useJokerWirkung } from './JokerKontext';
import { usePosten } from './PostenKontext';
import { useLobbyZug } from './LobbyZugKontext';
import { LOBBY_WEITER_SPERRE_MS, useLobbyHostWeiter, useWartenAuf } from './WeiterKontext';
import { useAbgabeVorFristende, useZeitende, ZeitendeKontext } from './Zeitende';
import { FLACH_AB, FlachProvider, ZWEI_SPALTEN_AB, ZweiSpaltenProvider } from './zweiSpalten';
import { Taste } from '@/ui/Taste';
import { ENGE_KNAPP, ENGE_MAX, KURZ_UNTER, useEnge, WINZIG_UNTER } from '@/ui/enge';
import { useNutzhoehe } from '@/ui/fenster';

/**
 * Kleine Handys (z. B. iPhone SE): dort rückt alles noch enger, damit nichts scrollt. Gemessen
 * wird die nutzbare Höhe ohne Statusleiste und Home-Balken. Dieselbe knappe Fassung bekommt ein
 * Bildschirm, der auf einem größeren Handy nicht passt (DECISIONS.md „Kein Scrollen: Bildschirme
 * passen sich an“).
 */
export function useKurzerBildschirm(): boolean {
  const enge = useEnge();
  return useNutzhoehe() < KURZ_UNTER || enge >= ENGE_KNAPP;
}

/** Selbst die knappe Fassung passt nicht: Jetzt entfällt, was nicht nötig ist. */
export function useSehrEng(): boolean {
  return useEnge() >= ENGE_MAX;
}

/**
 * `true` auf dem kleinsten Android-Handy (unter 600 pt nutzbar), wenn der Bildschirm selbst sehr
 * knapp gesetzt nicht passt: Dann greifen die letzten Kürzungen.
 */
export function useWinzig(): boolean {
  const sehrEng = useSehrEng();
  return useNutzhoehe() < WINZIG_UNTER && sehrEng;
}

/** Ab so vielen Zeilen stehen die Spieler einer vollen Auflösung auf dem winzigen Handy zu zweit. */
export const ZU_ZWEIT_AB_WINZIG = 6;

/**
 * Bausteine eines Spielbildschirms untereinander. Der Abstand richtet sich danach, wie knapp der
 * Bildschirm gesetzt ist: Passt er nicht, rücken die Bausteine zusammen, bevor gescrollt werden
 * muss (DECISIONS.md „Kein Scrollen: Bildschirme passen sich an“).
 */
export function Block({
  eng = false,
  style,
  ...rest
}: ViewProps & {
  /** Von vornherein mit kleinem Abstand (volle Bildschirme wie Listen zum Eintippen). */
  eng?: boolean;
}) {
  const enge = useEnge();
  // Auf dem kleinsten Android-Handy rücken die Bausteine noch 2 pt näher zusammen.
  const winzig = useWinzig();
  const gap = winzig
    ? abstand.xs
    : enge >= ENGE_MAX
      ? abstand.xs + 2
      : enge >= 1 || eng
        ? abstand.s
        : abstand.m;
  return <View style={[{ gap }, style]} {...rest} />;
}

/** Was jede Runden-Ansicht bekommt. */
export type RundenProps<Z, A> = {
  zustand: Z;
  spieler: readonly Spieler[];
  pausiert: boolean;
  senden: (aktion: A | BasisAktion) => void;
};

/**
 * Lobby: Wer mitten im Spiel aussetzt (offline), fehlt in der Spielerliste des Spiels. Die
 * Auflösung nennt ihn trotzdem weiter, deshalb stehen Name und Bild hier zum Nachschlagen
 * (Lobby-Test 25.12., A18: „? hat gelogen.“). Für Wertung und Auswahl zählt die Liste nicht.
 */
let aussetzende: readonly Pick<Spieler, 'id' | 'name' | 'avatar'>[] = [];

/** Die Lobby meldet, wer gerade aussetzt oder wartet. */
export function merkeAussetzende(liste: readonly Pick<Spieler, 'id' | 'name' | 'avatar'>[]): void {
  aussetzende = liste;
}

export function spielerMitId(spieler: readonly Spieler[], id: SpielerId): Spieler {
  const da = spieler.find((s) => s.id === id);
  if (da) return da;
  const aus = aussetzende.find((s) => s.id === id);
  return { id, name: aus?.name ?? '?', avatar: aus?.avatar ?? null, chips: 0 };
}

type ReihumProps = {
  spieler: Spieler;
  /** Geheim: erst der Weitergabe-Screen (SPEC 3.2), sonst sofort die Eingabe. */
  geheim: boolean;
  timerMs: number | null;
  /** Ändert sich der Schlüssel, startet der Timer neu (z. B. Einsatz, dann Antwort im Finale). */
  timerSchluessel?: string;
  pausiert: boolean;
  onZeitAbgelaufen: () => void;
  /**
   * Hier wirkt „Zeit halbieren“: nur bei Antworten unter Zeitdruck, nie beim Wetten oder Wählen
   * (DECISIONS.md „Zeit halbieren nur, wo man eine Antwort treffen muss“).
   */
  halbierbar?: boolean;
  /** Die Hausregel „Tempo“ ändert diese Zeit nicht (Zeit ist Teil der Aufgabe). */
  festeZeit?: boolean;
  /**
   * Lobby: Die Uhr steht in der Eingabe selbst (z. B. neben dem Textfeld), weil die Tastatur den
   * Kopf verdeckt. Dann steht oben keine zweite.
   */
  uhrImInhalt?: boolean;
  /** Das Spiel zeigt bei Zeitende selbst „Zeit um“ mit der Lösung: kein großer Schriftzug darüber. */
  ohneZeitUm?: boolean;
  children: ReactNode;
};

/**
 * Eine Eingabe reihum im Ein-Handy-Modus. Der Eingabe-Timer startet erst nach dem Aufdecken
 * (SPEC 3.2). Der Aufrufer setzt `key` pro Spieler und Schritt, damit alles neu beginnt.
 */
export function Reihum({
  spieler,
  geheim,
  timerMs,
  timerSchluessel,
  pausiert,
  onZeitAbgelaufen,
  halbierbar = false,
  festeZeit = false,
  uhrImInhalt = false,
  ohneZeitUm = false,
  children,
}: ReihumProps) {
  const { t } = useTranslation();
  const kurz = useKurzerBildschirm();
  // Lobby: Das Handy gehört dem Spieler, niemand gibt es weiter. Die Zeit läuft beim Host ab.
  const lobby = useLobbyZug();
  const [aufgedeckt, setAufgedeckt] = useState(!geheim || lobby !== null);
  // Joker „Zeit halbieren“: dieser Spieler hat in der Runde nur die halbe Zeit (SPEC 8).
  const { halbiert } = useJokerWirkung();
  const dauerMs = halbierbar ? jokerTimer(timerMs, spieler.id, halbiert) : timerMs;
  // Der Getroffene liest es unter „Du bist dran“ (DECISIONS.md „Funde aus dem Nachtest von 10a“).
  const halbiertVon = useHalbiertVon(spieler.id, halbierbar && aufgedeckt && timerMs !== null);
  // Was schon eingetippt ist, zählt beim Zeitende (DECISIONS.md „Timer: genug Zeit und Eingetipptes zählt“).
  const zeitende = useZeitende();
  useAbgabeVorFristende(zeitende.abgeben, lobby?.frist?.endet ?? null, lobby?.frist?.name ?? null);
  const zeitAbgelaufen = () => {
    if (zeitende.abgeben()) return;
    onZeitAbgelaufen();
  };

  if (!aufgedeckt) {
    return (
      <Weitergabe
        name={spieler.name}
        avatar={spieler.avatar}
        onAufgedeckt={() => setAufgedeckt(true)}
        testID="weitergabe"
      />
    );
  }

  return (
    <View style={[styles.reihum, kurz && styles.reihumKurz]} testID={`eingabe-${spieler.id}`}>
      {/* Das Kopfband geht weiter: Wer dran ist, steht groß auf der Farbfläche, mit nachdenklichem Gesicht. */}
      <View style={kurz ? styles.reihumBandKurz : styles.reihumBand}>
        <BandFuss>
          <View style={styles.dran}>
            <Avatar wahl={spieler.avatar} groesse={kurz ? 40 : 52} stimmung="dran" />
            <View style={styles.flex}>
              <Schrift art="ueberschrift" numberOfLines={halbiertVon ? 1 : 2}>
                {lobby ? t('lobby.duBistDran') : t('partie.istDran', { name: spieler.name })}
              </Schrift>
              <HalbiertZeile von={halbiertVon} />
            </View>
            {lobby ? (
              lobby.frist && !uhrImInhalt ? (
                <Timer
                  key={lobby.frist.name}
                  dauerMs={lobby.frist.dauerMs}
                  bis={lobby.frist}
                  festeZeit
                  zeitUm={!ohneZeitUm}
                  laeuft={lobby.frist.endet !== null}
                  groesse={kurz ? 48 : 56}
                  gefuellt
                  testID="eingabe-timer"
                />
              ) : null
            ) : dauerMs !== null && !uhrImInhalt ? (
              <Timer
                key={timerSchluessel}
                dauerMs={dauerMs}
                festeZeit={festeZeit}
                zeitUm={!ohneZeitUm}
                laeuft={!pausiert}
                onAbgelaufen={zeitAbgelaufen}
                groesse={kurz ? 48 : 56}
                gefuellt
                testID="eingabe-timer"
              />
            ) : null}
          </View>
        </BandFuss>
      </View>
      {/* Beginnt der Inhalt mit einer eigenen Farbfläche (z. B. dem Begriff), schließt sie an
        „Lars ist dran“ an, statt bis ans Kopfband zu wachsen und die Zeile samt Uhr zu verdecken. */}
      <OhneBandHoch>
        <ZeitendeKontext.Provider value={zeitende.kontext}>{children}</ZeitendeKontext.Provider>
      </OhneBandHoch>
    </View>
  );
}

/**
 * Kurze Spannungspause (SPEC 4.4: Trommelwirbel, 1–2 Sekunden). Mit `trommel` ist der
 * Trommelwirbel auch zu hören und die Pause dauert 2 s, z. B. vor dem Zwischenstand. Ohne `trommel` klingt ein kurzer
 * Spannungs-Klang (DECISIONS.md „Kürzerer Trommelwirbel und Klang beim kurzen „Und …““).
 */
export function Spannung({
  children,
  trommel = false,
}: {
  children: ReactNode;
  trommel?: boolean;
}) {
  const { t } = useTranslation();
  const klang = useKlang();
  const [fertig, setFertig] = useState(false);
  useEffect(() => {
    klang(trommel ? 'trommel' : 'spannung');
    const zeit = setTimeout(
      () => setFertig(true),
      trommel ? bewegung.trommelwirbel : bewegung.spannungspause,
    );
    return () => clearTimeout(zeit);
    // Nur einmal beim Erscheinen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (fertig) return <>{children}</>;
  return <SpannungsBild text={t('partie.trommelwirbel')} />;
}

/** So viele Chips hüpfen unter dem „Und …“. */
const HUEPF_CHIPS = 3;

/**
 * Das „Und …“ als ganze Farbfläche in der Farbe des Spiels (Wunsch des Nutzers 23.12.: vorher grau
 * und trostlos): riesige Schrift mit harter Schattenkante wie beim Weitergeben, darunter drei
 * goldene Chips, die nacheinander hüpfen. Mit „Bewegung reduzieren“ stehen sie still.
 */
function SpannungsBild({ text }: { text: string }) {
  const band = useBandFarbe();
  useBandVoll();
  const groesse = 64;
  const schatten = 5;
  const stil = {
    fontFamily: schriftfamilie.titelExtra,
    fontSize: groesse,
    lineHeight: Math.round(groesse * 1.15),
  };
  return (
    <View
      style={[styles.spannung, { backgroundColor: band.basis }]}
      accessibilityLiveRegion="polite"
      testID="spannung"
    >
      <View style={{ paddingBottom: schatten }} accessible accessibilityLabel={text}>
        <Text
          style={[stil, styles.spannungSchatten, { color: harteKante.hell, top: schatten }]}
          importantForAccessibility="no"
        >
          {text}
        </Text>
        <Text style={[stil, styles.spannungText]} testID="spannung-text">
          {text}
        </Text>
      </View>
      <View style={styles.huepfReihe} importantForAccessibility="no-hide-descendants">
        {Array.from({ length: HUEPF_CHIPS }, (_, i) => (
          <HuepfChip key={i} index={i} />
        ))}
      </View>
    </View>
  );
}

function HuepfChip({ index }: { index: number }) {
  const reduziert = useBewegungReduziert();
  const hoehe = useSharedValue(0);
  useEffect(() => {
    if (reduziert) return;
    const auf = { duration: 160, easing: Easing.out(Easing.quad) };
    const ab = { duration: 160, easing: Easing.in(Easing.quad) };
    hoehe.set(
      withDelay(
        index * 130,
        withRepeat(
          withSequence(withTiming(-18, auf), withTiming(0, ab), withTiming(0, { duration: 70 })),
          -1,
        ),
      ),
    );
  }, [reduziert, index, hoehe]);
  const stil = useAnimatedStyle(() => ({ transform: [{ translateY: hoehe.value }] }));
  return (
    <Animated.View style={stil}>
      <SpielChip groesse={40} />
    </Animated.View>
  );
}

/** Überschrift über der Einsatz-Wahl mit dem eigenen Chipstand daneben. */
export function EinsatzKopf({ titel, chips }: { titel: string; chips: number }) {
  const { t } = useTranslation();
  return (
    <View style={styles.einsatzKopf}>
      <Schrift art="textFett" style={styles.flex}>
        {titel}
      </Schrift>
      <Schrift gedaempft testID="eigener-stand">
        {t('siegerwette.deinStand', { betrag: formatiereZahl(chips) })}
      </Schrift>
    </View>
  );
}

/**
 * Chip-Veränderung mit Vorzeichen als Pille, grün oder rot. Nie nur über die Farbe (SPEC 16.2).
 * Mit `spieler`: Hat er „Doppelter Einsatz“ gespielt, steht der doppelte Betrag da (SPEC 8).
 */
export function ChipDelta({
  betrag: roh,
  spieler,
  testID,
}: {
  betrag: number;
  spieler?: SpielerId;
  testID?: string;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const { doppelt, netz, chaos } = useJokerWirkung();
  const wissen = usePosten();
  // Jeder Gewinn zählt doppelt, Verluste einfach (DECISIONS.md „Doppelter Einsatz: jeder Gewinn
  // doppelt“), genau wie `verdopple` in der Engine; was ein Gewinn ist, sagen die Posten.
  const zusatz =
    spieler !== undefined && doppelt.has(spieler) ? jokerZusatz(roh, wissen?.posten[spieler]) : 0;
  const verdoppelt = zusatz > 0;
  const betrag = roh + zusatz;
  // Sehr knapp gesetzter Bildschirm: flachere Pille, damit die Zeilen niedriger werden.
  const flach = useSehrEng();
  if (betrag === 0) {
    return (
      <View style={[styles.delta, flach && styles.deltaFlach, { backgroundColor: farben.linien }]}>
        <Schrift
          art={flach ? 'klein' : 'textFett'}
          style={flach ? styles.fett : undefined}
          farbe={farben.text}
          testID={testID}
        >
          ±0
        </Schrift>
      </View>
    );
  }
  const zahl = betrag > 0 ? `+${formatiereZahl(betrag)}` : formatiereZahl(betrag);
  // Sicherheitsnetz: Der Verlust kommt am Ende der Runde zurück; die Pille sagt das und steht grau
  // statt rot da (Lars 25.12.2026: „man sieht −300, aber die Verteilung war richtig“).
  const aufgefangen = !!netz && betrag < 0;
  // Chaos-Runde „Alles doppelt“ oder „Aufholjagd“: Der Wert zählt am Ende der Runde noch einmal
  // (Vorschlag 10 des Prüfberichts). Mit „Doppelter Einsatz“ zählt ein Gewinn dreifach, nie
  // vierfach (DECISIONS.md „Doppelter Einsatz in der Chaos-Runde: dreifach statt vierfach“).
  const chaosZaehlt =
    !!chaos &&
    spieler !== undefined &&
    (chaos.wer === 'alle' || chaos.wer.has(spieler)) &&
    (betrag > 0 || chaos.auchVerluste);
  const mal = chaosZaehlt ? (verdoppelt ? 3 : 2) : 1;
  const rohZahl = roh > 0 ? `+${formatiereZahl(roh)}` : formatiereZahl(roh);
  const text =
    mal > 1
      ? t('chaos.malDelta', { betrag: verdoppelt ? rohZahl : zahl, mal })
      : verdoppelt
        ? t('joker.doppelt', { betrag: zahl })
        : aufgefangen
          ? t('chaos.netzDelta', { betrag: zahl })
          : zahl;
  return (
    <View
      style={[
        styles.delta,
        flach && styles.deltaFlach,
        {
          backgroundColor: aufgefangen ? farben.linien : betrag > 0 ? plusFlaeche : minusFlaeche,
        },
      ]}
    >
      <Schrift
        art={flach ? 'klein' : 'textFett'}
        style={flach ? styles.fett : undefined}
        farbe={aufgefangen ? farben.text : textAufFlaeche}
        accessibilityLabel={
          aufgefangen
            ? t('chaos.netzBeschriftung', { betrag: zahl })
            : mal > 1
              ? t('chaos.malBeschriftung', { betrag: verdoppelt ? rohZahl : zahl, mal })
              : t('partie.deltaBeschriftung', { betrag: text })
        }
        testID={testID}
      >
        {text}
      </Schrift>
    </View>
  );
}

/**
 * Die Antwort groß auf der Farbfläche (DECISIONS.md „Spielbildschirme im neuen Design“): Das
 * Kopfband geht weiter und zeigt oben klein die Frage, darunter „Richtig ist“ und die Antwort.
 */
export function ErgebnisKopf({
  frage,
  oben,
  wert,
  unten,
  klein = false,
  symbol: Symbol,
  testID,
}: {
  /** Großes Symbol über der Antwort, z. B. die Tüte. */
  symbol?: Icon;
  /** Ganze Sätze statt einer Zahl: etwas kleinere Schrift. */
  klein?: boolean;
  /** Die Frage, klein zur Erinnerung. */
  frage?: string;
  /** Kleine Zeile über der Antwort, z. B. „Richtig ist“. */
  oben?: string;
  wert: string;
  /** Zeile unter der Antwort. */
  unten?: string;
  /** Kennung der Antwort für Tests. */
  testID?: string;
}) {
  const kurz = useKurzerBildschirm();
  // Sehr knapp: Die Frage hat gerade jeder gelesen, die Zeile zur Erinnerung entfällt.
  const sehrEng = useSehrEng();
  return (
    <View>
      <BandFuss>
        <View style={styles.ergebnis}>
          {Symbol ? (
            <Symbol size={kurz ? 36 : 48} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
          ) : null}
          {frage && !sehrEng ? (
            <Schrift art="klein" mittig numberOfLines={kurz ? 1 : 2}>
              {frage}
            </Schrift>
          ) : null}
          {oben ? (
            <Schrift art="etikett" mittig>
              {oben}
            </Schrift>
          ) : null}
          <Schrift
            art={klein ? (kurz ? 'ueberschrift' : 'titel') : kurz ? 'titel' : 'zahl'}
            mittig
            testID={testID}
            accessibilityRole="header"
          >
            {wert}
          </Schrift>
          {unten ? (
            <Schrift art="textFett" mittig>
              {unten}
            </Schrift>
          ) : null}
        </View>
      </BandFuss>
    </View>
  );
}

/** Das Kopfband geht weiter: Der Inhalt steht weiß auf der Farbfläche über dem Bogen. */
export function BandBlock({
  children,
  einzug,
  testID,
}: {
  children: ReactNode;
  /** Seitenrand des Bildschirms, auf dem der Block steht, damit die Farbe bis an den Rand reicht. */
  einzug?: number;
  testID?: string;
}) {
  // Was folgt, beginnt mit normalem Abstand unter dem Bogen und ragt nie in die Farbe hinein
  // (DECISIONS.md „Karten liegen nie über der Farbfläche“).
  return (
    <View testID={testID}>
      <BandFuss einzug={einzug}>{children}</BandFuss>
    </View>
  );
}

/**
 * „Gib das Handy Mia.“ vor einem Geschicklichkeits-Zug: Name und Figur groß auf der Farbfläche,
 * darunter kurz, was gleich passiert, und der Start-Knopf (DECISIONS.md „Spielbildschirme im neuen Design“).
 */
/** Wird wahr, sobald der Bildschirm gezeichnet und zu sehen ist. */
function useGezeichnet(): boolean {
  const [fertig, setFertig] = useState(false);
  useEffect(() => {
    // Zwei Bilder abwarten: Das erste zeichnet den Bildschirm, im zweiten ist er zu sehen.
    let zweites: number | null = null;
    const erstes = requestAnimationFrame(() => {
      zweites = requestAnimationFrame(() => setFertig(true));
    });
    return () => {
      cancelAnimationFrame(erstes);
      if (zweites !== null) cancelAnimationFrame(zweites);
    };
  }, []);
  return fertig;
}

export function Bereit({
  spieler,
  titel,
  oben,
  obenTestID,
  text,
  fett,
  knopf,
  onLos,
  onAbgelaufen,
  sofort,
  deaktiviert = false,
  testID,
  knopfTestID,
}: {
  spieler: Spieler;
  titel: string;
  /** Kleine Zeile über dem Text, z. B. „Durchgang 1 von 2“. */
  oben?: string;
  obenTestID?: string;
  text?: string;
  /** Fette Zeile unter dem Text, z. B. wofür es Chips gibt. */
  fett?: string;
  knopf: string;
  onLos: () => void;
  /** Lobby: wenn die Zeit ohne Tipp abläuft; sonst wie `onLos`. */
  onAbgelaufen?: () => void;
  /** `false`: Der Knopf löst erst beim Loslassen aus (nötig für Erlaubnis-Fragen im Browser). */
  sofort?: boolean;
  deaktiviert?: boolean;
  testID?: string;
  knopfTestID?: string;
}) {
  const { t } = useTranslation();
  const kurz = useKurzerBildschirm();
  // Lobby: Niemand gibt das Handy weiter, also steht dort „Du bist dran“.
  const lobby = useLobbyZug();
  // Die Uhr beginnt erst, wenn der Bildschirm wirklich steht: Auf langsamen Handys stand sie beim
  // ersten Hinsehen sonst schon bei 8 (Lobby-Test 24.12., Chipturm und Ruhige Hand).
  const gezeichnet = useGezeichnet();
  return (
    <View style={[styles.reihum, kurz && styles.reihumKurz]} testID={testID}>
      <View style={kurz ? styles.reihumBandKurz : styles.reihumBand}>
        <BandFuss>
          <View style={styles.dran}>
            <Avatar wahl={spieler.avatar} groesse={kurz ? 48 : 64} stimmung="dran" />
            <Schrift art={kurz ? 'ueberschrift' : 'prinzip'} style={styles.flex}>
              {lobby ? t('lobby.duBistDran') : titel}
            </Schrift>
            {/* Lobby: Nach kurzer Zeit startet die Aufgabe von selbst, damit niemand alle aufhält. */}
            {lobby ? (
              <Timer
                dauerMs={LOBBY_BEREIT_MS}
                festeZeit
                laeuft={gezeichnet && !lobby.pausiert && !deaktiviert}
                onAbgelaufen={onAbgelaufen ?? onLos}
                groesse={kurz ? 48 : 56}
                gefuellt
                testID="bereit-timer"
              />
            ) : null}
          </View>
        </BandFuss>
      </View>
      {oben || text || fett ? (
        <Merkzettel oben={oben} obenTestID={obenTestID} text={text} fett={fett} />
      ) : null}
      <Knopf
        titel={knopf}
        onPress={onLos}
        sofort={sofort}
        deaktiviert={deaktiviert}
        testID={knopfTestID}
      />
    </View>
  );
}

/**
 * „Gut zu wissen: …“ nach der Auflösung (DECISIONS.md „Gut zu wissen nach der Auflösung“). Ohne
 * Text steht nichts da. Mit `hinterKnopf` steht der Satz hinter dem Knopf „Gut zu wissen lesen“
 * in einem Fenster, wie bei Fachgebiet (DECISIONS.md „Kleinstes Android-Handy: Knöpfe ganz im
 * Bild“).
 */
export function GutZuWissen({
  text,
  klein,
  hinterKnopf,
  testID = 'gut-zu-wissen',
}: {
  text?: string | null;
  klein?: boolean;
  hinterKnopf?: boolean;
  testID?: string;
}) {
  const { t } = useTranslation();
  const [offen, setOffen] = useState(false);
  if (!text) return null;
  if (hinterKnopf)
    return (
      <>
        <Knopf
          art="text"
          titel={t('partie.gutZuWissenKnopf')}
          onPress={() => setOffen(true)}
          style={styles.wissenKnopf}
          testID={`${testID}-knopf`}
        />
        <Dialog
          sichtbar={offen}
          titel={t('partie.gutZuWissenTitel')}
          text={text}
          haupt={{ titel: t('partie.schliessen'), onPress: () => setOffen(false) }}
          onSchliessen={() => setOffen(false)}
          testID={`${testID}-fenster`}
        />
      </>
    );
  return (
    <Schrift art={klein ? 'klein' : undefined} testID={testID}>
      {t('partie.gutZuWissen', { text })}
    </Schrift>
  );
}

/**
 * Ein Zettel mit hartem Rand für kurze Erklärungen. Mit `art` steht oben eine farbige Zeile,
 * z. B. „Die Behauptung stimmt.“ in Grün; die Farbe ist nie die einzige Auskunft (SPEC 16.2).
 */
export function Merkzettel({
  oben,
  obenTestID,
  titel,
  art = 'neutral',
  text,
  fett,
  klein,
  testID,
}: {
  oben?: string;
  obenTestID?: string;
  /** Fette Zeile unter dem Text. */
  fett?: string;
  /** Fette Zeile im farbigen Streifen. */
  titel?: string;
  art?: 'neutral' | 'richtig' | 'falsch';
  text?: string;
  /** Kleine graue Zeile am Ende, z. B. eine Quelle. */
  klein?: string;
  testID?: string;
}) {
  const { farben } = useTheme();
  const band = useBandFarbe();
  const streifen = art === 'richtig' ? plusFlaeche : art === 'falsch' ? minusFlaeche : band.basis;
  return (
    <View style={[styles.zettel, { backgroundColor: farben.flaeche, borderColor: farben.linien }]}>
      {titel ? (
        <View style={[styles.zettelTitel, { backgroundColor: streifen }]}>
          <Schrift art="textFett" farbe={textAufFlaeche} testID={testID}>
            {titel}
          </Schrift>
        </View>
      ) : null}
      {oben || text || fett || klein ? (
        <View style={styles.zettelText}>
          {oben ? (
            <Schrift art="etikett" gedaempft testID={obenTestID}>
              {oben}
            </Schrift>
          ) : null}
          {text ? <Schrift>{text}</Schrift> : null}
          {fett ? <Schrift art="textFett">{fett}</Schrift> : null}
          {klein ? (
            <Schrift art="klein" gedaempft>
              {klein}
            </Schrift>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/**
 * Spielerzeilen mit engem Abstand, z. B. in einer Auflösung: untereinander, ab 8 Zeilen in zwei
 * Spalten (DECISIONS.md „Auflösung in zwei Spalten ab 8 Spielern“).
 */
export function Zeilen({
  children,
  zuZweitAb = ZWEI_SPALTEN_AB,
}: {
  children: ReactNode;
  /** Ab so vielen Zeilen zwei Spalten (Standard 8). Eine sehr volle Auflösung nimmt weniger. */
  zuZweitAb?: number;
}) {
  const alle = Children.toArray(children);
  const sehrEng = useSehrEng();
  const kleinesHandy = useNutzhoehe() < KURZ_UNTER;
  // Wenige Spieler: untereinander. Ab 8 passen sie sonst nicht mehr auf den Bildschirm.
  if (alle.length < zuZweitAb) {
    // Sechs oder sieben Zeilen auf einem kleinen Handy: sehr knapp so flach wie möglich.
    const flach = sehrEng && kleinesHandy && alle.length >= FLACH_AB;
    return (
      <FlachProvider value={flach}>
        <View style={[styles.zeilen, flach && styles.zeilenFlach]}>{children}</View>
      </FlachProvider>
    );
  }
  // Links die vordere Hälfte, rechts die hintere: Die Reihenfolge liest sich spaltenweise.
  const halb = Math.ceil(alle.length / 2);
  return (
    <ZweiSpaltenProvider value>
      <View style={styles.spalten} testID="zeilen-zwei-spalten">
        <View style={[styles.zeilen, styles.spalte]}>{alle.slice(0, halb)}</View>
        <View style={[styles.zeilen, styles.spalte]}>{alle.slice(halb)}</View>
      </View>
    </ZweiSpaltenProvider>
  );
}

/** Weiter-Knopf am Ende einer Anzeige. */
/** Restsekunden der Sperre von „Weiter“ beim Lobby-Host; 0, wenn frei. */
function useHostSperre(aktiv: boolean): number {
  const [rest, setRest] = useState(aktiv ? Math.ceil(LOBBY_WEITER_SPERRE_MS / 1000) : 0);
  useEffect(() => {
    if (!aktiv) return;
    const ende = Date.now() + LOBBY_WEITER_SPERRE_MS;
    const uhr = setInterval(() => {
      const r = Math.max(0, Math.ceil((ende - Date.now()) / 1000));
      setRest(r);
      if (r === 0) clearInterval(uhr);
    }, 250);
    return () => clearInterval(uhr);
  }, [aktiv]);
  return aktiv ? rest : 0;
}

export function WeiterKnopf({
  onPress,
  titel,
  sofort = false,
}: {
  onPress: () => void;
  titel?: string;
  /** Ohne die Sperre des Hosts in der Lobby, z. B. im Zwischenstand, der ohnehin von selbst weitergeht. */
  sofort?: boolean;
}) {
  const { t } = useTranslation();
  // Kurz nach dem Erscheinen zählt kein Tipp: Ein Doppeltipp auf das vorige „Weiter“ soll
  // nicht gleich diesen Bildschirm überspringen.
  const seit = useRef(0);
  useEffect(() => {
    seit.current = Date.now();
  }, []);
  // Lobby-Host: Nach einer Auflösung erst nach 5 s, damit alle sie lesen können.
  const gesperrt = useHostSperre(useLobbyHostWeiter() && !sofort);
  const druecke = () => {
    if (Date.now() - seit.current < WEITER_SPERRE_MS) return;
    onPress();
  };
  // Lobby: Weiter tippt nur der Host; alle anderen sehen, auf wen sie warten.
  const wartenAuf = useWartenAuf();
  // In der ersten Auflösung der Partie erklärt ein Satz, wofür das „!“ neben den Chips ist.
  const posten = usePosten();
  // Auf der knappsten Stufe (kleines Handy, große Runde) entfällt der Satz, damit „Weiter“ ohne
  // Scrollen zu sehen ist (DECISIONS.md „Hauptknopf immer erreichbar“).
  const sehrEng = useSehrEng();
  const erklaerung =
    posten?.erklaeren && !sehrEng ? (
      <Schrift art="klein" gedaempft mittig testID="chip-info-erklaerung">
        {t('partie.chipInfo.erklaerung')}
      </Schrift>
    ) : null;
  if (wartenAuf !== null) {
    return (
      <View style={styles.weiter} testID="partie-wartet">
        {erklaerung}
        <Schrift gedaempft mittig>
          {t('lobby.hostMachtWeiter', { name: wartenAuf })}
        </Schrift>
      </View>
    );
  }
  return (
    <View style={styles.weiter}>
      {erklaerung}
      <Knopf
        titel={
          gesperrt > 0
            ? t('partie.weiterIn', { titel: titel ?? t('partie.weiter'), sekunden: gesperrt })
            : (titel ?? t('partie.weiter'))
        }
        onPress={druecke}
        deaktiviert={gesperrt > 0}
        testID="partie-weiter"
      />
    </View>
  );
}

/** Ab so vielen Zeichen steht die Frage in der kleineren Überschrift-Schrift. */
const FRAGE_LANG = 70;

/** Ab so vielen Zeichen braucht eine Frage auf dem kleinsten Handy meist drei Zeilen. */
const FRAGE_DREI_ZEILEN = 50;

/**
 * Schrift einer langen Frage auf der knappsten Stufe: über 50 Zeichen (ab da meist drei Zeilen)
 * 19 pt, über 115 Zeichen 17 pt (so groß wie der Fließtext), über 145 Zeichen 16 pt. Kurze Fragen
 * bleiben, wie sie sind.
 */
export function frageSchriftEng(
  zeichen: number,
  winzig = false,
): { groesse: number; zeile: number } | null {
  if (zeichen > 145) return { groesse: 16, zeile: 20 };
  if (zeichen > 115) return { groesse: schriftgroesse.text, zeile: 21 };
  // Kleinstes Android-Handy: Eine Frage über 70 Zeichen (meist vier Zeilen) steht 1 pt kleiner.
  if (winzig && zeichen > FRAGE_LANG) return { groesse: 18, zeile: 22 };
  if (zeichen > FRAGE_DREI_ZEILEN) return { groesse: 19, zeile: 24 };
  return null;
}

/** Die Frage groß auf einer Karte mit kräftigem Rand, ganz unter der Farbfläche des Kopfbands. */
export function FrageKopf({
  oben,
  frage,
  unten,
  kompakt = false,
  testID,
}: {
  /** Kennung des Textes für Tests. */
  testID?: string;
  oben?: string;
  frage: string;
  unten?: string;
  /** Kleinere Frage, damit darunter noch die Wette auf den Bildschirm passt. */
  kompakt?: boolean;
}) {
  // Auf kleinen Handys immer die kleinere Frage ohne Nebenzeilen, damit nichts scrollt.
  const kurz = useKurzerBildschirm();
  const { farben, modus } = useTheme();
  const band = useBandFarbe();
  const faktor = useSchriftFaktor();
  const winzig = useWinzig();
  const sehrEng = useSehrEng();
  if (kurz) {
    // Passt der Bildschirm selbst knapp gesetzt nicht, steht eine lange Frage kleiner da, damit
    // der Knopf darunter im Bild bleibt (nie unter 15 pt).
    const stufe = sehrEng ? frageSchriftEng(frage.length, winzig) : null;
    return (
      <Schrift
        art="ueberschrift"
        style={
          stufe ? { fontSize: stufe.groesse * faktor, lineHeight: stufe.zeile * faktor } : null
        }
        accessibilityRole="header"
        testID={testID}
      >
        {frage}
      </Schrift>
    );
  }
  // Lange Fragen etwas kleiner, damit die Karte nicht den halben Bildschirm füllt.
  const klein = kompakt || frage.length > FRAGE_LANG;
  return (
    // Die Karte steht ganz unter dem Bogen des Kopfbands und ragt nie in die Farbe hinein
    // (DECISIONS.md „Karten liegen nie über der Farbfläche“).
    <View
      testID="frage-karte"
      style={[
        styles.frage,
        { backgroundColor: farben.flaeche, borderColor: kraeftigerRand[modus] },
      ]}
    >
      <Schrift
        art={klein ? 'ueberschrift' : 'prinzip'}
        // In der Karte ist die Zeile schmaler: lange Fragen etwas kleiner, damit sie keine Zeile mehr brauchen.
        style={
          frage.length > FRAGE_LANG ? { fontSize: 20 * faktor, lineHeight: 25 * faktor } : null
        }
        accessibilityRole="header"
        testID={testID}
      >
        {frage}
      </Schrift>
      {oben || unten ? (
        <View style={styles.frageFuss}>
          {unten ? (
            <View style={[styles.frageHinweis, { backgroundColor: band.basis }]}>
              <Schrift art="klein" farbe={textAufFlaeche} style={styles.frageHinweisText}>
                {unten}
              </Schrift>
            </View>
          ) : null}
          {oben ? (
            <Schrift art="etikett" gedaempft style={styles.frageNummer}>
              {oben}
            </Schrift>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

type WahlProps = {
  spieler: readonly Spieler[];
  gewaehlt: SpielerId | null;
  onWahl: (id: SpielerId) => void;
  beschriftung: string;
  /** Spieler, die man nicht wählen kann. */
  gesperrt?: ReadonlySet<SpielerId>;
  /** Text unter dem Namen, z. B. die Schätzung. */
  zusatz?: (s: Spieler) => string | undefined;
  /** So viele Zeilen darf der Text unter dem Namen haben (Standard 1). */
  zusatzZeilen?: number;
  /** Kacheln passen sich der Spielerzahl an (1, 2 oder 3 Spalten): passt auch mit 12 Spielern. */
  raster?: boolean;
  testID?: string;
};

/**
 * Wie viele Spalten die Spieler-Kacheln bekommen: wenige Spieler groß untereinander, viele
 * kleiner nebeneinander, damit nie gescrollt werden muss (DECISIONS.md).
 */
export function spaltenFuer(anzahl: number, kurz: boolean, sehrEng = false): 1 | 2 | 3 | 4 {
  // Passt der Bildschirm sonst nicht, stehen zwei oder drei Spieler nebeneinander in einer Zeile
  // statt untereinander (DECISIONS.md „Schätz & Wette: Knöpfe auf dem kleinsten Handy im Bild“).
  if (anzahl <= 3) return sehrEng && anzahl >= 2 ? (anzahl as 2 | 3) : 1;
  // Passt der Bildschirm sonst nicht, stehen schon fünf und sechs Spieler zu dritt nebeneinander,
  // sieben und acht zu viert: So sind es höchstens zwei Reihen.
  if (anzahl <= 8) return sehrEng ? (anzahl >= 7 ? 4 : anzahl >= 5 ? 3 : 2) : 2;
  if (anzahl <= 9 || !kurz) return 3;
  return 4;
}

/** Große Kacheln mit der Figur oben: nur bei wenigen Spielern und genug Platz. */
export function hochkantFuer(anzahl: number, kurz: boolean): boolean {
  return anzahl <= 6 && !kurz;
}

const SPALTEN_BREITE = { 1: '100%', 2: '50%', 3: '33.333%', 4: '25%' } as const;
const SPALTEN_AVATAR = { 1: 40, 2: 32, 3: 28, 4: 22 } as const;

/** Einen Spieler wählen, als Kacheln mit Avatar (Abstimmen, Wetten). */
export function SpielerWahl({
  spieler,
  gewaehlt,
  onWahl,
  beschriftung,
  gesperrt,
  zusatz,
  zusatzZeilen = 1,
  raster = false,
  testID,
}: WahlProps) {
  const { farben, modus } = useTheme();
  const kurz = useKurzerBildschirm();
  const sehrEng = useSehrEng();
  const winzig = useWinzig();
  // Bis sechs Spieler: große Kacheln mit der Figur oben, drei nebeneinander.
  const hochkant = raster && hochkantFuer(spieler.length, kurz);
  const spalten = hochkant ? 3 : raster ? spaltenFuer(spieler.length, kurz, sehrEng) : 1;
  const Haken = symbol.haken;
  // Lange Namen: Erst wird die Schrift kleiner, bei allen Kacheln gleich, dann erst wird gekürzt
  // (Prüfung 26.12.2026). Alle Kacheln sind gleich breit, darum misst die erste für alle.
  const schriftFaktor = useSchriftFaktor();
  const [namePlatz, setNamePlatz] = useState<number | null>(null);
  const nameFaktor = gemeinsamerNameFaktor(
    spieler.map((s) => s.name),
    namePlatz,
    schriftgroesse.text * schriftFaktor,
  );
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={beschriftung}
      style={raster ? styles.raster : styles.wahl}
      testID={testID}
    >
      {spieler.map((s, i) => {
        const aktiv = s.id === gewaehlt;
        const aus = gesperrt?.has(s.id) ?? false;
        const unter = zusatz?.(s);
        const kachel = (
          <Taste
            key={s.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: aktiv, disabled: aus }}
            accessibilityLabel={unter ? `${s.name}, ${unter}` : s.name}
            disabled={aus}
            onPress={() => onWahl(s.id)}
            testID={testID ? `${testID}-${s.id}` : undefined}
            style={[
              styles.kachel,
              raster && spalten > 1 && styles.klein,
              spalten === 4 && styles.winzig,
              hochkant && styles.hochkant,
              aktiv
                ? { borderColor: farben.akzent, backgroundColor: gewaehltFlaeche[modus] }
                : { borderColor: farben.linien, backgroundColor: farben.flaeche },
              aus && styles.aus,
            ]}
          >
            {/* Alle Figuren schauen normal: In der Auswahl hat noch niemand gewonnen oder verloren. */}
            <Avatar wahl={s.avatar} groesse={hochkant ? 40 : SPALTEN_AVATAR[spalten]} />
            <View style={hochkant ? styles.hochkantText : styles.flex}>
              <PassenderName
                name={s.name}
                mittig={hochkant}
                faktor={nameFaktor}
                onPlatz={i === 0 ? setNamePlatz : undefined}
              />
              {unter ? (
                <Schrift art="klein" gedaempft numberOfLines={zusatzZeilen} mittig={hochkant}>
                  {unter}
                </Schrift>
              ) : null}
            </View>
            {aktiv ? (
              <View style={[styles.haken, { backgroundColor: farben.akzent }]}>
                <Haken size={14} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
              </View>
            ) : null}
          </Taste>
        );
        // Im Raster steckt jede Kachel in einer Zelle mit fester Breite: So bleibt die
        // Spaltenzahl gleich, egal wie breit der Bildschirm ist.
        return raster ? (
          <View
            key={s.id}
            style={[
              styles.zelle,
              winzig && spalten === 4 && styles.zelleWinzig,
              { width: SPALTEN_BREITE[spalten] },
            ]}
          >
            {kachel}
          </View>
        ) : (
          kachel
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  reihum: { gap: abstand.m },
  reihumKurz: { gap: abstand.s },
  // Der eigene Abstand von `reihum` ist bekannt: Das Folgende rückt bis auf 4 pt an den tiefsten
  // Punkt des Bogens heran, ragt aber nie hinein (DECISIONS.md „Karten liegen nie über der Farbfläche“).
  reihumBand: { marginBottom: abstand.xs - abstand.m },
  reihumBandKurz: { marginBottom: abstand.xs - abstand.s },
  dran: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  einsatzKopf: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: abstand.s },
  flex: { flex: 1 },
  spannung: {
    flexGrow: 1,
    minHeight: 240,
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.l,
  },
  spannungSchatten: { position: 'absolute', left: 0, right: 0, textAlign: 'center' },
  spannungText: { color: textAufFlaeche, textAlign: 'center' },
  huepfReihe: { flexDirection: 'row', gap: abstand.m, height: 64, alignItems: 'flex-end' },
  weiter: { marginTop: abstand.s, gap: abstand.xs },
  ergebnis: { alignItems: 'center', gap: 2, paddingTop: abstand.xs },
  zeilen: { gap: 6 },
  zeilenFlach: { gap: 3 },
  spalten: { flexDirection: 'row', gap: 6 },
  spalte: { flex: 1 },
  zettel: {
    borderWidth: 2,
    borderBottomWidth: 2 + kante.kachel,
    borderRadius: radius.kachel,
    overflow: 'hidden',
  },
  zettelTitel: { paddingHorizontal: abstand.m - 2, paddingVertical: abstand.xs + 1 },
  zettelText: { gap: abstand.xs, paddingHorizontal: abstand.m - 2, paddingVertical: abstand.s },
  delta: {
    minWidth: 52,
    alignItems: 'center',
    paddingHorizontal: abstand.s + 2,
    paddingVertical: 2,
    borderRadius: radius.klein + 2,
  },
  deltaFlach: { paddingVertical: 0, minWidth: 46 },
  fett: { fontFamily: schriftfamilie.textFett },
  frage: {
    gap: abstand.s,
    paddingVertical: abstand.s + 2,
    paddingHorizontal: abstand.m - 2,
    borderWidth: 2.5,
    borderBottomWidth: 2.5 + kante.kachel,
    borderRadius: radius.gross,
  },
  frageFuss: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: abstand.s,
  },
  frageNummer: { flexGrow: 1, textAlign: 'right' },
  // Schrumpft mit: Ein langer Hinweis („Antwort in … · Dein Tipp: …“) bricht in der Karte um,
  // statt rechts hinauszulaufen.
  frageHinweis: {
    alignSelf: 'flex-start',
    flexShrink: 1,
    maxWidth: '100%',
    paddingHorizontal: abstand.s + 2,
    paddingVertical: 2,
    borderRadius: radius.klein,
  },
  frageHinweisText: { fontFamily: schriftfamilie.textFett },
  wahl: { gap: abstand.s },
  kachel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    paddingHorizontal: abstand.m,
    borderWidth: 2,
    borderBottomWidth: 2 + kante.kachel,
    borderRadius: radius.kachel,
  },
  hochkant: {
    flexDirection: 'column',
    justifyContent: 'center',
    gap: 2,
    minHeight: 0,
    paddingVertical: abstand.xs + 2,
    paddingHorizontal: abstand.xs,
  },
  hochkantText: { alignSelf: 'stretch' },
  haken: {
    position: 'absolute',
    top: -7,
    right: -7,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  raster: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -abstand.xs },
  zelle: { padding: abstand.xs },
  // Kleinstes Android-Handy, vier Spalten (viele Spieler): Die Reihen rücken 4 pt zusammen.
  wissenKnopf: { marginVertical: -abstand.xs },
  zelleWinzig: { paddingVertical: 2 },
  klein: { minHeight: TIPPFLAECHE_MIN, gap: abstand.s, paddingHorizontal: abstand.s },
  winzig: { gap: abstand.xs, paddingHorizontal: abstand.xs },
  aus: { opacity: 0.4 },
});
