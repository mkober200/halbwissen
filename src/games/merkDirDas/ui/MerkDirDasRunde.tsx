import { staffelSatz } from '@/partie/staffelText';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { MERK_DIR_DAS, ZEITRENNEN } from '@/engine/scoring';
import { zeigePlatz } from '@/engine/zeitrennen';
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
  useKurzerBildschirm,
  useSehrEng,
  WeiterKnopf,
  Zeilen,
  Block,
} from '@/partie/ui/gemeinsam';
import { GleichstandHinweis, wettText } from '@/partie/ui/Gleichstand';
import { RUECKMELDUNG_MS } from '@/partie/ui/Rueckmeldung';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { useKlang } from '@/ui/klang';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, kante, minusFlaeche, plusFlaeche, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';
import { useHaptik } from '@/ui/zugang';
import {
  aktuelleAufgabe,
  type Aufgabe,
  anzahlAufgaben,
  aufgabenNummer,
  merkDirDas,
  type MerkDirDasAktion,
  type MerkDirDasZustand,
  SYMBOLE,
  waehlbar,
} from '../logic';
import { MERK_SYMBOLE } from './symbolset';
import { Taste } from '@/ui/Taste';

/** So lange bleibt die Lösung stehen, wenn die Aufgabe verloren ist. */
const LOESUNG_MS = 2_500;

type Props = RundenProps<MerkDirDasZustand, MerkDirDasAktion>;

const NACH_ID = new Map(SYMBOLE.map((s) => [s.id, s]));

const jetzt = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

/**
 * Was fehlt? (früher „Merk dir das“; SPEC 6.21, DECISIONS.md „Was fehlt? statt Merk dir das“):
 * Erst wettet jeder geheim, wer am Ende vorn liegt. Dann hat reihum jeder einen eigenen Durchgang:
 * Handy weitergeben und starten. Oben stehen alle Symbole, unten dieselben ohne eines; auf Zeit
 * tippt man oben das an, das unten fehlt. Merken muss man sich nichts.
 */
