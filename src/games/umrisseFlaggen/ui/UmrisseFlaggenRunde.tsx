import { ENGE_MAX, useEnge } from '@/ui/enge';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import {
  BandBlock,
  ChipDelta,
  ErgebnisKopf,
  Merkzettel,
  type RundenProps,
  Spannung,
  SpielerWahl,
  spielerMitId,
  WeiterKnopf,
  Zeilen,
  Block,
  useWinzig,
} from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { AntwortOption } from '@/partie/ui/Rueckmeldung';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { useStoppuhr } from '@/partie/ui/stoppuhr';
import { SvgZeichnung } from '@/ui/Formen';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, kraeftigerRand, radius } from '@/ui/tokens';
import type { Bild } from '../inhalt';
import {
  aktuellesBild,
  umrisseFlaggen,
  type UmrisseFlaggenAktion,
  type UmrisseFlaggenZustand,
} from '../logic';

type Props = RundenProps<UmrisseFlaggenZustand, UmrisseFlaggenAktion>;

/** Höhe des Bilds in pt; auf kleinen Handys bleibt es kleiner, damit nichts scrollt. */
const BILD_HOEHE = 220;
/**
 * Mit der Lösung und den Spielern darunter ist das Bild kleiner, damit nichts scrollt: je knapper
 * der Bildschirm gesetzt ist, desto kleiner (DECISIONS.md „Kein Scrollen: Bildschirme passen sich an“).
 */
const BILD_HOEHE_WER = [188, 168, 150, 112] as const;
/**
 * Kleinstes Android-Handy, sehr knapp gesetzt: Mit sechs Spielern lag „Niemand hat es gewusst“
 * sonst 31 pt unter dem Bildschirm. Das Bild war vorher groß zu sehen, jetzt zählt die Lösung.
 */
const BILD_HOEHE_WER_WINZIG = 72;
/** Lobby: Unter dem Bild stehen vier Antworten, darum ist es dort kleiner. */
const BILD_HOEHE_LOBBY = 150;
/** Lobby: In der Lösung steht darunter die Liste aller Spieler. */
const BILD_HOEHE_LOESUNG = 96;
const BUCHSTABEN = ['A', 'B', 'C', 'D'];

/** „7,4“ für 7.412 ms. */
const sekunden = (ms: number): string => (ms / 1000).toFixed(1).replace('.', ',');

/**
 * Umrisse & Flaggen im Ruf-Modus (SPEC 3.4, DECISIONS.md „Umrisse & Flaggen: Ablauf und
 * Sonderfälle“): Das Handy liegt in der Mitte, alle raten zugleich und rufen laut.
 */
