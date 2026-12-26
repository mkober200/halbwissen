import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import {
  ChipDelta,
  ErgebnisKopf,
  FrageKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  useSehrEng,
  WeiterKnopf,
  Zeilen,
  Block,
  GutZuWissen,
  useWinzig,
} from '@/partie/ui/gemeinsam';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { AntwortOption, RueckmeldungZeile, useRueckmeldung } from '@/partie/ui/Rueckmeldung';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { useZweiSpalten } from '@/partie/ui/zweiSpalten';
import { GleichstandHinweis, wettText } from '@/partie/ui/Gleichstand';
import { istGleichstand } from '@/engine/siegerwette';
import { Dialog } from '@/ui/Dialog';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { KURZ_UNTER } from '@/ui/enge';
import { useNutzhoehe } from '@/ui/fenster';
import { useTheme } from '@/ui/theme';
import { symbol } from '@/ui/symbole';
import { abstand, minusFlaeche, plusFlaeche, schriftfamilie, textAufFlaeche } from '@/ui/tokens';
import { formatiereSekunden } from '@/ui/zahlen';
import { useSchriftFaktor } from '@/ui/zugang';
import { fachgebiet, type FachgebietAktion, type FachgebietZustand } from '../logic';

type Props = RundenProps<FachgebietZustand, FachgebietAktion>;

const BUCHSTABEN = ['A', 'B', 'C', 'D'] as const;
/**
 * Fachgebiet (DECISIONS.md): Ein Zug pro Spieler, geheim. Erst das Thema und die Wette auf den,
 * der am meisten weiß, dann die Fragen nacheinander. Ein Tipp auf eine Antwort gibt sie ab.
 */
