import { ENGE_KNAPP, ENGE_MAX, useEnge } from '@/ui/enge';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import { FUENF_HINWEISE } from '@/engine/scoring';
import {
  BandBlock,
  ChipDelta,
  ErgebnisKopf,
  Reihum,
  type RundenProps,
  Spannung,
  SpielerWahl,
  spielerMitId,
  WeiterKnopf,
  Zeilen,
  Block,
  GutZuWissen,
  useWinzig,
} from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { useAbgabeBeiZeitende, useAbgabeVorFristende } from '@/partie/ui/Zeitende';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { useBandFarbe } from '@/ui/Kopfband';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useSchriftFaktor } from '@/ui/zugang';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import {
  abstand,
  kraeftigerRand,
  radius,
  schriftfamilie,
  schriftgroesse,
  textAufFlaeche,
} from '@/ui/tokens';
import {
  ansicht,
  fuenfHinweise,
  type FuenfHinweiseAktion,
  type FuenfHinweiseZustand,
} from '../logic';

type Props = RundenProps<FuenfHinweiseZustand, FuenfHinweiseAktion>;

/** Bis zu so vielen Namen stehen die Namens-Kacheln sehr knapp in höchstens zwei Reihen. */
const NAMEN_ZWEI_REIHEN = 8;

/**
 * Fünf Hinweise (DECISIONS.md „Fünf Hinweise: Ablauf und Sonderfälle“): Alle 10 Sekunden kommt
 * ein Hinweis dazu. Wer es weiß, tippt auf seinen Namen, bekommt das Handy verdeckt und tippt
 * die Lösung ein. Je früher richtig, desto mehr Chips; falsch kostet nichts.
 */
