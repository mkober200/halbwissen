import { ENGE_KNAPP, useEnge } from '@/ui/enge';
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
  zuNah,
} from '../logic';

type Props = RundenProps<ErfundeneWahrheitZustand, ErfundeneWahrheitAktion>;

const BUCHSTABEN = ['A', 'B', 'C'] as const;

/**
 * Erfundene Wahrheit (SPEC 6.8, DECISIONS.md „Erfundene Wahrheit: Fachbegriff, eine Erfindung,
 * ein Köder“): Erst bekommt der Erfinder das Handy verdeckt, dann wählen die anderen reihum
 * verdeckt eine der drei Bedeutungen. Danach die Auflösung für alle. In der Lobby schreibt der
 * Erfinder am eigenen Handy, und die anderen wählen gleichzeitig.
 */
export function ErfundeneWahrheitRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = erfundeneWahrheit.schritt(z);
  const am = schritt.offen[0];
  if ((z.schritt === 'erfinden' || z.schritt === 'waehlen') && am) {
    return (
      <Reihum
        key={`${schritt.name}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
        // Lobby: Beim Schreiben verdeckt die Tastatur den Kopf, die Uhr steht am Textfeld.
        uhrImInhalt={z.schritt === 'erfinden'}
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

/** Kopf mit dem Begriff. */
function Kopf({ zustand: z, oben }: Props & { oben: string }) {
  const offen = ansicht(z);
  return (
    <BandBlock>
      <Schrift art="etikett">{oben}</Schrift>
      <Schrift art="ueberschrift" testID="ew-begriff">
        {offen.begriff}
      </Schrift>
    </BandBlock>
  );
}

function Erfinden(props: Props & { wer: SpielerId }) {
  const { zustand: z, senden, wer, pausiert } = props;
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const faktor = useSchriftFaktor();
  const lobby = useLobbyZug();
  const [text, setText] = useState('');
  const [zuNahHinweis, setZuNahHinweis] = useState(false);
  const begriff = z.begriffe[z.index];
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
      <Kopf {...props} oben={t('erfundeneWahrheit.duErfindest')} />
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
          autoCorrect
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
        {/* Der Erfinder sieht seine Zeit auch, wenn die Tastatur offen ist (Wunsch des Nutzers
          22.12.2026 für die Lobby, 23.12.2026 auch am einen Handy). */}
        {lobby === null ? (
          <Timer
            dauerMs={EW.erfindenMs}
            zeitUm
            laeuft={!pausiert}
            onAbgelaufen={() => {
              if (!abgeben()) senden({ typ: 'zeitAbgelaufen', spieler: wer });
            }}
            groesse={48}
            gefuellt
            testID="eingabe-timer"
          />
        ) : lobby.frist ? (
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
  const { zustand: z, spieler, senden, pausiert, wer } = props;
  const { t } = useTranslation();
  const offen = ansicht(z);
  const erfinder = offen.erfinderId ? spielerMitId(spieler, offen.erfinderId).name : '';
  return (
    <Block eng>
      <Kopf {...props} oben={t('erfundeneWahrheit.wasBedeutet')} />
      <Schrift art="klein" gedaempft mittig>
        {t('erfundeneWahrheit.waehlenHinweis', { name: erfinder })}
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

function Aufloesung(props: Props) {
  const { zustand: z, spieler, senden } = props;
  const { t } = useTranslation();
  const { farben } = useTheme();
  const band = useBandFarbe();
  const sehrEng = useSehrEng();
  // Passt die Auflösung nicht, stehen die Bedeutungen als schlanke Liste statt als große Kacheln.
  const schlank = useEnge() >= ENGE_KNAPP;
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
  const zusatz = (id: string) => {
    if (id === offen.erfinderId) {
      const n = (chips[id] ?? 0) / EW.reingelegt;
      return n > 0
        ? t('erfundeneWahrheit.reingelegt', { count: n })
        : t('erfundeneWahrheit.niemandReingelegt');
    }
    const art = wahlVon(id);
    return art === 'wahr'
      ? t('erfundeneWahrheit.gefunden')
      : art === 'erfunden'
        ? t('erfundeneWahrheit.aufErfindung', { name: erfinder })
        : art === 'koeder'
          ? t('erfundeneWahrheit.aufKoeder')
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
                <Schrift
                  art="klein"
                  numberOfLines={sehrEng ? 1 : 2}
                  gedaempft={art !== 'wahr'}
                  farbe={art === 'wahr' ? farben.richtig : undefined}
                >
                  {dazu}
                </Schrift>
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
      {auf.erklaerung && !sehrEng ? (
        <Schrift art="klein" mittig testID="ew-erklaerung">
          {auf.erklaerung}
        </Schrift>
      ) : null}
      <Zeilen>
        {alle.map((id) => {
          const p = spielerMitId(spieler, id);
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={zusatz(id)}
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
