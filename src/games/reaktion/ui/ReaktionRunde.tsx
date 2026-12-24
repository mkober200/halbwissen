import { useEffect, useRef, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { REAKTION } from '@/engine/scoring';
import type { SpielerId } from '@/engine/typen';
import {
  BandBlock,
  ChipDelta,
  ErgebnisKopf,
  Merkzettel,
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
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Avatar } from '@/ui/Avatar';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { saeulenSymbol, SYMBOL_GEWICHT } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, akzentFlaeche, kante, radius, textAufFlaeche } from '@/ui/tokens';
import { useHaptik } from '@/ui/zugang';
import { SOFORT_DRUECKEN } from '@/ui/webBeruehrung';
import {
  type Duell,
  type Durchgang,
  istFehlstart,
  LOBBY_VORLAUF_MS,
  reaktion,
  type ReaktionAktion,
  type ReaktionZustand,
  stand,
} from '../logic';

type Props = RundenProps<ReaktionZustand, ReaktionAktion>;

/** So lange steht das Ergebnis eines Durchgangs, dann beginnt der nächste von selbst. */
const DURCHGANG_ERGEBNIS_MS = 2_000;

/** Uhr für die Reaktionszeit: so genau wie möglich (SPEC 18.7: lokal gemessen). */
const jetzt = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

/**
 * Reaktion (SPEC 6.15, DECISIONS.md): Vor jedem Duell wetten alle anderen geheim, wer gewinnt.
 * Dann liegt das Handy zwischen den beiden Duellanten, die obere Hälfte ist um 180° gedreht.
 * Wer nach dem Signal zuerst tippt, gewinnt den Durchgang; Best of 3.
 */
