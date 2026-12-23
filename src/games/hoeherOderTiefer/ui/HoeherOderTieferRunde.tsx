import { useTranslation } from 'react-i18next';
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
  WeiterKnopf,
  Zeilen,
  Block,
} from '@/partie/ui/gemeinsam';
import { GleichstandHinweis, wettText } from '@/partie/ui/Gleichstand';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { useErgebnisKlang } from '@/ui/ergebnisKlang';
import { useBandFarbe } from '@/ui/Kopfband';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { useFaktorFuerLaengstesWort } from '@/ui/trennung';
import {
  abstand,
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
import { mitEinheit } from '@/ui/zahlen';
import { type Vergleich } from '../inhalt';
import {
  eigeneZuege,
  hoeherOderTiefer,
  type HoeherOderTieferAktion,
  type HoeherOderTieferZustand,
  laufendeSerie,
  naechsterAmZug,
  type Seite,
  SERIE_MAX,
  stufe,
  vergleichFuer,
  VERGLEICHE_LOBBY,
} from '../logic';
import { Taste } from '@/ui/Taste';

type Props = RundenProps<HoeherOderTieferZustand, HoeherOderTieferAktion>;

/**
 * Höher oder tiefer (SPEC 6.3): Erst wettet jeder geheim, wer gewinnt. Ein Handy: Dann spielt
 * einer nach dem anderen seine Serie, offen, mit 10 s pro Vergleich, jeder Vergleich schwerer.
 * Nach jedem Vergleich sehen alle die Werte. Lobby: Jeder spielt seine Serie auf dem eigenen
 * Handy in seinem Tempo; nach einem richtigen Tipp kommt sofort der nächste Vergleich, oben steht
 * kurz, was richtig war. Aufgelöst wird erst, wenn alle fertig sind.
 */
export function HoeherOderTieferRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = hoeherOderTiefer.schritt(z);
  const am = schritt.offen[0];

  if (z.schritt === 'wetten' && am) {
    return (
      <Reihum
        key={`hot-wette-${am}`}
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
  if (z.schritt === 'vergleich' && am) {
    return (
      // Ein Schlüssel pro Vergleich: Der Timer startet jedes Mal neu.
      <Reihum
        key={`hot-vergleich-${z.modus === 'lobby' ? (z.serien[am] ?? 0) : z.index}-${am}`}
        halbierbar
        spieler={spielerMitId(spieler, am)}
        geheim={false}
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <VergleichWahl {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'zug') return <ZugErgebnis {...props} />;
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="aufloesung">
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
      frage={t('hoeherOderTiefer.wetteFrageSerie')}
      knopf={(wette) =>
        wette.einsatz > 0 && wette.auf
          ? t('hoeherOderTiefer.setzenMit', { betrag: wette.einsatz, name: nameVon(wette.auf) })
          : t('hoeherOderTiefer.setzenOhne')
      }
      onAbgeben={(wette) => senden({ typ: 'wette', spieler: wer, ...wette })}
    />
  );
}

function VergleichWahl({ zustand: z, pausiert, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const band = useBandFarbe();
  const v = vergleichFuer(z, wer);
  if (!v) return null;
  // Lobby: Was beim letzten eigenen Vergleich richtig war (nur nach einem richtigen Tipp).
  const vorher = z.modus === 'lobby' ? eigeneZuege(z, wer).at(-1) : undefined;
  return (
    <Block>
      {vorher ? <VorherRichtig vergleich={vorher.vergleich} loesung={vorher.loesung} /> : null}
      <FrageKopf
        oben={
          z.modus === 'einHandy'
            ? t('hoeherOderTiefer.standSerie', {
                serie: laufendeSerie(z),
                stufe: t(`hoeherOderTiefer.stufe.${stufe(v)}`),
                bestwert: Math.max(0, ...Object.values(z.serien)),
              })
            : t('hoeherOderTiefer.standLobby', {
                nr: (z.serien[wer] ?? 0) + 1,
                von: Math.min(VERGLEICHE_LOBBY, z.vergleiche.length),
                stufe: t(`hoeherOderTiefer.stufe.${stufe(v)}`),
              })
        }
        frage={v.frage}
      />
      <SeitenKnopf
        name={v.a.name}
        disabled={pausiert}
        onPress={() => senden({ typ: 'antwort', spieler: wer, seite: 'a' })}
        testID="hot-a"
      />
      <View style={[styles.oder, { backgroundColor: band.basis }]}>
        <Schrift art="etikett" farbe={textAufFlaeche}>
          {t('hoeherOderTiefer.oder')}
        </Schrift>
      </View>
      <SeitenKnopf
        name={v.b.name}
        disabled={pausiert}
        onPress={() => senden({ typ: 'antwort', spieler: wer, seite: 'b' })}
        testID="hot-b"
      />
      <Schrift art="klein" gedaempft>
        {z.modus === 'einHandy'
          ? t('hoeherOderTiefer.hinweisSerie')
          : t('hoeherOderTiefer.hinweis')}
      </Schrift>
    </Block>
  );
}

/** Lobby: eine Zeile über dem neuen Vergleich, z. B. „Richtig! Elefant 6.000 kg · Nashorn 2.300 kg“. */
function VorherRichtig({ vergleich: v, loesung }: { vergleich: Vergleich; loesung: Seite }) {
  const { t } = useTranslation();
  const andere = loesung === 'a' ? 'b' : 'a';
  return (
    <View style={[styles.vorher, { backgroundColor: plusFlaeche }]} testID="hot-vorher">
      <Schrift art="klein" farbe={textAufFlaeche} style={styles.markeText} numberOfLines={2}>
        {t('hoeherOderTiefer.vorherRichtig', {
          gewinner: `${v[loesung].name} ${mitEinheit(v[loesung].wert, v.einheit)}`,
          andere: `${v[andere].name} ${mitEinheit(v[andere].wert, v.einheit)}`,
        })}
      </Schrift>
    </View>
  );
}

function SeitenKnopf({
  name,
  disabled,
  onPress,
  testID,
}: {
  name: string;
  disabled: boolean;
  onPress: () => void;
  testID: string;
}) {
  const { farben, modus } = useTheme();
  // Ränder von Bildschirm, Block und Knopf: Das längste Wort passt immer in eine Zeile.
  const verkleinern = useFaktorFuerLaengstesWort(name, schriftgroesse.ueberschrift, KNOPF_RAND);
  return (
    <Taste
      auswahl
      accessibilityRole="button"
      accessibilityLabel={name}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.seite,
        {
          borderColor: kraeftigerRand[modus],
          backgroundColor: pressed ? farben.linien : farben.flaeche,
        },
        pressed && styles.seiteGedrueckt,
      ]}
    >
      <Schrift art="ueberschrift" mittig verkleinern={verkleinern}>
        {name}
      </Schrift>
    </Taste>
  );
}

/** Ränder links und rechts: Bildschirm, Block, Knopf mit Rahmen. */
const KNOPF_RAND = 2 * abstand.l + 2 * abstand.m + 2 * abstand.m + 6;
/** Ränder bei den zwei Wert-Kacheln nebeneinander (je Kachel Innenabstand und Rahmen). */
const WERT_RAND = 2 * abstand.l + 2 * abstand.m + abstand.s + 2 * (2 * (abstand.m - 2) + 6);

function WertName({ name }: { name: string }) {
  const verkleinern = useFaktorFuerLaengstesWort(name, schriftgroesse.text, WERT_RAND, 2);
  return (
    <Schrift art="textFett" verkleinern={verkleinern}>
      {name}
    </Schrift>
  );
}

/** Beide Werte, die richtige Seite markiert. */
export function Werte({
  vergleich: v,
  loesung,
  gewaehlt,
}: {
  vergleich: Vergleich;
  loesung: Seite;
  gewaehlt?: Seite | null;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  return (
    <View style={styles.werte}>
      {(['a', 'b'] as const).map((seite) => {
        const richtig = seite === loesung;
        return (
          <View
            key={seite}
            style={[
              styles.wert,
              {
                backgroundColor: farben.flaeche,
                borderColor: richtig
                  ? plusFlaeche
                  : gewaehlt === seite
                    ? minusFlaeche
                    : farben.linien,
              },
              (richtig || gewaehlt === seite) && styles.wertRichtig,
            ]}
            testID={`hot-wert-${seite}`}
          >
            <WertName name={v[seite].name} />
            <Schrift art="ueberschrift">{mitEinheit(v[seite].wert, v.einheit)}</Schrift>
            {richtig || gewaehlt === seite ? (
              <View
                style={[styles.marke, { backgroundColor: richtig ? plusFlaeche : minusFlaeche }]}
              >
                <Schrift art="klein" farbe={textAufFlaeche} style={styles.markeText}>
                  {[
                    richtig ? t('hoeherOderTiefer.richtig') : null,
                    gewaehlt === seite ? t('hoeherOderTiefer.getippt') : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Schrift>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function ZugErgebnis({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const zug = z.zuege[z.zuege.length - 1];
  useErgebnisKlang(zug ? zug.raus.length === 0 : null, z.zuege.length);
  if (!zug) return null;
  const wer = zug.fuer[0];
  const name = wer ? spielerMitId(spieler, wer).name : '';
  const antwort = wer ? zug.antworten[wer] : null;
  const serie = wer ? (z.serien[wer] ?? 0) : 0;
  // Nur am einen Handy: In der Lobby gibt es keinen Zwischenstand für alle.
  const titel =
    zug.raus.length === 0
      ? serie >= SERIE_MAX
        ? t('hoeherOderTiefer.geschafft', { name, serie })
        : t('hoeherOderTiefer.richtigSerie', { name, serie })
      : antwort === null
        ? t('hoeherOderTiefer.keineAntwortSerie', { name, serie })
        : t('hoeherOderTiefer.istRausSerie', { name, serie });
  const naechster = naechsterAmZug(z);
  return (
    <Block testID="hot-zug">
      <ErgebnisKopf frage={zug.vergleich.frage} wert={titel} klein />
      <Werte vergleich={zug.vergleich} loesung={zug.loesung} gewaehlt={antwort} />
      {zug.vergleich.quelle ? (
        <Schrift art="klein" gedaempft>
          {t('partie.quelle', {
            quelle: zug.vergleich.stand
              ? `${zug.vergleich.quelle}, ${zug.vergleich.stand}`
              : zug.vergleich.quelle,
          })}
        </Schrift>
      ) : null}
      <WeiterKnopf
        onPress={() => senden({ typ: 'weiter' })}
        titel={
          naechster === wer
            ? t('hoeherOderTiefer.naechsterVergleich')
            : naechster
              ? t('hoeherOderTiefer.weiterAn', { name: spielerMitId(spieler, naechster).name })
              : t('hoeherOderTiefer.zurAufloesung')
        }
      />
    </Block>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const e = z.ergebnis;
  if (!e) return null;
  const serie = (id: SpielerId) => z.serien[id] ?? 0;
  // In beiden Modi: längste Serie zuerst.
  const reihenfolge = [...z.teilnehmer].sort((a, b) => serie(b) - serie(a));
  const namen = e.gewinner.map((id) => spielerMitId(spieler, id).name).join(', ');
  const kopf =
    e.gewinner.length === 0
      ? t('hoeherOderTiefer.niemandSerie')
      : e.gewinner.length === 1
        ? t('hoeherOderTiefer.laengsteSerie', { name: namen })
        : t('hoeherOderTiefer.gleichLang', { namen });
  return (
    <Block testID="aufloesung">
      <ErgebnisKopf wert={kopf} klein />
      <GleichstandHinweis vorn={e.gewinner} spieler={spieler} />
      <Zeilen>
        {reihenfolge.map((id) => {
          const s = spielerMitId(spieler, id);
          const wette = e.wetten[id];
          const teile = [
            t('hoeherOderTiefer.serie', { serie: serie(id) }),
            ...(e.zweite.includes(id) ? [t('hoeherOderTiefer.zweitlaengste')] : []),
          ];
          const zuWette = wettText(t, spieler, wette, e.gewinner);
          if (zuWette) teile.push(zuWette);
          return (
            <SpielerZeile
              key={id}
              name={s.name}
              avatar={s.avatar}
              zusatz={teile.join(' · ')}
              hinten={<ChipDelta betrag={e.chips[id] ?? 0} spieler={id} />}
              hervorgehoben={e.gewinner.includes(id)}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}

const styles = StyleSheet.create({
  seite: {
    minHeight: TIPPFLAECHE_MIN * 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
    borderWidth: 2.5,
    borderBottomWidth: 2.5 + kante.knopf,
    borderRadius: radius.gross,
  },
  // Beim Drücken sinkt die Kachel hinein.
  seiteGedrueckt: { borderBottomWidth: 2.5, marginTop: kante.knopf },
  oder: {
    alignSelf: 'center',
    paddingHorizontal: abstand.m,
    paddingVertical: 2,
    borderRadius: radius.klein + 2,
    marginVertical: -abstand.xs,
  },
  marke: {
    alignSelf: 'flex-start',
    paddingHorizontal: abstand.s,
    paddingVertical: 1,
    borderRadius: radius.klein,
  },
  markeText: { fontFamily: schriftfamilie.textFett },
  werte: { flexDirection: 'row', gap: abstand.s },
  vorher: {
    alignSelf: 'stretch',
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.xs,
    borderRadius: radius.klein + 2,
  },
  wert: {
    flex: 1,
    gap: abstand.xs,
    padding: abstand.m - 2,
    borderWidth: 2,
    borderBottomWidth: 2 + kante.kachel,
    borderRadius: radius.kachel,
  },
  wertRichtig: { borderWidth: 3, borderBottomWidth: 3 + kante.kachel },
});