export function FuenfHinweiseRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = fuenfHinweise.schritt(z);
  if (z.schritt === 'eingabe' && z.eingabeVon) {
    const wer = z.eingabeVon;
    return (
      <Reihum
        key={schritt.name}
        spieler={spielerMitId(spieler, wer)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: wer })}
      >
        <Eingabe {...props} wer={wer} />
      </Reihum>
    );
  }
  // Lobby: Kommt ein Hinweis dazu, bleibt das Eingabefeld samt Text stehen.
  if (z.schritt === 'raten') {
    return <Raten key={z.modus === 'lobby' ? `raten-${z.index}` : schritt.name} {...props} />;
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key={schritt.name}>
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Kopf mit Nummer, Art und Uhr, darunter die Hinweise bis jetzt; der neueste hervorgehoben. */
function Hinweise({
  zustand: z,
  rechts,
  dicht,
}: Pick<Props, 'zustand'> & { rechts?: React.ReactNode; dicht?: boolean }) {
  return <HinweisListe offen={ansicht(z)} rechts={rechts} dicht={dicht} />;
}

/**
 * Die Hinweise aus dem öffentlichen Stand. Auch für die Lobby, solange man auf die anderen
 * wartet (`FuenfHinweiseWartet`).
 */
export function HinweisListe({
  offen,
  rechts,
  dicht,
}: {
  offen: ReturnType<typeof ansicht>;
  rechts?: React.ReactNode;
  /** Kleinstes Handy mit drei Reihen Namen: Der neue Hinweis steht fett in der kleinen Schrift. */
  dicht?: boolean;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const band = useBandFarbe();
  // Passt der Bildschirm nicht, werden die älteren Hinweise gekürzt: Der neue bleibt ganz lesbar.
  const enge = useEnge();
  const alteZeilen = enge >= ENGE_MAX ? 1 : enge >= ENGE_KNAPP ? 2 : undefined;
  return (
    <>
      <BandBlock>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="etikett">{t('fuenfHinweise.oben')}</Schrift>
            <Schrift art="ueberschrift" testID="fh-art">
              {t(`fuenfHinweise.art.${offen.art ?? 'ding'}`)}
            </Schrift>
          </View>
          {rechts}
        </View>
      </BandBlock>
      <View style={[styles.liste, enge >= ENGE_MAX && styles.listeEng]} testID="fh-hinweise">
        {offen.hinweise.map((h, i) => {
          const neu = i === offen.hinweise.length - 1 && offen.schritt !== 'aufloesung';
          return (
            <View
              key={i}
              style={[
                styles.hinweis,
                {
                  borderColor: neu ? band.basis : farben.linien,
                  backgroundColor: farben.flaeche,
                },
                neu && styles.hinweisNeu,
                enge >= ENGE_MAX && (neu ? styles.hinweisNeuEng : styles.hinweisEng),
              ]}
            >
              <View
                style={[
                  styles.nummer,
                  enge >= ENGE_MAX && styles.nummerEng,
                  { backgroundColor: neu ? band.basis : farben.linien },
                ]}
              >
                <Schrift art="klein" farbe={neu ? textAufFlaeche : farben.text}>
                  {String(i + 1)}
                </Schrift>
              </View>
              <Schrift
                art={neu && !dicht ? 'textFett' : 'klein'}
                numberOfLines={neu ? undefined : alteZeilen}
                style={[styles.flex, neu && dicht && styles.fett]}
                testID={`fh-hinweis-${i}`}
              >
                {h}
              </Schrift>
            </View>
          );
        })}
      </View>
    </>
  );
}

/** Hinweise lesen; wer es weiß, tippt auf seinen Namen (Lobby: tippt direkt am eigenen Handy). */
function Raten(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const lobby = useLobbyZug();
  const offen = ansicht(z);
  const schritt = fuenfHinweise.schritt(z);
  const letzter = offen.hinweis >= 4;
  // Sehr knapp: Die Uhr ist etwas kleiner, damit das Band nicht höher ist als sein Text.
  const sehrEng = useEnge() >= ENGE_MAX;
  // Kleinstes Handy und mehr als acht Namen (drei Reihen): Der neue Hinweis steht kleiner da und
  // die Zeile „Jetzt richtig“ entfällt, damit der Knopf darunter ganz im Bild ist.
  const winzig = useWinzig();
  const dicht = winzig && !lobby && z.teilnehmer.length > NAMEN_ZWEI_REIHEN;
  // Lobby: Die Uhr zeigt nur an, der nächste Hinweis kommt vom Host.
  const uhr =
    schritt.timerMs !== null ? (
      <Timer
        key={schritt.name}
        dauerMs={schritt.timerMs}
        laeuft={!pausiert}
        onAbgelaufen={
          lobby
            ? undefined
            : () => senden({ typ: 'zeitAbgelaufen', spieler: z.teilnehmer[0] ?? '' })
        }
        groesse={sehrEng ? 48 : 56}
        gefuellt
        testID="fh-timer"
      />
    ) : null;
  const status = (id: SpielerId) => {
    const g = offen.geraten[id];
    return g ? t(`fuenfHinweise.${g}`) : undefined;
  };
  const ich = lobby?.ich ?? null;
  return (
    <Block eng>
      <Hinweise zustand={z} rechts={uhr} dicht={dicht} />
      {dicht ? null : (
        <Schrift art="klein" gedaempft mittig testID="fh-jetzt">
          {t('fuenfHinweise.jetzt', { chips: offen.jetzt })}
        </Schrift>
      )}
      {lobby ? (
        ich && !(ich in offen.geraten) ? (
          <Feld
            onRaten={(text) => senden({ typ: 'raten', spieler: ich, text })}
            pausiert={pausiert}
            autoFocus
            // Nach dem fünften Hinweis zählt, was im Feld steht (Vorschlag 4 des Prüfberichts).
            fristende={letzter ? (lobby.frist ?? null) : null}
          />
        ) : (
          <Schrift art="textFett" mittig testID="fh-gewartet">
            {ich && offen.geraten[ich]
              ? t(`fuenfHinweise.lobby.${offen.geraten[ich]}`)
              : t('fuenfHinweise.lobby.zuschauen')}
          </Schrift>
        )
      ) : (
        <>
          <SpielerWahl
            spieler={spieler.filter((s) => z.teilnehmer.includes(s.id))}
            gewaehlt={null}
            onWahl={(id) => senden({ typ: 'stopp', spieler: id })}
            beschriftung={t('fuenfHinweise.werWeiss')}
            gesperrt={new Set(Object.keys(offen.geraten))}
            zusatz={(s) => status(s.id)}
            raster
            testID="fh-stopp"
          />
          <Knopf
            titel={t(letzter ? 'fuenfHinweise.aufloesen' : 'fuenfHinweise.naechster')}
            art="zweit"
            kompakt
            deaktiviert={pausiert}
            onPress={() => senden({ typ: 'naechsterHinweis' })}
            testID="fh-naechster"
          />
        </>
      )}
    </Block>
  );
}

/** Eingabefeld mit „Raten“; leer bleibt der Knopf aus. */
function Feld({
  onRaten,
  pausiert,
  autoFocus = false,
  daneben,
  fristende,
}: {
  onRaten: (text: string) => void;
  pausiert: boolean;
  autoFocus?: boolean;
  /** Sehr knapp: Dieser Knopf („Doch nicht“) steht links neben „Raten“ statt darunter. */
  daneben?: React.ReactNode;
  /** Lobby, letzter Hinweis: Kurz vor dem Ende gibt das Handy ab, was im Feld steht. */
  fristende?: { endet: number | null; name: string } | null;
}) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const faktor = useSchriftFaktor();
  const [text, setText] = useState('');
  const raten = () => {
    if (text.trim() === '' || pausiert) return;
    onRaten(text);
  };
  // Was eingetippt ist, zählt beim Zeitende wie in Exot und Einer Meinung (Vorschlag 4 des
  // Prüfberichts): am einen Handy, wenn die Eingabe-Uhr abläuft, in der Lobby nach dem fünften
  // Hinweis.
  const abgeben = useCallback(() => {
    if (text.trim() === '' || pausiert) return false;
    onRaten(text);
    return true;
  }, [text, pausiert, onRaten]);
  useAbgabeBeiZeitende(abgeben);
  useAbgabeVorFristende(abgeben, fristende?.endet ?? null, fristende?.name ?? null);
  return (
    <>
      <TextInput
        value={text}
        onChangeText={(neu) => setText(neu.slice(0, FUENF_HINWEISE.maxZeichen))}
        maxLength={FUENF_HINWEISE.maxZeichen}
        placeholder={t('fuenfHinweise.eingabe')}
        placeholderTextColor={farben.textGedaempft}
        accessibilityLabel={t('fuenfHinweise.eingabe')}
        autoCorrect={false}
        autoCapitalize="sentences"
        autoFocus={autoFocus}
        returnKeyType="done"
        onSubmitEditing={raten}
        testID="fh-eingabe"
        style={[
          styles.feld,
          {
            borderColor: kraeftigerRand[modus],
            backgroundColor: farben.flaeche,
            color: farben.text,
            fontSize: schriftgroesse.text * faktor,
          },
        ]}
      />
      {daneben ? (
        <View style={styles.knoepfe} testID="fh-knoepfe">
          <View style={styles.flex}>{daneben}</View>
          <View style={styles.flex}>
            <Knopf
              titel={t('fuenfHinweise.raten')}
              kompakt
              deaktiviert={text.trim() === '' || pausiert}
              onPress={raten}
              testID="fh-raten"
            />
          </View>
        </View>
      ) : (
        <Knopf
          titel={t('fuenfHinweise.raten')}
          deaktiviert={text.trim() === '' || pausiert}
          onPress={raten}
          testID="fh-raten"
        />
      )}
    </>
  );
}

/** Ein Handy: Wer „Stopp“ gerufen hat, tippt verdeckt die Lösung ein. */
function Eingabe(props: Props & { wer: SpielerId }) {
  const { zustand: z, pausiert, senden, wer } = props;
  const { t } = useTranslation();
  const offen = ansicht(z);
  // Sehr knapp (kleinstes Handy): „Doch nicht“ steht neben „Raten“ statt darunter, sonst läge es
  // bei fünf Hinweisen außerhalb des Bildes.
  const sehrEng = useEnge() >= ENGE_MAX;
  const dochNicht = (
    <Knopf
      titel={t('fuenfHinweise.dochNicht')}
      art="zweit"
      kompakt
      onPress={() => senden({ typ: 'abbrechen' })}
      testID="fh-doch-nicht"
    />
  );
  return (
    <Block eng>
      <Hinweise zustand={z} />
      <Schrift art="klein" gedaempft mittig>
        {t('fuenfHinweise.jetzt', { chips: offen.jetzt })}
      </Schrift>
      <Feld
        onRaten={(text) => senden({ typ: 'raten', spieler: wer, text })}
        pausiert={pausiert}
        autoFocus
        daneben={sehrEng ? dochNicht : undefined}
      />
      {sehrEng ? null : dochNicht}
    </Block>
  );
}

function Aufloesung(props: Props) {
  const { zustand: z, spieler, senden } = props;
  const { t } = useTranslation();
  const offen = ansicht(z);
  const chips = offen.verlauf[offen.verlauf.length - 1] ?? {};
  // Richtige zuerst (früheste oben), dann falsche, dann wer nicht geraten hat.
  const rang = (v: (typeof offen.auflistung)[number]['versuch']) =>
    v ? (v.richtig ? v.hinweis : 10 + v.hinweis) : 100;
  const zeilen = [...offen.auflistung].sort((a, b) => rang(a.versuch) - rang(b.versuch));
  return (
    <Block eng testID="aufloesung">
      <ErgebnisKopf
        oben={t(`fuenfHinweise.gesucht.${offen.art ?? 'ding'}`)}
        wert={offen.loesung ?? ''}
        klein
        testID="fh-loesung"
      />
      <GutZuWissen text={offen.zusatz} />
      <Zeilen>
        {zeilen.map(({ spieler: id, versuch }) => {
          const p = spielerMitId(spieler, id);
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={
                versuch
                  ? t(
                      versuch.richtig ? 'fuenfHinweise.zeileRichtig' : 'fuenfHinweise.zeileFalsch',
                      {
                        text: versuch.text,
                        hinweis: versuch.hinweis + 1,
                      },
                    )
                  : t('fuenfHinweise.zeileNichts')
              }
              hinten={<ChipDelta betrag={chips[id] ?? 0} spieler={id} />}
              hervorgehoben={versuch?.richtig ?? false}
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
  fett: { fontFamily: schriftfamilie.textFett },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  knoepfe: { flexDirection: 'row', gap: abstand.s, alignItems: 'center' },
  liste: { gap: abstand.xs },
  listeEng: { gap: 2 },
  hinweis: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    borderWidth: 1,
    borderRadius: radius.kachel - 4,
    paddingHorizontal: abstand.s,
    paddingVertical: abstand.xs,
  },
  hinweisNeu: { borderWidth: 2, paddingVertical: abstand.s },
  hinweisEng: { paddingVertical: 1 },
  hinweisNeuEng: { paddingVertical: 2 },
  // Sehr knapp: kleinere Nummern, so sind die alten Hinweise nur noch eine Textzeile hoch.
  nummerEng: { width: 22, height: 22, borderRadius: 11 },
  nummer: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feld: {
    minHeight: 52,
    borderWidth: 2,
    borderRadius: radius.kachel - 4,
    paddingHorizontal: abstand.m,
  },
});