export function ReaktionRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = reaktion.schritt(z);
  const am = schritt.offen[0];
  const duell = z.duelle[z.aktuell];
  // Nach dem letzten Durchgang erst dessen Ergebnis zeigen, dann das des Duells.
  const [gezeigt, setGezeigt] = useState(-1);
  const lobby = useLobbyZug();

  if (!duell) return null;
  if (z.schritt === 'wetten' && am) {
    return (
      <Reihum
        key={`re-wette-${z.aktuell}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Wetten {...props} duell={duell} wer={am} />
      </Reihum>
    );
  }
  if (lobby && z.schritt === 'duell') {
    // Lobby: Jeder Duellant tippt auf dem eigenen Handy (DECISIONS.md „Lobby: alle Spiele …“).
    const ich = lobby.ich;
    if (ich !== duell.a && ich !== duell.b) return null;
    return (
      <DuellAllein
        key={`re-allein-${z.aktuell}-${duell.durchgaenge.length}`}
        {...props}
        duell={duell}
        ich={ich}
      />
    );
  }
  if (z.schritt === 'duell' || (z.schritt === 'ergebnis' && gezeigt !== z.aktuell && !lobby)) {
    return (
      <DuellAnsicht
        key={`re-duell-${z.aktuell}`}
        {...props}
        duell={duell}
        entschieden={z.schritt === 'ergebnis'}
        onEntschieden={() => setGezeigt(z.aktuell)}
      />
    );
  }
  if (z.schritt === 'ergebnis') {
    return (
      <Spannung key={`re-ergebnis-${z.aktuell}`}>
        <Ergebnis {...props} duell={duell} />
      </Spannung>
    );
  }
  return null;
}

function Wetten({ spieler, senden, duell, wer }: Props & { duell: Duell; wer: SpielerId }) {
  const { t } = useTranslation();
  const a = spielerMitId(spieler, duell.a);
  const b = spielerMitId(spieler, duell.b);
  const nameVon = (id: SpielerId | null) => (id ? spielerMitId(spieler, id).name : '');
  return (
    <SiegerwetteEingabe
      spieler={[a, b]}
      chips={spielerMitId(spieler, wer).chips}
      frage={t('reaktion.wetteFrage', { a: a.name, b: b.name })}
      knopf={(wette) =>
        wette.einsatz > 0 && wette.auf
          ? t('reaktion.setzenMit', { betrag: wette.einsatz, name: nameVon(wette.auf) })
          : t('reaktion.setzenOhne')
      }
      onAbgeben={(wette) => senden({ typ: 'wette', spieler: wer, ...wette })}
    />
  );
}

type Phase = 'bereit' | 'warten' | 'signal' | 'ergebnis';

/**
 * Das Duell auf einem Handy: erst „Legt das Handy zwischen euch“, dann laufen die Durchgänge
 * von selbst nacheinander. Die Zeit wird hier gemessen; die Engine bekommt nur die Zeiten.
 */
function DuellAnsicht({
  zustand: z,
  spieler,
  pausiert,
  senden,
  duell,
  entschieden,
  onEntschieden,
}: Props & { duell: Duell; entschieden: boolean; onEntschieden: () => void }) {
  const { t } = useTranslation();
  const haptik = useHaptik();
  // Nach dem Fortsetzen einer Partie kann das Duell schon entschieden sein.
  const [phase, setPhase] = useState<Phase>(entschieden ? 'ergebnis' : 'bereit');
  const signalUm = useRef(0);
  const gemeldet = useRef(false);
  const nummer = duell.durchgaenge.length;
  const wartezeit = duell.wartezeiten[nummer] ?? REAKTION.wartenMinMs;

  // Warten auf das Signal, dann höchstens 3 s Zeit zum Tippen.
  useEffect(() => {
    if (phase !== 'warten' || pausiert) return;
    gemeldet.current = false;
    signalUm.current = jetzt() + wartezeit;
    const signal = setTimeout(() => {
      signalUm.current = jetzt();
      setPhase('signal');
    }, wartezeit);
    return () => clearTimeout(signal);
  }, [phase, pausiert, wartezeit]);

  useEffect(() => {
    if (phase !== 'signal' || pausiert) return;
    const zuSpaet = setTimeout(() => {
      if (gemeldet.current) return;
      gemeldet.current = true;
      setPhase('ergebnis');
      senden({ typ: 'reaktion', spieler: duell.a, zeitMs: null });
      senden({ typ: 'reaktion', spieler: duell.b, zeitMs: null });
    }, REAKTION.tippenBisMs);
    return () => clearTimeout(zuSpaet);
  }, [phase, pausiert, senden, duell.a, duell.b]);

  // Nach dem Ergebnis eines Durchgangs: der nächste, oder das Ergebnis des Duells.
  useEffect(() => {
    if (phase !== 'ergebnis' || pausiert) return;
    const zeit = setTimeout(
      () => (entschieden ? onEntschieden() : setPhase('warten')),
      DURCHGANG_ERGEBNIS_MS,
    );
    return () => clearTimeout(zeit);
  }, [phase, pausiert, entschieden, onEntschieden]);

  const tippen = (wer: SpielerId) => {
    // In der Pause zählt kein Tippen; danach beginnt das Warten neu.
    if ((phase !== 'warten' && phase !== 'signal') || gemeldet.current || pausiert) return;
    gemeldet.current = true;
    const zeitMs = Math.round(jetzt() - signalUm.current);
    const anderer = wer === duell.a ? duell.b : duell.a;
    haptik(phase === 'signal' ? 'tipp' : 'fehler');
    setPhase('ergebnis');
    senden({ typ: 'reaktion', spieler: wer, zeitMs });
    senden({ typ: 'reaktion', spieler: anderer, zeitMs: null });
  };

  const a = spielerMitId(spieler, duell.a);
  const b = spielerMitId(spieler, duell.b);

  if (phase === 'bereit') {
    return (
      <Block testID="re-bereit">
        <BandBlock>
          <View style={styles.gegen}>
            <View style={styles.person}>
              <Avatar wahl={a.avatar} groesse={64} stimmung="dran" />
              <Schrift art="ueberschrift" mittig numberOfLines={1}>
                {a.name}
              </Schrift>
            </View>
            <Schrift art="titel">{t('reaktion.gegen')}</Schrift>
            <View style={styles.person}>
              <Avatar wahl={b.avatar} groesse={64} stimmung="dran" />
              <Schrift art="ueberschrift" mittig numberOfLines={1}>
                {b.name}
              </Schrift>
            </View>
          </View>
        </BandBlock>
        <Merkzettel text={t('reaktion.bereitText', { a: a.name, b: b.name })} />
        <Knopf
          titel={t('reaktion.los')}
          onPress={() => setPhase('warten')}
          deaktiviert={pausiert}
          testID="re-start"
        />
      </Block>
    );
  }

  const letzter =
    phase === 'ergebnis' ? duell.durchgaenge[duell.durchgaenge.length - 1] : undefined;
  const s = stand(duell);
  return (
    <View style={styles.feld} testID="re-feld">
      {/* Oben sitzt der zweite Duellant gegenüber: seine Hälfte steht auf dem Kopf. */}
      <Haelfte
        name={b.name}
        siege={s[duell.b] ?? 0}
        phase={phase}
        ergebnis={letzter}
        ich={duell.b}
        gedreht
        onTippen={() => tippen(duell.b)}
      />
      <Haelfte
        name={a.name}
        siege={s[duell.a] ?? 0}
        phase={phase}
        ergebnis={letzter}
        ich={duell.a}
        onTippen={() => tippen(duell.a)}
      />
    </View>
  );
}

/**
 * Lobby: ein Durchgang auf dem eigenen Handy. Erst kurz „Achtung …“ (dabei steht, wie der letzte
 * Durchgang ausging), dann das Warten auf das Signal. Das Handy misst die eigene Zeit und meldet
 * nur sie; ob man schneller war, entscheidet der Host aus beiden Zeiten.
 */
function DuellAllein({
  zustand: z,
  spieler,
  pausiert,
  senden,
  duell,
  ich,
}: Props & { duell: Duell; ich: SpielerId }) {
  const { t } = useTranslation();
  const haptik = useHaptik();
  const [phase, setPhase] = useState<'achtung' | 'warten' | 'signal' | 'gemeldet'>('achtung');
  const [zeit, setZeit] = useState<number | null>(null);
  const signalUm = useRef(0);
  const gemeldet = useRef(false);
  const nummer = duell.durchgaenge.length;
  const wartezeit = duell.wartezeiten[nummer] || REAKTION.wartenMinMs;

  useEffect(() => {
    if (phase !== 'achtung' || pausiert) return;
    const los = setTimeout(() => setPhase('warten'), LOBBY_VORLAUF_MS);
    return () => clearTimeout(los);
  }, [phase, pausiert]);

  useEffect(() => {
    if (phase !== 'warten' || pausiert) return;
    signalUm.current = jetzt() + wartezeit;
    const signal = setTimeout(() => {
      signalUm.current = jetzt();
      setPhase('signal');
    }, wartezeit);
    return () => clearTimeout(signal);
  }, [phase, pausiert, wartezeit]);

  useEffect(() => {
    if (phase !== 'signal' || pausiert) return;
    const zuSpaet = setTimeout(() => {
      if (gemeldet.current) return;
      gemeldet.current = true;
      setPhase('gemeldet');
      senden({ typ: 'reaktion', spieler: ich, zeitMs: null });
    }, REAKTION.tippenBisMs);
    return () => clearTimeout(zuSpaet);
  }, [phase, pausiert, senden, ich]);

  const tippen = () => {
    if ((phase !== 'warten' && phase !== 'signal') || gemeldet.current || pausiert) return;
    gemeldet.current = true;
    const zeitMs = Math.round(jetzt() - signalUm.current);
    haptik(phase === 'signal' ? 'tipp' : 'fehler');
    setZeit(zeitMs);
    setPhase('gemeldet');
    senden({ typ: 'reaktion', spieler: ich, zeitMs });
  };

  const gegner = spielerMitId(spieler, ich === duell.a ? duell.b : duell.a);
  const letzter = duell.durchgaenge[nummer - 1];
  let text: string;
  if (phase === 'achtung') {
    text = letzter ? ergebnisText(t, letzter, ich) : t('reaktion.lobbyAchtung');
  } else if (phase === 'gemeldet') {
    text =
      zeit === null
        ? t('reaktion.zuLangsam')
        : istFehlstart(zeit)
          ? t('reaktion.zuFrueh')
          : t('reaktion.lobbyZeit', { ms: zeit });
  } else text = phase === 'signal' ? t('reaktion.jetzt') : t('reaktion.warten');

  return (
    <View style={styles.feld} testID="re-allein">
      <Schrift art="etikett" mittig>
        {t('reaktion.lobbyGegen', { name: gegner.name })}
      </Schrift>
      <Haelfte
        name={spielerMitId(spieler, ich).name}
        siege={stand(duell)[ich] ?? 0}
        phase={phase === 'signal' ? 'signal' : 'warten'}
        ergebnis={undefined}
        text={text}
        ich={ich}
        onTippen={tippen}
      />
    </View>
  );
}

/**
 * Eine Hälfte des geteilten Bildschirms. Das Signal ist Farbwechsel und großes Symbol. Wer in der
 * Lobby nur zuschaut, bekommt sie kleiner und ohne Tippfläche.
 */
export function Haelfte({
  name,
  siege,
  phase,
  ergebnis,
  text,
  ich,
  gedreht = false,
  zuschauen = false,
  onTippen,
}: {
  name: string;
  siege: number;
  phase: Phase;
  ergebnis: Durchgang | undefined;
  /** Lobby: Was in der Mitte steht, legt der Aufrufer fest. */
  text?: string;
  ich: SpielerId;
  gedreht?: boolean;
  /** Lobby: Wer nicht duelliert, schaut nur zu; Tippen löst nichts aus. */
  zuschauen?: boolean;
  onTippen?: () => void;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const signal = phase === 'signal';
  const Blitz = saeulenSymbol.skill;
  const schrift = signal ? textAufFlaeche : farben.text;

  let mitte: string;
  if (text !== undefined) mitte = text;
  else if (phase === 'ergebnis' && ergebnis) mitte = ergebnisText(t, ergebnis, ich);
  else if (phase === 'ergebnis') mitte = '';
  else mitte = signal ? t('reaktion.jetzt') : t('reaktion.warten');

  const flaeche = [
    styles.haelfte,
    signal
      ? { backgroundColor: akzentFlaeche.basis, borderColor: akzentFlaeche.kante }
      : { backgroundColor: farben.flaeche, borderColor: farben.linien },
    gedreht && styles.gedreht,
  ];
  const inhalt = (
    <>
      <View style={styles.kopf}>
        <Schrift art="textFett" farbe={schrift} numberOfLines={1} style={styles.flex}>
          {name}
        </Schrift>
        <Schrift art="textFett" farbe={schrift}>
          {t('reaktion.siege', { count: siege })}
        </Schrift>
      </View>
      <View style={styles.mitte}>
        {signal ? (
          <Blitz size={zuschauen ? 48 : 96} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
        ) : null}
        <Schrift
          art={zuschauen ? 'ueberschrift' : 'titel'}
          farbe={schrift}
          mittig
          testID={zuschauen ? `re-zuschauen-text-${ich}` : 're-text'}
        >
          {mitte}
        </Schrift>
      </View>
    </>
  );
  if (zuschauen) {
    return (
      <View
        accessible
        accessibilityLabel={`${t('reaktion.haelfte', { name })}: ${mitte}`}
        accessibilityLiveRegion="polite"
        style={[flaeche, styles.zuschauen]}
        testID={`re-zuschauen-${ich}`}
      >
        {inhalt}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('reaktion.haelfte', { name })}
      accessibilityHint={t('reaktion.tippenHinweis')}
      accessibilityLiveRegion="assertive"
      // onPressIn kommt auf iOS und Android ohne Verzögerung, die Zeit stimmt also.
      onPressIn={onTippen}
      {...SOFORT_DRUECKEN}
      style={flaeche}
      testID={`re-haelfte-${ich}`}
    >
      {inhalt}
    </Pressable>
  );
}

export function ergebnisText(t: TFunction, d: Durchgang, ich: SpielerId): string {
  if (d.sieger === null) return t('reaktion.keiner');
  if (d.sieger === ich) {
    const zeit = d.zeiten[ich];
    return d.grund === 'fehlstart' || zeit === null || zeit === undefined
      ? t('reaktion.gewonnen')
      : t('reaktion.gewonnenZeit', { ms: zeit });
  }
  return d.grund === 'fehlstart' ? t('reaktion.zuFrueh') : t('reaktion.zuLangsam');
}

function Ergebnis({ spieler, senden, duell }: Props & { duell: Duell }) {
  const { t } = useTranslation();
  const s = stand(duell);
  const chips = duell.chips ?? {};
  const sieger = duell.sieger ? spielerMitId(spieler, duell.sieger) : null;
  const reihe = [duell.a, duell.b, ...duell.wettende];
  return (
    <Block testID="aufloesung">
      <ErgebnisKopf
        wert={sieger ? t('reaktion.sieger', { name: sieger.name }) : t('reaktion.unentschieden')}
        unten={t('reaktion.endstand', {
          a: spielerMitId(spieler, duell.a).name,
          b: spielerMitId(spieler, duell.b).name,
          sa: s[duell.a] ?? 0,
          sb: s[duell.b] ?? 0,
        })}
        klein
      />
      <Zeilen>
        {reihe.map((id) => {
          const p = spielerMitId(spieler, id);
          const wette = duell.wetten[id];
          let zusatz: string | undefined;
          if (id === duell.a || id === duell.b) zusatz = t('reaktion.siege', { count: s[id] ?? 0 });
          else if (wette && wette.auf && wette.einsatz > 0) {
            zusatz = t('reaktion.gesetztAuf', {
              betrag: wette.einsatz,
              name: spielerMitId(spieler, wette.auf).name,
            });
          } else zusatz = t('reaktion.ohneWette');
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={zusatz}
              hinten={<ChipDelta betrag={chips[id] ?? 0} spieler={id} />}
              hervorgehoben={id === duell.sieger}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gegen: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.m,
    paddingVertical: abstand.xs,
  },
  person: { flex: 1, alignItems: 'center', gap: abstand.s },
  feld: { flex: 1, gap: abstand.s, minHeight: 360 },
  haelfte: {
    flex: 1,
    borderWidth: 2,
    // Wie eine Karte im neuen Design: dickere Unterkante (DECISIONS.md „Neues Design“).
    borderBottomWidth: kante.kachel,
    borderRadius: radius.gross,
    padding: abstand.m,
  },
  gedreht: { transform: [{ rotate: '180deg' }] },
  zuschauen: { flex: 0, minHeight: 150, padding: abstand.s },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  mitte: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: abstand.s },
});