export function UmrisseFlaggenRunde(props: Props) {
  const { zustand: z } = props;
  if (z.modus === 'lobby') {
    if (z.schritt === 'raten') return <Antippen key={`uf-tipp-${z.index}`} {...props} />;
    if (z.schritt === 'loesung') return <Loesung key={`uf-loesung-${z.index}`} {...props} />;
    return null;
  }
  if (z.schritt === 'raten' || z.schritt === 'wer') {
    return <Raten key={`uf-${z.index}`} {...props} />;
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="uf-aufloesung">
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Umriss (einfarbig auf Papier) oder Flagge (mit dünnem Rand), auf allen Handys gleich. */
export function BildKarte({
  bild,
  hoechstens = BILD_HOEHE,
}: {
  bild: Pick<Bild, 'motiv' | 'pfad' | 'svg'>;
  hoechstens?: number;
}) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const [breite, setBreite] = useState(0);
  const hoehe = Math.min(hoechstens, breite * (bild.motiv === 'flagge' ? 0.75 : 1));
  const xml =
    bild.motiv === 'flagge'
      ? bild.svg
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${bild.pfad ?? ''}" fill="${farben.text}" fill-rule="evenodd"/></svg>`;
  return (
    <View
      style={[
        styles.karte,
        { backgroundColor: farben.flaeche, borderColor: kraeftigerRand[modus] },
      ]}
      accessible
      accessibilityLabel={t(`umrisseFlaggen.bildA11y.${bild.motiv}`)}
      testID="uf-bild"
    >
      <View
        style={styles.mitteBox}
        onLayout={(e: LayoutChangeEvent) => setBreite(e.nativeEvent.layout.width)}
        testID="uf-bild-mitte"
      >
        {breite > 0 && xml ? (
          <View
            style={
              bild.motiv === 'flagge' ? [styles.flagge, { borderColor: farben.linien }] : undefined
            }
          >
            <SvgZeichnung
              xml={xml}
              width={bild.motiv === 'flagge' ? hoehe / 0.75 : hoehe}
              height={hoehe}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

function Raten({ zustand: z, spieler, pausiert, senden }: Props) {
  const { t } = useTranslation();
  const [rater, setRater] = useState<SpielerId | null>(null);
  const enge = useEnge();
  const winzig = useWinzig();
  const r = aktuellesBild(z);
  const schritt = umrisseFlaggen.schritt(z);
  if (!r) return null;
  const aufgedeckt = z.schritt === 'wer';
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  return (
    <Block testID={`uf-bild-${z.index}`}>
      <BandBlock>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="ueberschrift">{t(`umrisseFlaggen.frage.${r.motiv}`)}</Schrift>
          </View>
          {schritt.timerMs !== null ? (
            <Timer
              key={schritt.name}
              dauerMs={schritt.timerMs}
              festeZeit={schritt.festeZeit}
              laeuft={!pausiert}
              onAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: z.teilnehmer[0] ?? '' })}
              groesse={56}
              gefuellt
              testID="uf-timer"
            />
          ) : null}
        </View>
      </BandBlock>
      <BildKarte
        bild={r}
        hoechstens={
          aufgedeckt ? (winzig ? BILD_HOEHE_WER_WINZIG : BILD_HOEHE_WER[enge]) : BILD_HOEHE
        }
      />
      {aufgedeckt ? (
        <>
          <Merkzettel
            art="richtig"
            titel={r.loesung}
            oben={enge >= ENGE_MAX ? undefined : t('umrisseFlaggen.loesung')}
            testID="uf-loesung"
          />
          <SpielerWahl
            spieler={teilnehmer}
            gewaehlt={rater}
            onWahl={setRater}
            beschriftung={t('umrisseFlaggen.werFrage')}
            raster
            testID="uf-rater"
          />
          <Knopf
            titel={
              rater
                ? t('umrisseFlaggen.trefferVon', { name: spielerMitId(spieler, rater).name })
                : t('umrisseFlaggen.waehleRater')
            }
            deaktiviert={!rater}
            onPress={() => senden({ typ: 'treffer', rater })}
            testID="uf-treffer"
          />
          <Knopf
            titel={t('umrisseFlaggen.keiner')}
            art="zweit"
            onPress={() => senden({ typ: 'treffer', rater: null })}
            testID="uf-keiner"
          />
        </>
      ) : (
        <>
          <Schrift art="textFett" style={styles.mitte}>
            {t('umrisseFlaggen.rufen')}
          </Schrift>
          <Knopf
            titel={t('umrisseFlaggen.aufdecken')}
            onPress={() => senden({ typ: 'aufdecken' })}
            testID="uf-aufdecken"
          />
        </>
      )}
    </Block>
  );
}

/**
 * Lobby (SPEC 6.7): das Bild und vier Antworten auf dem eigenen Handy. Jeder tippt einmal; die
 * Zeit bis zum Tipp misst das Handy, Pausen zählen nicht mit.
 */
function Antippen({ zustand: z, pausiert, senden }: Props) {
  const { t } = useTranslation();
  const lobby = useLobbyZug();
  const stoppuhr = useStoppuhr(pausiert);
  const [getippt, setGetippt] = useState<number | null>(null);
  const r = aktuellesBild(z);
  const ich = lobby?.ich ?? null;
  if (!r || ich === null) return null;
  const frist = lobby?.frist ?? null;
  const tippe = (option: number) => {
    if (getippt !== null || pausiert) return;
    setGetippt(option);
    senden({ typ: 'antwort', spieler: ich, option, zeitMs: stoppuhr() });
  };
  return (
    <Block testID={`uf-tippen-${z.index}`}>
      <BandBlock>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="ueberschrift">{t(`umrisseFlaggen.frage.${r.motiv}`)}</Schrift>
          </View>
          {frist ? (
            // Die Zeit läuft beim Host ab; die Uhr hier zeigt sie nur an.
            <Timer
              key={frist.name}
              dauerMs={frist.dauerMs}
              festeZeit
              laeuft={frist.endet !== null}
              groesse={56}
              gefuellt
              testID="uf-timer"
            />
          ) : null}
        </View>
      </BandBlock>
      <BildKarte bild={r} hoechstens={BILD_HOEHE_LOBBY} />
      {(z.optionen[z.index] ?? []).map((option, i) => (
        <AntwortOption
          key={option}
          buchstabe={BUCHSTABEN[i] ?? ''}
          text={option}
          richtig={false}
          falsch={false}
          disabled={pausiert || getippt !== null}
          onPress={() => tippe(i)}
          testID={`uf-option-${i}`}
        />
      ))}
      <Schrift art="klein" gedaempft>
        {t('umrisseFlaggen.lobbyHinweis')}
      </Schrift>
    </Block>
  );
}

/**
 * Lobby: die Lösung für alle. Darunter, wer was getippt hat, wie schnell die Richtigen waren und
 * was sie dafür bekommen.
 */
function Loesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const r = aktuellesBild(z);
  const runde = z.runden[z.index];
  if (!r || !runde) return null;
  const optionen = z.optionen[z.index] ?? [];
  const stimmt = (id: SpielerId) => runde.getippt[id]?.option === runde.richtig;
  // Die Richtigen nach Zeit, dann alle anderen in ihrer Reihenfolge.
  const rang = (id: SpielerId) =>
    stimmt(id) ? (runde.getippt[id]?.zeitMs ?? 0) : Number.POSITIVE_INFINITY;
  const reihe = [...z.teilnehmer].sort((a, b) => rang(a) - rang(b));
  const letztes = z.index + 1 >= z.bilder.length;
  // Nach dem letzten Bild steckt im Betrag auch der Bonus für die meisten Chips aus allen Bildern.
  // Er steht dazu, sonst sieht es aus, als hätte ein falscher Tipp Chips gebracht (Lobby-Test
  // 25.12., B4: „tippte Panama · +50“).
  const bonus = (id: SpielerId) =>
    (runde.posten?.[id] ?? [])
      .filter((p) => p.art === 'platz')
      .reduce((summe, p) => summe + p.betrag, 0);
  const beste = reihe.filter((id) => bonus(id) > 0);
  return (
    <Block testID="aufloesung">
      <BildKarte bild={r} hoechstens={BILD_HOEHE_LOESUNG} />
      <Merkzettel
        art="richtig"
        titel={r.loesung}
        oben={t('umrisseFlaggen.loesung')}
        testID="uf-loesung"
      />
      <Zeilen>
        {reihe.map((id) => {
          const p = spielerMitId(spieler, id);
          const tipp = runde.getippt[id];
          const antwort = tipp && tipp.option !== null ? optionen[tipp.option] : undefined;
          const zumTipp =
            antwort === undefined
              ? t('umrisseFlaggen.lobbyKeineAntwort')
              : stimmt(id)
                ? t('umrisseFlaggen.lobbyRichtig', { sekunden: sekunden(tipp?.zeitMs ?? 0) })
                : t('umrisseFlaggen.lobbyGetippt', { antwort });
          const zumBonus =
            bonus(id) > 0 ? t('umrisseFlaggen.lobbyBesteKurz', { chips: bonus(id) }) : null;
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              // Ohne Treffer kommt der ganze Betrag vom Bonus: Dann steht er vorn.
              zusatz={
                zumBonus === null
                  ? zumTipp
                  : stimmt(id)
                    ? `${zumTipp} · ${zumBonus}`
                    : `${zumBonus} · ${zumTipp}`
              }
              mehrZeigen={zumBonus !== null}
              hinten={<ChipDelta betrag={runde.chips[id] ?? 0} spieler={id} />}
              hervorgehoben={stimmt(id)}
            />
          );
        })}
      </Zeilen>
      {beste.length > 0 ? (
        <Schrift art="klein" mittig testID="uf-beste">
          {t('umrisseFlaggen.lobbyBeste', {
            namen: beste.map((id) => spielerMitId(spieler, id).name).join(', '),
            chips: bonus(beste[0]!),
          })}
        </Schrift>
      ) : null}
      <WeiterKnopf
        titel={letztes ? undefined : t('umrisseFlaggen.lobbyNaechstes')}
        onPress={() => senden({ typ: 'weiter' })}
      />
    </Block>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const chips = z.ergebnis?.chips ?? {};
  const anzahl = (id: SpielerId) => z.treffer.filter((x) => x === id).length;
  const reihe = [...z.teilnehmer].sort((a, b) => anzahl(b) - anzahl(a));
  const geloest = z.treffer.filter(Boolean).length;
  return (
    <Block testID="aufloesung">
      <ErgebnisKopf
        wert={t('umrisseFlaggen.ende', { anzahl: geloest, gesamt: z.bilder.length })}
        klein
      />
      <Zeilen>
        {reihe.map((id) => {
          const p = spielerMitId(spieler, id);
          const n = anzahl(id);
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={
                n > 0 ? t('umrisseFlaggen.treffer', { count: n }) : t('umrisseFlaggen.keinTreffer')
              }
              hinten={<ChipDelta betrag={chips[id] ?? 0} spieler={id} />}
              hervorgehoben={n > 0}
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
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  karte: {
    borderWidth: 2.5,
    borderBottomWidth: 8,
    borderRadius: radius.karte,
    paddingVertical: abstand.m,
    paddingHorizontal: abstand.m,
  },
  mitteBox: { alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  flagge: { borderWidth: 1 },
  mitte: { textAlign: 'center' },
});
