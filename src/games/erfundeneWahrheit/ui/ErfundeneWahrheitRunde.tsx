import { ENGE_KNAPP, KURZ_UNTER, useEnge } from '@/ui/enge';
import { Dialog } from '@/ui/Dialog';
import { useNutzhoehe } from '@/ui/fenster';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import { ERFUNDENE_WAHRHEIT as EW } from '@/engine/scoring';
import {
  BandBlock,
  ChipDelta,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
  Zeilen,
  Block,
  useSehrEng,
  useWinzig,
  ZU_ZWEIT_AB_WINZIG,
} from '@/partie/ui/gemeinsam';
import { useAbgabeBeiZeitende } from '@/partie/ui/Zeitende';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { AntwortOption } from '@/partie/ui/Rueckmeldung';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { Timer } from '@/ui/Timer';
import { useSchriftFaktor } from '@/ui/zugang';
import { useTheme } from '@/ui/theme';
import { useBandFarbe } from '@/ui/Kopfband';
import { fassungFuerZeile, NORMALE_SCHRIFT_BREITE } from '@/ui/trennung';
import {
  abstand,
  kraeftigerRand,
  plusFlaeche,
  radius,
  schriftfamilie,
  schriftgroesse,
  textAufFlaeche,
} from '@/ui/tokens';
import {
  ansicht,
  erfundeneWahrheit,
  type ErfundeneWahrheitAktion,
  type ErfundeneWahrheitZustand,
  wortVon,
  zuNah,
} from '../logic';

type Props = RundenProps<ErfundeneWahrheitZustand, ErfundeneWahrheitAktion>;

const BUCHSTABEN = ['A', 'B', 'C'] as const;

/**
 * Erfundene Wahrheit (SPEC 6.8, DECISIONS.md „Erfundene Wahrheit: jeder erfindet zu seinem
 * Wort“): Erst bekommen die Schreiber das Handy reihum verdeckt, jeder erfindet zu seinem eigenen
 * Wort. Dann geht man die Wörter durch: Die anderen wählen reihum verdeckt eine der drei
 * Bedeutungen, danach die Auflösung für alle. In der Lobby schreiben alle gleichzeitig am eigenen
 * Handy, und gewählt wird gleichzeitig.
 */