export function FachgebietRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = fachgebiet.schritt(z);
  const am = schritt.offen[0];
  // Nach dem Tipp sieht man kurz, ob er richtig war; erst dann wird er abgegeben. Die Zeit für
  // die Wertung ist schon beim Tippen gemessen, der Timer steht so lange.
  const rueckmeldung = useRueckmeldung();

  if (z.schritt === 'spielen' && am) {
    const setzt = schritt.name === 'setzen';
    const nummer = z.antworten[am]?.length ?? 0;
    return (
      // Ein Schlüssel pro Spieler: Die Weitergabe kommt einmal, der Timer startet je Frage neu.
      <Reihum
        key={`fachgebiet-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        timerSchluessel={setzt ? 'setzen' : `frage-${nummer}`}
        halbierbar={!setzt}
        // Die Antwortzeit entscheidet über den Besten: Tempo ändert sie nicht.
        festeZeit={!setzt}
        pausiert={pausiert || rueckmeldung.aktiv}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        {setzt ? (
          <Setzen {...props} wer={am} />
        ) : (
          <Frage
            key={nummer}
            {...props}
            wer={am}
            nummer={nummer}
            klautVon={z.klauen?.[am] ? spielerMitId(spieler, z.klauen[am]).name : null}
            onAnsehen={() => senden({ typ: 'ansehen', spieler: am })}
            gewaehlt={rueckmeldung.fuer(`${am}-${nummer}`)}
            onTipp={(wahl, zeitMs) =>
              rueckmeldung.tippe(`${am}-${nummer}`, wahl, () =>
                senden({ typ: 'antwort', spieler: am, wahl, zeitMs }),
              )
            }
          />
        )}
      </Reihum>
    );
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="aufloesung">
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Erst nur das Thema: Wer kennt sich da aus? Darauf setzen, dann kommen die Fragen. */
function Setzen({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  const nameVon = (id: SpielerId | null) => (id ? spielerMitId(spieler, id).name : '');
  const lobby = useLobbyZug();
  return (
    <Block>
      <FrageKopf
        unten={t('fachgebiet.dasThema')}
        frage={z.thema?.thema ?? ''}
        testID="fachgebiet-thema"
      />
      {z.klauen?.[wer] ? (
        <Schrift art="klein" mittig testID="klaut-alles">
          {t(lobby ? 'fachgebiet.klautAllesLobby' : 'fachgebiet.klautAlles', {
            name: nameVon(z.klauen[wer] ?? null),
          })}
        </Schrift>
      ) : null}
      <SiegerwetteEingabe
        spieler={teilnehmer}
        chips={spielerMitId(spieler, wer).chips}
        frage={t('fachgebiet.wetteFrage')}
        knopf={(wette) =>
          wette.einsatz > 0 && wette.auf
            ? t('fachgebiet.setzenMit', { betrag: wette.einsatz, name: nameVon(wette.auf) })
            : t('fachgebiet.setzenOhne')
        }
        onAbgeben={(wette) => senden({ typ: 'wette', spieler: wer, ...wette })}
      />
    </Block>
  );
}

/** Uhrzeit für die Zeitmessung. Wird nur in Effekten und beim Antippen gelesen, nie beim Zeichnen. */
function jetzt(): number {
  return performance.now();
}

/** Eine Frage mit vier Antworten. Die Zeit läuft ab dem Anzeigen, Pausen zählen nicht mit. */
function Frage({
  zustand: z,
  pausiert,
  nummer,
  gewaehlt,
  onTipp,
  klautVon,
  onAnsehen,
}: Props & {
  wer: SpielerId;
  nummer: number;
  /** „Antwort klauen“: Name des Gegners. Dann sieht man die Frage nur an und antwortet nicht. */
  klautVon: string | null;
  onAnsehen: () => void;
  /** Getippte Antwort, solange die Rückmeldung steht. */
  gewaehlt: number | null;
  onTipp: (wahl: number, zeitMs: number) => void;
}) {
  const { t } = useTranslation();
  const start = useRef(0);
  const pauseSeit = useRef<number | null>(null);
  const pausiertMs = useRef(0);

  useEffect(() => {
    start.current = performance.now();
  }, []);
  useEffect(() => {
    if (pausiert) {
      pauseSeit.current = performance.now();
    } else if (pauseSeit.current !== null) {
      pausiertMs.current += performance.now() - pauseSeit.current;
      pauseSeit.current = null;
    }
  }, [pausiert]);

  const waehle = (wahl: number) => {
    const zeitMs = Math.max(0, jetzt() - start.current - pausiertMs.current);
    onTipp(wahl, zeitMs);
  };
  const frage = z.thema?.fragen[nummer];
  if (!frage) return null;
  const getippt = gewaehlt !== null;
  const nurAnsehen = klautVon !== null;
  return (
    <Block>
      <FrageKopf
        oben={t('fachgebiet.frageVon', {
          nummer: nummer + 1,
          anzahl: z.anzahl,
          thema: z.thema?.thema ?? '',
        })}
        frage={frage.frage}
        kompakt
      />
      {frage.optionen.map((option, i) => (
        <AntwortOption
          key={i}
          buchstabe={BUCHSTABEN[i] ?? ''}
          text={option}
          richtig={getippt && i === frage.richtig}
          falsch={getippt && i === gewaehlt && i !== frage.richtig}
          disabled={pausiert || getippt || nurAnsehen}
          onPress={() => waehle(i)}
          testID={`fach-option-${i}`}
        />
      ))}
      {nurAnsehen ? (
        <>
          <Schrift art="klein" gedaempft mittig testID="fach-nur-ansehen">
            {t('fachgebiet.nurAnsehen', { name: klautVon })}
          </Schrift>
          <Knopf
            titel={t(
              nummer + 1 >= z.anzahl ? 'fachgebiet.fertigAngesehen' : 'fachgebiet.naechsteFrage',
            )}
            deaktiviert={pausiert}
            onPress={onAnsehen}
            testID="fach-ansehen-weiter"
          />
        </>
      ) : getippt ? (
        <RueckmeldungZeile richtig={gewaehlt === frage.richtig} />
      ) : (
        <Schrift art="klein" gedaempft>
          {t('fachgebiet.hinweis')}
        </Schrift>
      )}
    </Block>
  );
}

/**
 * Pro Frage ein Kästchen: grün mit Haken, wenn der Spieler sie richtig hatte, sonst rot mit Kreuz
 * (Wunsch des Nutzers; DECISIONS.md „Fachgebiet: Wer klaut, sieht die Fragen“). Die Farbe ist
 * nie die einzige Auskunft (SPEC 16.2).
 */
function TrefferMarken({
  gewaehlt,
  richtig,
  testID,
}: {
  gewaehlt: readonly (number | null)[];
  richtig: readonly number[];
  testID?: string;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const Haken = symbol.haken;
  const Kreuz = symbol.schliessen;
  // Ohne Antwort: grauer, leerer Kasten statt Kreuz, denn „falsch“ stimmt dann nicht (Lars
  // 24.12.2026, DECISIONS.md „Entscheidungen nach dem Lobby-Test“).
  const treffer = richtig.map((r, i): 'richtig' | 'falsch' | 'leer' =>
    gewaehlt[i] === null || gewaehlt[i] === undefined
      ? 'leer'
      : gewaehlt[i] === r
        ? 'richtig'
        : 'falsch',
  );
  return (
    <View
      style={styles.marken}
      accessible
      accessibilityLabel={treffer
        .map((art, i) =>
          t(
            art === 'richtig'
              ? 'fachgebiet.markeRichtig'
              : art === 'falsch'
                ? 'fachgebiet.markeFalsch'
                : 'fachgebiet.markeLeer',
            { nummer: i + 1 },
          ),
        )
        .join(', ')}
      testID={testID}
    >
      {treffer.map((art, i) => (
        <View
          key={i}
          style={[
            styles.marke,
            {
              backgroundColor:
                art === 'richtig' ? plusFlaeche : art === 'falsch' ? minusFlaeche : farben.linien,
            },
          ]}
          testID={testID ? `${testID}-${i}-${art}` : undefined}
        >
          {art === 'richtig' ? (
            <Haken size={12} color={textAufFlaeche} weight="bold" />
          ) : art === 'falsch' ? (
            <Kreuz size={12} color={textAufFlaeche} weight="bold" />
          ) : null}
        </View>
      ))}
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const sehrEng = useSehrEng();
  // Auf kleinen Handys reicht selbst die knappste Fassung mit „Gut zu wissen“ oft nicht (Gegenprüfung
  // 25.12.: 360×640 mit 5 Spielern scrollte 110 pt). Dort fällt der Zusatz weg, die Spieler gehen
  // vor (DECISIONS.md „Fachgebiet: ‚Gut zu wissen‘ auf kleinen Handys“). Die Sätze stehen dann hinter
  // einem Knopf statt ganz zu fehlen (Lars 25.12.2026: „bei Android keine Fakten“).
  // Mit der Schriftgröße „Groß“ gilt das auch auf großen Handys: Dort rollte die knappste Fassung
  // mit 7 Spielern noch gut 100 pt (Prüfung 26.12.2026).
  const nutzhoehe = useNutzhoehe();
  const grosseSchrift = useSchriftFaktor() > 1;
  const ohneZusatz = sehrEng && (nutzhoehe < KURZ_UNTER || grosseSchrift);
  // Kleinstes Handy: Bei Gleichstand stehen die Namen schon in der Überschrift, der Hinweis nennt
  // sie nicht noch einmal, und der Knopf „Gut zu wissen lesen“ rückt enger an seine Nachbarn.
  const winzig = useWinzig();
  const [zusatzOffen, setZusatzOffen] = useState(false);
  const e = z.ergebnis;
  if (!e || !z.thema) return null;
  const fragen = z.thema.fragen.slice(0, z.anzahl);
  // Die Besten zuerst: mehr Treffer, bei gleich vielen die Schnelleren (nur zur Anzeige).
  const reihenfolge = Object.keys(e.treffer).sort(
    (a, b) => (e.treffer[b] ?? 0) - (e.treffer[a] ?? 0) || (e.zeitMs[a] ?? 0) - (e.zeitMs[b] ?? 0),
  );
  const beste = e.beste.map((id) => spielerMitId(spieler, id).name);
  return (
    <Block testID="aufloesung">
      <ErgebnisKopf
        oben={z.thema.thema}
        wert={
          beste.length === 0
            ? t('fachgebiet.keinTreffer')
            : istGleichstand(e.beste, e.geklaut)
              ? t('fachgebiet.keinBester', { namen: beste.join(', ') })
              : t('fachgebiet.besteIst', { namen: beste.join(', ') })
        }
        klein
      />
      <GleichstandHinweis vorn={e.beste} spieler={spieler} geklaut={e.geklaut} ohneNamen={winzig} />
      {/* Die richtigen Antworten kurz in einer Zeile pro Frage, damit die Spieler darunter Platz haben. */}
      <View style={styles.loesungen}>
        {fragen.map((f, i) => (
          // Die Antwort steht immer ganz da; gekürzt wird nur die Frage darüber (Durchspieltest 9z:
          // eine lange Frage schnitt die Lösung ab). Sehr knapp steht nur die Antwort da.
          <View key={i} testID={`fg-loesung-${i}`}>
            {sehrEng ? null : (
              <Schrift art="klein" gedaempft numberOfLines={1}>
                {`${i + 1}. ${f.frage}`}
              </Schrift>
            )}
            <Schrift art="klein" style={styles.fett}>
              {`${sehrEng ? `${i + 1}. ` : ''}${BUCHSTABEN[f.richtig]}: ${f.optionen[f.richtig]}`}
            </Schrift>
            {ohneZusatz ? null : <GutZuWissen text={f.zusatz} klein testID={`fg-zusatz-${i}`} />}
          </View>
        ))}
      </View>
      {ohneZusatz && fragen.some((f) => f.zusatz) ? (
        <>
          <Knopf
            art="text"
            titel={t('partie.gutZuWissenKnopf')}
            onPress={() => setZusatzOffen(true)}
            style={winzig ? styles.zusatzKnopfEng : undefined}
            testID="fg-zusatz-knopf"
          />
          <Dialog
            sichtbar={zusatzOffen}
            titel={t('partie.gutZuWissenTitel')}
            text={fragen
              .flatMap((f, i) => (f.zusatz ? [`${i + 1}. ${f.zusatz}`] : []))
              .join('\n\n')}
            haupt={{ titel: t('partie.schliessen'), onPress: () => setZusatzOffen(false) }}
            onSchliessen={() => setZusatzOffen(false)}
            testID="fg-zusatz-fenster"
          />
        </>
      ) : null}
      <Zeilen>
        {reihenfolge.map((id) => {
          const s = spielerMitId(spieler, id);
          const wette = e.wetten[id];
          // Gar nichts getippt: „Keine Antwort“ statt „0 von 3 richtig“ (Lars 24.12.2026).
          const nichts = (e.gewaehlt[id] ?? []).every((g) => g === null || g === undefined);
          const teile = nichts
            ? [t('fachgebiet.keineAntwort')]
            : [
                t('fachgebiet.treffer', { anzahl: e.treffer[id] ?? 0, von: fragen.length }),
                t('fachgebiet.sekunden', { zeit: formatiereSekunden(e.zeitMs[id] ?? 0) }),
              ];
          const opfer = e.geklaut?.[id];
          if (opfer) teile.push(t('joker.geklautVon', { name: spielerMitId(spieler, opfer).name }));
          const zuWette = wettText(t, spieler, wette, e.beste, e.geklaut);
          if (zuWette) teile.push(zuWette);
          return (
            <FachZeile
              key={id}
              name={s.name}
              avatar={s.avatar}
              marken={
                <TrefferMarken
                  gewaehlt={e.gewaehlt[id] ?? []}
                  richtig={fragen.map((f) => f.richtig)}
                  testID={`fach-marken-${id}`}
                />
              }
              zusatz={teile.join(' · ')}
              hinten={<ChipDelta betrag={e.chips[id] ?? 0} spieler={id} />}
              hervorgehoben={e.beste.includes(id)}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}

/**
 * Eine Zeile der Auflösung. In zwei Spalten (ab 8 Spielern) ist für die Treffer-Marken vor der
 * Figur kein Platz: Sie fallen weg, damit der Name zu lesen ist; „2 von 3 richtig“ steht darunter
 * (Lars 24.12.2026, DECISIONS.md „Funde aus dem Nachtest von 10a“).
 */
function FachZeile({
  marken,
  ...rest
}: Omit<ComponentProps<typeof SpielerZeile>, 'vorne'> & { marken: ReactNode }) {
  const schmal = useZweiSpalten();
  return <SpielerZeile {...rest} vorne={schmal ? undefined : marken} />;
}

const styles = StyleSheet.create({
  zusatzKnopfEng: { marginVertical: -abstand.xs },
  loesungen: { gap: abstand.xs },
  fett: { fontFamily: schriftfamilie.textFett },
  marken: { flexDirection: 'row', gap: 3 },
  marke: {
    width: 18,
    height: 18,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
