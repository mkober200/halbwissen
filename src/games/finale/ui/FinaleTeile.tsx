import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { FINALE } from '@/engine/scoring';
import type { Spieler, SpielerId } from '@/engine/typen';
import {
  Block,
  ChipDelta,
  FrageKopf,
  Merkzettel,
  spielerMitId,
  WeiterKnopf,
  Zeilen,
  useKurzerBildschirm,
} from '@/partie/ui/gemeinsam';
import { useSetzeKopfDurchgang } from '@/partie/ui/kopfDurchgang';
import { AntwortOption } from '@/partie/ui/Rueckmeldung';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Auswahl } from '@/ui/Auswahl';
import { ChipAnzeige } from '@/ui/ChipAnzeige';
import { EinsatzRegler } from '@/ui/EinsatzRegler';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';
import { formatiereZahl } from '@/ui/zahlen';

import {
  type Aufdeckung,
  betragProFrage,
  FINALE_STUFEN,
  type FinaleLoesung,
  type FinaleStufe,
  finaleAenderung,
  schnellEinsatz,
} from '../logic';

const BUCHSTABEN = ['A', 'B', 'C', 'D'] as const;

/** „Leicht“, „Mittel“ oder „Schwer“. */
export function useStufenName(): (stufe: FinaleStufe) => string {
  const { t } = useTranslation();
  return (stufe) => t(`finale.stufe${stufe}`);
}

/**
 * Einsatz und Stufe (DECISIONS.md „Finale: Einsatz, Schwierigkeit, drei Fragen“): oben die Stufe,
 * darunter der Einsatz mit Regler und „Nichts“, „Hälfte“, „Alles“. Darunter steht, was drei
 * richtige oder drei falsche Antworten bei dieser Wahl bedeuten.
 */
export function FinaleWahl({
  chips,
  onSetzen,
}: {
  chips: number;
  onSetzen: (betrag: number, stufe: FinaleStufe) => void;
}) {
  const { t } = useTranslation();
  const name = useStufenName();
  const [betrag, setBetrag] = useState(0);
  const [stufe, setStufe] = useState<FinaleStufe>(FINALE.stufeOhneWahl);
  const plus = finaleAenderung(betrag, stufe, FINALE.fragen);
  const minus = -finaleAenderung(betrag, stufe, 0);
  return (
    <Block testID="finale-wahl">
      <Schrift art="textFett">{t('finale.stufeTitel')}</Schrift>
      <Auswahl<string>
        kompakt
        beschriftung={t('finale.stufeTitel')}
        wert={String(stufe)}
        onWahl={(w) => setStufe(Number(w) as FinaleStufe)}
        optionen={FINALE_STUFEN.map((s) => ({
          wert: String(s),
          titel: name(s),
          zusatz: t('finale.stufeProzent', { prozent: FINALE.prozent[s] }),
        }))}
        testID="finale-stufe"
      />
      <Schrift>{t('finale.einsatzText', { betrag: formatiereZahl(chips) })}</Schrift>
      <View style={styles.betrag}>
        <ChipAnzeige betrag={betrag} groesse="gross" testID="einsatz-betrag" />
      </View>
      <EinsatzRegler wert={betrag} max={chips} onAendern={setBetrag} />
      <View style={styles.schnell}>
        {(['nichts', 'haelfte', 'alles'] as const).map((art) => (
          <Knopf
            key={art}
            art="zweit"
            kompakt
            titel={t(`finale.${art}`)}
            onPress={() => setBetrag(schnellEinsatz(art, chips))}
            style={styles.flex}
            testID={`einsatz-${art}`}
          />
        ))}
      </View>
      <Schrift art="klein" gedaempft testID="finale-vorschau">
        {betrag === 0
          ? t('finale.vorschauNichts')
          : t('finale.vorschau', {
              pro: formatiereZahl(betragProFrage(betrag, stufe)),
              plus: formatiereZahl(plus),
              minus: formatiereZahl(minus),
            })}
      </Schrift>
      <Knopf
        titel={t('finale.setzen', { betrag: formatiereZahl(betrag), stufe: name(stufe) })}
        onPress={() => onSetzen(betrag, stufe)}
        testID="einsatz-setzen"
      />
    </Block>
  );
}