export function ErfundeneWahrheitRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = erfundeneWahrheit.schritt(z);
  const am = schritt.offen[0];
  const lobby = useLobbyZug();
  if ((z.schritt === 'erfinden' || z.schritt === 'waehlen') && am) {
    return (
      <Reihum
        key={`${schritt.name}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
        // Lobby: Beim Schreiben verdeckt die Tastatur den Kopf, die Uhr steht am Textfeld. Am
        // einen Handy steht sie oben rechts wie in jedem Spiel (Wunsch des Nutzers 23.12.2026).
        uhrImInhalt={z.schritt === 'erfinden' && lobby !== null}
      >
        {z.schritt === 'erfinden' ? (
          <Erfinden {...props} wer={am} />
        ) : (
          <Waehlen {...props} wer={am} />
        )}
      </Reihum>
    );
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

/** Kopf mit dem Wort; ohne `wort` das Wort, das gerade durchgegangen wird. */
function Kopf({ zustand: z, oben, wort }: Props & { oben: string; wort?: string }) {
  const offen = ansicht(z);
  return (
    <BandBlock>
      <Schrift art="etikett">{oben}</Schrift>
      <Schrift art="ueberschrift" testID="ew-begriff">
        {wort ?? offen.begriff}
      </Schrift>
    </BandBlock>
  );
}

function Erfinden(props: Props & { wer: SpielerId }) {
  const { zustand: z, senden, wer } = props;
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const faktor = useSchriftFaktor();
  const lobby = useLobbyZug();
  const [text, setText] = useState('');
  const [zuNahHinweis, setZuNahHinweis] = useState(false);
  // Jeder Schreiber erfindet zu seinem eigenen Wort.
  const j = wortVon(z, wer);
  const begriff = j === null ? undefined : z.begriffe[j];
  const abgeben = (): boolean => {
    if (!begriff || text.trim() === '') return false;
    if (zuNah(text, begriff)) {
      setZuNahHinweis(true);
      return false;
    }
    senden({ typ: 'erfinden', spieler: wer, text });
    return true;
  };
  useAbgabeBeiZeitende(abgeben);
  if (!begriff) return null;
  return (
    <Block eng>
      <Kopf {...props} oben={t('erfundeneWahrheit.duErfindest')} wort={begriff.begriff} />
      <View
        style={[
          styles.wahr,
          { borderColor: kraeftigerRand[modus], backgroundColor: farben.flaeche },
        ]}
      >
        <Schrift art="klein" gedaempft>
          {t('erfundeneWahrheit.wahreBedeutung')}
        </Schrift>
        <Schrift art="textFett" testID="ew-wahr">
          {begriff.antwort}
        </Schrift>
      </View>
      <Schrift art="klein" gedaempft mittig>
        {t('erfundeneWahrheit.erfindenHinweis')}
      </Schrift>
      <View style={styles.feldZeile}>
        <TextInput
          value={text}
          onChangeText={(neu) => {
            setText(neu.slice(0, EW.maxZeichen));
            setZuNahHinweis(false);
          }}
          maxLength={EW.maxZeichen}
          multiline
          placeholder={t('erfundeneWahrheit.eingabe')}
          placeholderTextColor={farben.textGedaempft}
          accessibilityLabel={t('erfundeneWahrheit.eingabe')}
          // Rechtschreibhilfe der Tastatur an, damit Tippfehler die Erfindung nicht verraten
          // (Lars 25.12.2026). Den Rest glättet `glaetteErfindung` beim Abgeben.
          autoCorrect
          spellCheck
          autoComplete="off"
          autoCapitalize="sentences"
          autoFocus={lobby !== null}
          testID="ew-eingabe"
          style={[
            styles.feld,
            styles.flex,
            {
              borderColor: kraeftigerRand[modus],
              backgroundColor: farben.flaeche,
              color: farben.text,
              fontSize: schriftgroesse.text * faktor,
            },
          ]}
        />
        {/* Lobby: Der Erfinder sieht seine Zeit auch, wenn die Tastatur offen ist (Wunsch des
          Nutzers 22.12.2026). Am einen Handy steht die Uhr oben rechts im Band. */}
        {lobby?.frist ? (
          <Timer
            key={lobby.frist.name}
            dauerMs={lobby.frist.dauerMs}
            bis={lobby.frist}
            festeZeit
            laeuft={lobby.frist.endet !== null}
            groesse={48}
            gefuellt
            testID="eingabe-timer"
          />
        ) : null}
      </View>
      {zuNahHinweis ? (
        <Schrift art="klein" mittig accessibilityLiveRegion="polite" testID="ew-zu-nah">
          {t('erfundeneWahrheit.zuNah')}
        </Schrift>
      ) : null}
      <View style={styles.knoepfe}>
        <View style={styles.flex}>
          <Knopf
            titel={t('erfundeneWahrheit.nichts')}
            art="zweit"
            onPress={() => senden({ typ: 'zeitAbgelaufen', spieler: wer })}
            testID="ew-nichts"
          />
        </View>
        <View style={styles.flex}>
          <Knopf
            titel={t('erfundeneWahrheit.abgeben')}
            deaktiviert={text.trim() === ''}
            onPress={abgeben}
            testID="ew-abgeben"
          />
        </View>
      </View>
    </Block>
  );
}

function Waehlen(props: Props & { wer: SpielerId }) {
  const { zustand: z, senden, pausiert, wer } = props;
  const { t } = useTranslation();
  const offen = ansicht(z);
  return (
    <Block eng>
      <Kopf {...props} oben={t('erfundeneWahrheit.wasBedeutet')} />
      <Schrift art="klein" gedaempft mittig>
        {/* Immer derselbe neutrale Text, auch wenn dem Erfinder nichts einfiel und die App einen
          zweiten Köder einsetzt (DECISIONS.md „Entscheidungen nach dem Lobby-Test“). */}
        {t('erfundeneWahrheit.waehlenHinweis')}
      </Schrift>
      {offen.bedeutungen.map((text, i) => (
        <AntwortOption
          key={i}
          buchstabe={BUCHSTABEN[i] ?? ''}
          text={text}
          richtig={false}
          falsch={false}
          disabled={pausiert}
          onPress={() => senden({ typ: 'waehlen', spieler: wer, option: i })}
          testID={`ew-option-${i}`}
        />
      ))}
    </Block>
  );
}

/** So weit wird die Zeile unter einer Erklärung höchstens verkleinert, bevor sie kürzer wird. */
const DAZU_KLEINSTES = 0.85;

/**
 * Die Zeile unter einer Erklärung in der schlanken Auflösung: „Erfunden von Ben · gewählt von Mia“.
 * Auf sehr kleinen Handys hat sie nur eine Zeile. Passt sie dort nicht, wird sie erst etwas kleiner
 * und nennt dann nur noch, woher die Erklärung kommt; wer was gewählt hat, steht bei den Spielern
 * darunter (Prüfung 26.12.2026 auf 360 × 640: „… gewählt von Maximili…“ war abgeschnitten).
 */
function Dazu({
  voll,
  knapp,
  einzeilig,
  wahr,
  testID,
}: {
  voll: string;
  knapp: string;
  einzeilig: boolean;
  wahr: boolean;
  testID: string;
}) {
  const { farben } = useTheme();
  const faktor = useSchriftFaktor();
  const [platz, setPlatz] = useState<number | null>(null);
  const wahl = einzeilig
    ? fassungFuerZeile(
        [voll, knapp],
        platz === null ? null : platz / NORMALE_SCHRIFT_BREITE,
        schriftgroesse.minimum * faktor,
        DAZU_KLEINSTES,
      )
    : { text: voll, verkleinern: 1 };
  return (
    <View onLayout={(e) => setPlatz(e.nativeEvent.layout.width)} testID={`${testID}-platz`}>
      <Schrift
        art="klein"
        numberOfLines={einzeilig ? 1 : 2}
        gedaempft={!wahr}
        farbe={wahr ? farben.richtig : undefined}
        verkleinern={wahl.verkleinern}
        testID={testID}
      >
        {wahl.text}
      </Schrift>
    </View>
  );
}

function Aufloesung(props: Props) {
  const { zustand: z, spieler, senden } = props;
  const { t } = useTranslation();
  const band = useBandFarbe();
  const sehrEng = useSehrEng();
  // Passt die Auflösung nicht, stehen die Bedeutungen als schlanke Liste statt als große Kacheln.
  const schlank = useEnge() >= ENGE_KNAPP;
  // Auf kleinen Handys reicht selbst die knappste Fassung mit der Erklärung nicht (Prüfung
  // 26.12.2026: 360 × 640 mit 6 Spielern scrollte bis 46 pt, seit die Köder länger sind). Dort steht
  // die Erklärung hinter einem Knopf, wie bei Fachgebiet (DECISIONS.md „Fachgebiet: ‚Gut zu wissen‘
  // auf kleinen Handys“).
  // Mit der Schriftgröße „Groß“ gilt das auch auf großen Handys.
  const nutzhoehe = useNutzhoehe();
  const grosseSchrift = useSchriftFaktor() > 1;
  const hinterKnopf = sehrEng && (nutzhoehe < KURZ_UNTER || grosseSchrift);
  // Kleinstes Android-Handy (360 × 640 mit Leisten, etwa 568 pt nutzbar): Mit sechs Spielern lag
  // „Weiter“ selbst dann bis 53 pt unter dem Bildschirm. Dort stehen die Spieler schon ab sechs
  // in zwei Spalten.
  const zuZweit = useWinzig();
  const [erklaerungOffen, setErklaerungOffen] = useState(false);
  const offen = ansicht(z);
  const auf = offen.aufgedeckt;
  if (!auf) return null;
  const chips = offen.verlauf[offen.verlauf.length - 1] ?? {};
  const namen = (ids: readonly string[]) =>
    ids.map((id) => spielerMitId(spieler, id).name).join(', ');
  const erfinder = offen.erfinderId ? spielerMitId(spieler, offen.erfinderId).name : '';
  const herkunft = (art: string) =>
    art === 'wahr'
      ? t('erfundeneWahrheit.herkunft.wahr')
      : art === 'erfunden'
        ? t('erfundeneWahrheit.herkunft.erfunden', { name: erfinder })
        : t('erfundeneWahrheit.herkunft.koeder');
  // Alle Spieler stehen in der Auflösung, auch ohne Chips (Wunsch des Nutzers 22.12.2026).
  const alle = [...z.teilnehmer].sort((a, b) => (chips[b] ?? 0) - (chips[a] ?? 0));
  const wahlVon = (id: string) => {
    const i = auf.wer.findIndex((ids) => (ids ?? []).includes(id));
    return i < 0 ? null : (auf.arten[i] ?? 'koeder');
  };
  // Wem nichts eingefallen ist, der hat nichts erfunden (statt „hat niemanden hereingelegt“).
  const erfunden = auf.arten.includes('erfunden');
  const zusatz = (id: string, knapp = false) => {
    const k = knapp ? 'Knapp' : '';
    if (id === offen.erfinderId) {
      const n = (chips[id] ?? 0) / EW.reingelegt;
      return n > 0
        ? t(`erfundeneWahrheit.reingelegt${k}`, { count: n })
        : erfunden
          ? t(`erfundeneWahrheit.niemandReingelegt${k}`)
          : t('erfundeneWahrheit.nichtsErfunden');
    }
    const art = wahlVon(id);
    return art === 'wahr'
      ? t(`erfundeneWahrheit.gefunden${k}`)
      : art === 'erfunden'
        ? t(`erfundeneWahrheit.aufErfindung${k}`, { name: erfinder })
        : art === 'koeder'
          ? t(`erfundeneWahrheit.aufKoeder${k}`)
          : t('partie.keineEingabe');
  };
  return (
    <Block eng testID="aufloesung">
      <Kopf {...props} oben={t('erfundeneWahrheit.aufloesungOben')} />
      {offen.bedeutungen.map((text, i) => {
        const art = auf.arten[i] ?? 'koeder';
        const wer = auf.wer[i] ?? [];
        const dazu = `${herkunft(art)} · ${
          wer.length > 0
            ? t('erfundeneWahrheit.gewaehltVon', { namen: namen(wer) })
            : t('erfundeneWahrheit.keiner')
        }`;
        // Knapp: die Bedeutungen als schlanke Liste, damit die Chips aller Spieler mit auf den
        // Bildschirm passen. Sehr knapp entfällt außerdem die Erklärung.
        if (schlank)
          return (
            <View key={i} style={styles.schlank} testID={`ew-aufgedeckt-${i}`}>
              <View
                style={[
                  styles.schlankMarke,
                  { backgroundColor: art === 'wahr' ? plusFlaeche : band.basis },
                ]}
              >
                <Schrift art="textFett" farbe={textAufFlaeche}>
                  {BUCHSTABEN[i] ?? ''}
                </Schrift>
              </View>
              <View style={styles.flex}>
                <Schrift
                  art="klein"
                  numberOfLines={2}
                  style={styles.schlankText}
                  testID={`ew-aufgedeckt-option-${i}`}
                >
                  {text}
                </Schrift>
                <Dazu
                  voll={dazu}
                  knapp={herkunft(art)}
                  einzeilig={sehrEng}
                  wahr={art === 'wahr'}
                  testID={`ew-aufgedeckt-dazu-${i}`}
                />
              </View>
            </View>
          );
        return (
          <View key={i} style={styles.option} testID={`ew-aufgedeckt-${i}`}>
            <AntwortOption
              buchstabe={BUCHSTABEN[i] ?? ''}
              text={text}
              richtig={art === 'wahr'}
              falsch={false}
              disabled
              onPress={() => undefined}
              testID={`ew-aufgedeckt-option-${i}`}
            />
            <Schrift art="klein" gedaempft={art !== 'wahr'}>
              {dazu}
            </Schrift>
          </View>
        );
      })}
      {!auf.erklaerung ? null : hinterKnopf ? (
        <>
          <Knopf
            art="text"
            titel={t('partie.gutZuWissenKnopf')}
            onPress={() => setErklaerungOffen(true)}
            style={styles.erklaerungKnopf}
            testID="ew-erklaerung-knopf"
          />
          <Dialog
            sichtbar={erklaerungOffen}
            titel={t('partie.gutZuWissenTitel')}
            text={auf.erklaerung}
            haupt={{ titel: t('partie.schliessen'), onPress: () => setErklaerungOffen(false) }}
            onSchliessen={() => setErklaerungOffen(false)}
            testID="ew-erklaerung-fenster"
          />
        </>
      ) : (
        <Schrift art="klein" mittig testID="ew-erklaerung">
          {auf.erklaerung}
        </Schrift>
      )}
      <Zeilen zuZweitAb={zuZweit ? ZU_ZWEIT_AB_WINZIG : undefined}>
        {alle.map((id) => {
          const p = spielerMitId(spieler, id);
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={zusatz(id)}
              zusatzKnapp={zusatz(id, true)}
              hinten={<ChipDelta betrag={chips[id] ?? 0} spieler={id} />}
              hervorgehoben={(chips[id] ?? 0) > 0}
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
  // Die Tippfläche bleibt 48 pt hoch, ragt aber oben und unten in den Abstand: Sonst rollte die
  // Auflösung auf 360 × 640 mit 6 Spielern noch um 7 pt.
  erklaerungKnopf: { marginVertical: -abstand.xs },
  option: { gap: 2 },
  schlank: { flexDirection: 'row', alignItems: 'flex-start', gap: abstand.s },
  schlankMarke: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  schlankText: { fontFamily: schriftfamilie.textFett },
  wahr: {
    gap: 2,
    borderWidth: 2,
    borderRadius: radius.kachel - 4,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
  },
  feld: {
    minHeight: 76,
    borderWidth: 2,
    borderRadius: radius.kachel - 4,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
    textAlignVertical: 'top',
  },
  knoepfe: { flexDirection: 'row', gap: abstand.s },
  feldZeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
});