export function MerkDirDasRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = merkDirDas.schritt(z);
  const am = schritt.offen[0];
  if (z.schritt === 'wetten' && am) {
    return (
      <Reihum
        key={`md-wette-${am}`}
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
  if (z.schritt === 'spielen' && am) {
    return <Zug key={`md-${am}-${aufgabenNummer(z, am)}`} {...props} wer={am} />;
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="md-aufloesung">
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
      frage={t('merkDirDas.wetteFrage')}
      knopf={(wette) =>
        wette.einsatz > 0 && wette.auf
          ? t('merkDirDas.setzenMit', { betrag: wette.einsatz, name: nameVon(wette.auf) })
          : t('merkDirDas.setzenOhne')
      }
      onAbgeben={(wette) => senden({ typ: 'wette', spieler: wer, ...wette })}
    />
  );
}

type Phase = 'bereit' | 'antworten';

function Zug({ zustand: z, spieler, pausiert, senden, wer }: Props & { wer: SpielerId }) {
  // Passt der Bildschirm selbst mit flachen Kacheln nicht, rückt alles zusammen, und der Satz
  // „Unten fehlt eines davon“ entfällt: Die Überschrift fragt schon „Was fehlt unten?“.
  const sehrEng = useSehrEng();
  const { t } = useTranslation();
  const { farben } = useTheme();
  const haptik = useHaptik();
  const klang = useKlang();
  const [phase, setPhase] = useState<Phase>('bereit');
  const [getippt, setGetippt] = useState<string | null>(null);
  const [zeitUm, setZeitUm] = useState(false);
  const aufgabe = aktuelleAufgabe(z, wer);
  const nummer = aufgabenNummer(z, wer);
  // Stoppuhr ab dem geänderten Bild; Pausen zählen nicht mit.
  const beginn = useRef(0);
  const pauseSeit = useRef<number | null>(null);
  useEffect(() => {
    if (phase !== 'antworten') return;
    if (pausiert) pauseSeit.current = jetzt();
    else if (pauseSeit.current !== null) {
      beginn.current += jetzt() - pauseSeit.current;
      pauseSeit.current = null;
    }
  }, [pausiert, phase]);

  // Nach dem Tipp kurz grün bzw. rot, dann abgeben.
  const abgabe = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (abgabe.current) clearTimeout(abgabe.current);
    },
    [],
  );

  const s = spielerMitId(spieler, wer);
  if (!aufgabe) return null;

  const versuche = z.versuche[wer] ?? [];
  const tippen = (id: string) => {
    if (getippt !== null || zeitUm || pausiert || versuche.includes(id)) return;
    const zeitMs = Math.max(0, Math.round(jetzt() - beginn.current));
    const richtig = id === aufgabe.loesung;
    haptik(richtig ? 'erfolg' : 'fehler');
    klang(richtig ? 'richtig' : 'falsch');
    if (!richtig && versuche.length + 1 < MERK_DIR_DAS.fehlerMax) {
      // 5 s Strafe: Das Symbol wird rot und gesperrt, die Zeit läuft weiter.
      senden({ typ: 'antwort', spieler: wer, wahl: id, zeitMs });
      return;
    }
    setGetippt(id);
    // Beim zweiten falschen Tipp bleibt die Lösung länger stehen, damit man sie sieht.
    abgabe.current = setTimeout(
      () => senden({ typ: 'antwort', spieler: wer, wahl: id, zeitMs }),
      richtig ? RUECKMELDUNG_MS : LOESUNG_MS,
    );
  };

  function zurAntwort() {
    beginn.current = jetzt();
    pauseSeit.current = null;
    setPhase('antworten');
  }

  if (phase === 'bereit') {
    return (
      <Bereit
        spieler={s}
        titel={
          nummer === 0
            ? t('merkDirDas.bereit', { name: s.name })
            : t('merkDirDas.aufgabe', { nummer: nummer + 1, anzahl: anzahlAufgaben(z) })
        }
        oben={
          nummer === 0
            ? t('merkDirDas.aufgabe', { nummer: 1, anzahl: anzahlAufgaben(z) })
            : undefined
        }
        obenTestID="md-aufgabe"
        text={[
          aufgabe.variante === 'neu'
            ? t('merkDirDas.bereitNeu', { anzahl: aufgabe.vorher.length })
            : t('merkDirDas.bereitFehlt', { anzahl: aufgabe.vorher.length }),
          ...(nummer === 0 ? [t('merkDirDas.gesamt')] : []),
        ].join(' ')}
        fett={t('zeitrennen.chips', {
          plaetze: staffelSatz(t, ZEITRENNEN.sieger, z.teilnehmer.length),
        })}
        knopf={t('merkDirDas.los', { name: s.name })}
        onLos={zurAntwort}
        deaktiviert={pausiert}
        testID="md-bereit"
        knopfTestID="md-start"
      />
    );
  }

  const richtig = getippt !== null || zeitUm ? aufgabe.loesung : null;
  return (
    <View style={[styles.zug, sehrEng && styles.zugEng]} testID="md-antworten">
      <Kopf
        key="antworten"
        titel={aufgabe.variante === 'neu' ? t('merkDirDas.frageNeu') : t('merkDirDas.frageFehlt')}
        dauerMs={MERK_DIR_DAS.antwortMs}
        laeuft={!pausiert && getippt === null && !zeitUm}
        onAbgelaufen={() => {
          // Zeit um: Die Lösung leuchtet grün auf, dann geht es weiter (Wunsch des Nutzers).
          setZeitUm(true);
          haptik('fehler');
          abgabe.current = setTimeout(
            () => senden({ typ: 'zeitAbgelaufen', spieler: wer }),
            LOESUNG_MS,
          );
        }}
      />
      {zeitUm ? (
        <Schrift
          art="textFett"
          farbe={farben.falsch}
          testID="md-zeitum"
          accessibilityLiveRegion="assertive"
        >
          {t('merkDirDas.zeitUm')}
        </Schrift>
      ) : getippt !== null ? (
        <Schrift
          art="textFett"
          farbe={getippt === aufgabe.loesung ? farben.richtig : farben.falsch}
          testID="md-rueckmeldung"
          accessibilityLiveRegion="assertive"
        >
          {getippt === aufgabe.loesung ? t('merkDirDas.richtig') : t('merkDirDas.falsch')}
        </Schrift>
      ) : versuche.length > 0 ? (
        <Schrift
          art="textFett"
          farbe={farben.falsch}
          testID="md-strafe"
          accessibilityLiveRegion="assertive"
        >
          {t('merkDirDas.strafe')}
        </Schrift>
      ) : (
        // Platzhalter in Zeilenhöhe: Kommt „Falsch!“ dazu, rutscht das Raster nicht nach unten.
        <Schrift
          art="textFett"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {'\u00a0'}
        </Schrift>
      )}
      <View style={styles.aufgabe}>
        {aufgabe.variante === 'neu' ? (
          <>
            <Raster ids={aufgabe.nachher} klein />
            <Schrift art="textFett">{t('merkDirDas.waehleNeu')}</Schrift>
            <Optionen
              aufgabe={aufgabe}
              onTippen={tippen}
              getippt={getippt}
              richtig={richtig}
              gesperrt={versuche}
            />
          </>
        ) : (
          <>
            {/* Oben alle Symbole zum Antippen, unten dieselben ohne eines (nur zum Vergleichen). */}
            <Raster
              ids={aufgabe.vorher}
              onTippen={tippen}
              getippt={getippt}
              richtig={richtig}
              gesperrt={versuche}
              testID="md-oben"
            />
            {sehrEng ? null : (
              <Schrift art="klein" gedaempft testID="md-waehle-fehlt">
                {t('merkDirDas.waehleFehlt')}
              </Schrift>
            )}
            <View style={sehrEng ? styles.untenEng : null}>
              <Raster ids={aufgabe.nachher} klein testID="md-unten" />
            </View>
          </>
        )}
        {/* In der Pause liegt ein Schild über der Aufgabe: Sonst könnte man in Ruhe suchen und
          danach sofort tippen (DECISIONS „Vorschläge aus dem Prüfbericht“, 22). */}
        {pausiert && getippt === null && !zeitUm ? (
          <View
            style={[styles.schild, { backgroundColor: farben.flaeche, borderColor: farben.text }]}
            testID="md-pause-schild"
          >
            <Schrift art="ueberschrift" mittig>
              {t('merkDirDas.pauseSchild')}
            </Schrift>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function Kopf({
  titel,
  dauerMs,
  laeuft,
  onAbgelaufen,
}: {
  titel: string;
  dauerMs: number;
  laeuft: boolean;
  onAbgelaufen: () => void;
}) {
  return (
    <BandBlock>
      <View style={styles.dran}>
        <Schrift art="ueberschrift" style={styles.flex} accessibilityLiveRegion="polite">
          {titel}
        </Schrift>
        <Timer
          dauerMs={dauerMs}
          festeZeit
          laeuft={laeuft}
          onAbgelaufen={onAbgelaufen}
          groesse={52}
          gefuellt
          testID="md-timer"
        />
      </View>
    </BandBlock>
  );
}

/**
 * Die Symbole in 4 Reihen: 16 in 4 Spalten, 20 in 5, 24 in 6 (bis 16 immer 4 Spalten), damit
 * auch die letzte Aufgabe auf den Bildschirm passt. Mit `onTippen` sind sie Knöpfe.
 */
function Raster({
  ids,
  onTippen,
  getippt = null,
  richtig = null,
  gesperrt = [],
  klein = false,
  testID,
}: {
  ids: readonly string[];
  onTippen?: (id: string) => void;
  getippt?: string | null;
  richtig?: string | null;
  /** Schon falsch getippte Symbole: rot und gesperrt. */
  gesperrt?: readonly string[];
  klein?: boolean;
  testID?: string;
}) {
  const kurz = useKurzerBildschirm();
  const sehrEng = useSehrEng();
  const spalten = Math.max(4, Math.ceil(ids.length / 4));
  const groesse = Math.round(((klein && sehrEng ? 26 : klein || kurz ? 30 : 40) * 4) / spalten);
  // Passt es nicht (z. B. 16 Symbole auf einem normalen iPhone), werden die Kacheln flacher
  // statt schmaler; antippbare bleiben mindestens 48 pt hoch (DECISIONS.md „Kein Scrollen“).
  const form = klein
    ? sehrEng
      ? styles.flachKleinSehr
      : kurz
        ? styles.flachKlein
        : null
    : sehrEng
      ? styles.flachSehr
      : kurz
        ? styles.flach
        : null;
  return (
    <View style={styles.raster} testID={testID}>
      {ids.map((id) => (
        <View key={id} style={[styles.zelle, { width: `${100 / spalten}%` }]}>
          <SymbolKachel
            id={id}
            groesse={groesse}
            onTippen={gesperrt.includes(id) ? undefined : onTippen}
            zustand={
              id === richtig ? 'richtig' : id === getippt || gesperrt.includes(id) ? 'falsch' : null
            }
            klein={klein}
            form={form}
          />
        </View>
      ))}
    </View>
  );
}

function SymbolKachel({
  id,
  groesse,
  onTippen,
  zustand,
  klein = false,
  form = null,
}: {
  id: string;
  groesse: number;
  onTippen?: (id: string) => void;
  zustand: 'richtig' | 'falsch' | null;
  klein?: boolean;
  /** Flachere Form, wenn der Bildschirm knapp ist. */
  form?: ViewStyle | null;
}) {
  const { farben } = useTheme();
  const eintrag = NACH_ID.get(id);
  const Symbol = eintrag ? MERK_SYMBOLE[eintrag.symbol] : undefined;
  const rand =
    zustand === 'richtig' ? plusFlaeche : zustand === 'falsch' ? minusFlaeche : farben.linien;
  const inhalt = (
    <View
      style={[
        styles.kachel,
        klein && styles.kachelKlein,
        form,
        { backgroundColor: farben.flaeche, borderColor: rand },
        zustand && styles.kachelMarkiert,
      ]}
    >
      {Symbol ? <Symbol size={groesse} color={farben.text} weight={SYMBOL_GEWICHT} /> : null}
    </View>
  );
  if (!onTippen) {
    return (
      <View accessible accessibilityLabel={eintrag?.name}>
        {inhalt}
      </View>
    );
  }
  return (
    <Taste
      auswahl
      accessibilityRole="button"
      accessibilityLabel={eintrag?.name}
      onPress={() => onTippen(id)}
      testID={`md-symbol-${id}`}
    >
      {inhalt}
    </Taste>
  );
}

/** Unten: 4 Möglichkeiten, groß zum Tippen, eine davon fehlt bzw. ist neu. */
function Optionen({
  aufgabe,
  onTippen,
  getippt,
  richtig,
  gesperrt,
}: {
  aufgabe: Aufgabe;
  onTippen: (id: string) => void;
  getippt: string | null;
  richtig: string | null;
  gesperrt: readonly string[];
}) {
  return (
    <View style={styles.optionen}>
      {waehlbar(aufgabe).map((id) => (
        <View key={id} style={styles.option}>
          <SymbolKachel
            id={id}
            groesse={44}
            onTippen={onTippen}
            zustand={id === richtig ? 'richtig' : id === getippt ? 'falsch' : null}
          />
        </View>
      ))}
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const e = z.ergebnis;
  if (!e) return null;
  // Nach Platz: Wer alles geschafft hat, steht vorn (`werteZeitrennen`); ohne Platz ganz unten.
  const rang = (id: SpielerId) => e.platz[id] ?? Number.POSITIVE_INFINITY;
  const reihe = [...z.teilnehmer].sort((a, b) => rang(a) - rang(b));
  const namen = e.erste.map((id) => spielerMitId(spieler, id).name).join(', ');
  const geschafft = (id: SpielerId) => (z.antworten[id] ?? []).filter((a) => a.richtig).length;
  return (
    <Block testID="aufloesung">
      <ErgebnisKopf
        wert={e.erste.length > 0 ? t('merkDirDas.vorn', { name: namen }) : t('merkDirDas.keiner')}
        klein
      />
      <GleichstandHinweis vorn={e.erste} spieler={spieler} />
      <Zeilen>
        {reihe.map((id) => {
          const p = spielerMitId(spieler, id);
          const gesamt = e.zeiten[id];
          const ergebnis =
            gesamt === null || gesamt === undefined
              ? t('merkDirDas.nichtsRichtig')
              : t('merkDirDas.gesamtZeit', {
                  sekunden: (gesamt / 1000).toFixed(1).replace('.', ','),
                  richtig: geschafft(id),
                  anzahl: anzahlAufgaben(z),
                });
          // „Platz N“ nur, wenn der Platz Chips bringt. Platz, Anzahl und Zeit stehen im selben
          // Teil: Die Zeile zeigt nur den ersten Teil vor „ · “, sonst stünde dort nur „Platz 1“.
          // In zwei Spalten (ab 8 Spielern) ist dafür kein Platz: Dort bleibt es bei „Platz 1“.
          const platz = zeigePlatz(e.platz[id], geschafft(id), z.teilnehmer.length)
            ? e.platz[id]
            : undefined;
          const teile = [
            platz === undefined ? ergebnis : t('zeitrennen.platzMit', { platz, ergebnis }),
          ];
          const zuWette = wettText(t, spieler, z.wetten[id], e.erste);
          if (zuWette) teile.push(zuWette);
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={teile.join(' · ')}
              zusatzSchmal={platz === undefined ? undefined : t('zeitrennen.platz', { platz })}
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
  aufgabe: { gap: abstand.m },
  schild: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: abstand.l,
    borderWidth: 2,
    borderBottomWidth: kante.kachel,
    borderRadius: radius.kachel,
  },
  zugEng: { gap: abstand.s },
  // Ohne den Satz dazwischen: etwas Luft, damit die beiden Gruppen getrennt bleiben.
  untenEng: { marginTop: abstand.s },
  dran: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
  raster: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -abstand.xs },
  zelle: { padding: abstand.xs },
  kachel: {
    aspectRatio: 1,
    minHeight: TIPPFLAECHE_MIN,
    borderWidth: 2,
    // Wie eine Karte im neuen Design: dickere Unterkante (DECISIONS.md „Neues Design“).
    borderBottomWidth: kante.kachel,
    borderRadius: radius.kachel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Die Gruppe zum Vergleichen ist nicht antippbar und darf flacher sein.
  kachelKlein: { aspectRatio: 1.35, minHeight: 0, borderBottomWidth: 2 },
  kachelMarkiert: { borderWidth: 4, borderBottomWidth: kante.kachel + 2 },
  flach: { aspectRatio: 1.3 },
  flachSehr: { aspectRatio: 1.6 },
  flachKlein: { aspectRatio: 2 },
  flachKleinSehr: { aspectRatio: 3 },
  optionen: { flexDirection: 'row', marginHorizontal: -abstand.xs },
  option: { flex: 1, padding: abstand.xs },
});