/** Eine der drei Fragen. Ob die Antwort stimmt, zeigt erst das Aufdecken (Wunsch des Nutzers 22.12.2026). */
export function FinaleFrageAnsicht({
  frage,
  nummer,
  pausiert,
  hinweis,
  onTipp,
}: {
  frage: { thema: string; frage: string; optionen: readonly string[] };
  nummer: number;
  pausiert: boolean;
  hinweis: string;
  onTipp: (option: number) => void;
}) {
  const { t } = useTranslation();
  // Auf kleinen Handys fällt die Zeile über der Frage weg: „Frage 1 von 3“ steht dann im Schild.
  const kurz = useKurzerBildschirm();
  useSetzeKopfDurchgang(kurz ? { art: 'fragen', nummer: nummer + 1, anzahl: FINALE.fragen } : null);
  return (
    <Block testID={`finale-frage-${nummer}`}>
      <FrageKopf
        oben={t('finale.frageNummer', {
          nummer: nummer + 1,
          von: FINALE.fragen,
          thema: frage.thema,
        })}
        frage={frage.frage}
      />
      {frage.optionen.map((option, i) => (
        <AntwortOption
          key={i}
          buchstabe={BUCHSTABEN[i] ?? ''}
          text={option}
          richtig={false}
          falsch={false}
          disabled={pausiert}
          onPress={() => onTipp(i)}
          testID={`option-${i}`}
        />
      ))}
      <Schrift art="klein" gedaempft>
        {hinweis}
      </Schrift>
    </Block>
  );
}

/** Ab so vielen Spielern deckt die App die Ergebnisse von selbst auf (Lars 24.12.2026). */
export const FINALE_SELBST_AB = 7;
/** Abstand zwischen zwei Ergebnissen beim Aufdecken von selbst. */
export const FINALE_AUFDECKEN_MS = 1_500;

/**
 * Ergebnisse nacheinander aufdecken, in zufälliger Reihenfolge (Lars 25.12.2026; SPEC 7 Schritt 4
 * sagte „vom Letzten zum Ersten“): Stufe, Einsatz, wie viele richtig, Gewinn oder Verlust. Bis 6
 * Spieler per Tipp, ab 7 von selbst etwa alle 1,5 Sekunden (DECISIONS.md „Entscheidungen nach dem
 * Lobby-Test“). Wie viele offen sind, steht im Zustand: In der Lobby sehen alle Handys dasselbe,
 * und tippen zwei gleichzeitig, zählt es nur einmal. `unten` steht nach dem letzten über „Weiter“,
 * `nachWeiter` darunter.
 */
export function FinaleAufdecken({
  aufdeckung,
  offen,
  onAufdecken,
  spieler,
  pausiert,
  onWeiter,
  unten,
  nachWeiter,
  statt,
  nurZusehen = false,
}: {
  aufdeckung: readonly Aufdeckung[];
  /** So viele sind schon aufgedeckt. */
  offen: number;
  /** Das nächste aufdecken; `bis` = Zahl der danach offenen. */
  onAufdecken: (bis: number) => void;
  spieler: readonly Spieler[];
  pausiert: boolean;
  onWeiter: () => void;
  unten?: ReactNode;
  /**
   * Steht nach dem letzten unter „Weiter“, z. B. die eigenen Fragen mit Erklärung in der Lobby:
   * Sie sind lang, „Weiter“ läge sonst unter dem Bildschirmrand (Lobby-Test 26.12., 12 Spieler).
   */
  nachWeiter?: ReactNode;
  /** Steht an Stelle der Ergebnisse, z. B. die Lösungen eines Spielers; das Aufdecken bleibt, wo es war. */
  statt?: ReactNode;
  /**
   * Zuschauer und großer Bildschirm in der Lobby: Sie decken nicht auf. Statt des Knopfs, der bei
   * ihnen nichts täte, steht ein Satz (Lobby-Test 26.12., B24).
   */
  nurZusehen?: boolean;
}) {
  const { t } = useTranslation();
  const name = useStufenName();
  const vonSelbst = aufdeckung.length >= FINALE_SELBST_AB;
  const aufdeckenRef = useRef(onAufdecken);
  useEffect(() => {
    aufdeckenRef.current = onAufdecken;
  });
  useEffect(() => {
    if (!vonSelbst || pausiert || offen >= aufdeckung.length) return;
    const zeit = setTimeout(() => aufdeckenRef.current(offen + 1), FINALE_AUFDECKEN_MS);
    return () => clearTimeout(zeit);
  }, [vonSelbst, pausiert, offen, aufdeckung.length]);
  const alle = offen >= aufdeckung.length;
  if (statt) return <Block testID="finale-statt">{statt}</Block>;
  return (
    <Block testID="finale-aufdecken">
      <Schrift art="titel">{t('finale.aufdeckenTitel')}</Schrift>
      <Zeilen>
        {aufdeckung.slice(0, offen).map((a) => {
          const s = spielerMitId(spieler, a.spieler);
          return (
            <SpielerZeile
              key={a.spieler}
              name={s.name}
              avatar={s.avatar}
              zusatz={t(a.einsatz > 0 ? 'finale.aufgedeckt' : 'finale.aufgedecktNichts', {
                stufe: name(a.stufe),
                betrag: formatiereZahl(a.einsatz),
                richtig: a.richtig,
                von: FINALE.fragen,
              })}
              // „Leicht · 1 von 3 richtig“ steht in der Zeile (Vorschlag 12 des Prüfberichts).
              zeilenTeile={2}
              hervorgehoben={a.aenderung > 0}
              hinten={<ChipDelta betrag={a.aenderung} spieler={a.spieler} />}
            />
          );
        })}
      </Zeilen>
      {alle ? (
        <>
          {unten}
          <WeiterKnopf onPress={onWeiter} />
          {nachWeiter}
        </>
      ) : vonSelbst ? null : nurZusehen ? (
        <Schrift gedaempft mittig testID="finale-zusehen">
          {t('finale.spielerDeckenAuf')}
        </Schrift>
      ) : (
        <Knopf
          titel={t('finale.naechster', {
            name: spielerMitId(spieler, aufdeckung[offen]?.spieler ?? ('' as SpielerId)).name,
          })}
          onPress={() => onAufdecken(offen + 1)}
          testID="finale-naechster"
        />
      )}
    </Block>
  );
}

/**
 * Am einen Handy nach dem Aufdecken: Die drei Fragen eines Spielers mit der richtigen Antwort,
 * knapp und ohne Erklärung, damit es auch zu zwölft ohne Scrollen passt. Oben wählt man den
 * Spieler (DECISIONS.md „Finale: Lösungen am einen Handy“).
 */
export function FinaleLoesungenJeSpieler({
  teilnehmer,
  spieler,
  wer,
  loesungen,
  onWahl,
  onZurueck,
}: {
  teilnehmer: readonly SpielerId[];
  spieler: readonly Spieler[];
  wer: SpielerId;
  loesungen: readonly FinaleLoesung[];
  onWahl: (wer: SpielerId) => void;
  onZurueck: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <Schrift art="titel">{t('finale.loesungenTitel')}</Schrift>
      <Auswahl<string>
        kompakt={teilnehmer.length > 6}
        beschriftung={t('finale.loesungenWer')}
        wert={wer}
        onWahl={onWahl}
        optionen={teilnehmer.map((id) => ({ wert: id, titel: spielerMitId(spieler, id).name }))}
        testID="finale-loesungen-wer"
      />
      <View style={styles.loesungen} testID="finale-loesungen-spieler">
        {loesungen.map((l, i) => {
          const richtig = l.gewaehlt === l.richtig;
          return (
            <View key={i} testID={`finale-loesung-${i}`}>
              <Schrift art="klein" gedaempft numberOfLines={2}>
                {`${i + 1}. ${l.frage}`}
              </Schrift>
              <Schrift art="klein" style={styles.fett}>
                {t(richtig ? 'finale.loesungKurzRichtig' : 'finale.loesungKurzFalsch', {
                  antwort: `${BUCHSTABEN[l.richtig]}: ${l.optionen[l.richtig]}`,
                })}
              </Schrift>
            </View>
          );
        })}
      </View>
      <Knopf
        art="zweit"
        titel={t('finale.loesungenZurueck')}
        onPress={onZurueck}
        testID="finale-loesungen-zurueck"
      />
    </>
  );
}

/** Die eigenen drei Fragen mit Lösung und kurzer Erklärung, nach dem Aufdecken. */
export function FinaleLoesungen({ loesungen }: { loesungen: readonly FinaleLoesung[] }) {
  const { t } = useTranslation();
  if (loesungen.length === 0) return null;
  return (
    <View style={styles.loesungen} testID="finale-loesungen">
      <Schrift art="textFett">{t('finale.deineFragen')}</Schrift>
      {loesungen.map((l, i) => {
        const richtig = l.gewaehlt === l.richtig;
        return (
          <Merkzettel
            key={i}
            text={`${richtig ? t('finale.loesungRichtig') : t('finale.loesungFalsch')} ${l.frage} ${t(
              'finale.loesungIst',
              { antwort: `${BUCHSTABEN[l.richtig]}: ${l.optionen[l.richtig]}` },
            )} ${l.erklaerung}`}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  betrag: { alignItems: 'center' },
  schnell: { flexDirection: 'row', gap: abstand.s },
  loesungen: { gap: abstand.s },
  fett: { fontWeight: '700' },
});
