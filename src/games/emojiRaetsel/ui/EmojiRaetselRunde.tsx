import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, StyleSheet, TextInput, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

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
} from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import {
  abstand,
  kante,
  kraeftigerRand,
  radius,
  schriftfamilie,
  schriftgroesse,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { useSchriftFaktor } from '@/ui/zugang';
import { bildVon, zerlege } from '../bilder';
import {
  aktuellesRaetsel,
  emojiRaetsel,
  type EmojiRaetselAktion,
  type EmojiRaetselZustand,
  TIPP_MAX_ZEICHEN,
} from '../logic';

type Props = RundenProps<EmojiRaetselZustand, EmojiRaetselAktion>;

/** Größtes Emoji in pt; bei vielen Emojis werden sie kleiner, damit alle in eine Zeile passen. */
const EMOJI_MAX = 72;
const EMOJI_FLACH = 52;

/** Uhr für die Zeit bis zur richtigen Antwort: so genau wie möglich (SPEC 18.7). */
const jetzt = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

/** „7,4“ für 7.412 ms. */
export const sekunden = (ms: number): string => (ms / 1000).toFixed(1).replace('.', ',');

/**
 * Emoji-Rätsel im Ruf-Modus (SPEC 3.4, DECISIONS.md „Emoji-Rätsel: Ablauf und Sonderfälle“):
 * Das Handy liegt in der Mitte, alle raten zugleich und rufen laut.
 */
export function EmojiRaetselRunde(props: Props) {
  const { zustand: z } = props;
  if (z.modus === 'lobby') {
    // Lobby: Jeder tippt die Lösung auf dem eigenen Handy ein (DECISIONS.md).
    if (z.schritt === 'raten') return <Eintippen key={`em-tipp-${z.index}`} {...props} />;
    if (z.schritt === 'loesung') return <Loesung key={`em-loesung-${z.index}`} {...props} />;
    return null;
  }
  if (z.schritt === 'raten' || z.schritt === 'wer') {
    return <Raetsel key={`em-${z.index}`} {...props} />;
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="em-aufloesung">
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Die Emojis als Twemoji-Bilder in einer Zeile, auf allen Handys gleich (SPEC 17.5). */
export function Emojis({ emojis, flach = false }: { emojis: string; flach?: boolean }) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const [breite, setBreite] = useState(0);
  const teile = zerlege(emojis);
  // `flach`: kleiner, damit darunter Eingabefeld und Tastatur Platz haben.
  const groesse =
    breite > 0
      ? Math.min(
          flach ? EMOJI_FLACH : EMOJI_MAX,
          Math.floor((breite - abstand.s * (teile.length - 1)) / teile.length),
        )
      : 0;
  return (
    <View
      style={[
        styles.karte,
        flach && styles.karteFlach,
        { backgroundColor: farben.flaeche, borderColor: kraeftigerRand[modus] },
      ]}
      accessible
      accessibilityLabel={t('emojiRaetsel.emojisA11y', { emojis })}
      testID="em-emojis"
    >
      <View
        style={styles.reihe}
        onLayout={(e: LayoutChangeEvent) => setBreite(e.nativeEvent.layout.width)}
      >
        {groesse > 0
          ? teile.map((emoji, i) => {
              const xml = bildVon(emoji);
              return xml ? (
                <SvgXml key={`${emoji}-${i}`} xml={xml} width={groesse} height={groesse} />
              ) : null;
            })
          : null}
      </View>
    </View>
  );
}

function Raetsel({ zustand: z, spieler, pausiert, senden }: Props) {
  const { t } = useTranslation();
  const [rater, setRater] = useState<SpielerId | null>(null);
  const r = aktuellesRaetsel(z);
  const schritt = emojiRaetsel.schritt(z);
  if (!r) return null;
  const aufgedeckt = z.schritt === 'wer';
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  return (
    <View style={styles.block} testID={`em-raetsel-${z.index}`}>
      <BandBlock>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="etikett">
              {t('emojiRaetsel.raetselVon', { nummer: z.index + 1, anzahl: z.raetsel.length })}
            </Schrift>
            <Schrift art="ueberschrift">
              {t('emojiRaetsel.gesucht', { art: t(`emojiRaetsel.art.${r.art}`) })}
            </Schrift>
          </View>
          {schritt.timerMs !== null ? (
            <Timer
              key={schritt.name}
              dauerMs={schritt.timerMs}
              laeuft={!pausiert}
              onAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: z.teilnehmer[0] ?? '' })}
              groesse={56}
              gefuellt
              testID="em-timer"
            />
          ) : null}
        </View>
      </BandBlock>
      <Emojis emojis={r.emojis} />
      {aufgedeckt ? (
        <>
          <Merkzettel
            art="richtig"
            titel={r.loesung}
            oben={t('emojiRaetsel.loesung')}
            testID="em-loesung"
          />
          <SpielerWahl
            spieler={teilnehmer}
            gewaehlt={rater}
            onWahl={setRater}
            beschriftung={t('emojiRaetsel.werFrage')}
            raster
            testID="em-rater"
          />
          <Knopf
            titel={
              rater
                ? t('emojiRaetsel.trefferVon', { name: spielerMitId(spieler, rater).name })
                : t('emojiRaetsel.waehleRater')
            }
            deaktiviert={!rater}
            onPress={() => senden({ typ: 'treffer', rater })}
            testID="em-treffer"
          />
          <Knopf
            titel={t('emojiRaetsel.keiner')}
            art="zweit"
            onPress={() => senden({ typ: 'treffer', rater: null })}
            testID="em-keiner"
          />
        </>
      ) : (
        <>
          <Schrift art="textFett" style={styles.mitte}>
            {t('emojiRaetsel.rufen')}
          </Schrift>
          <Knopf
            titel={t('emojiRaetsel.aufdecken')}
            onPress={() => senden({ typ: 'aufdecken' })}
            testID="em-aufdecken"
          />
        </>
      )}
    </View>
  );
}

/**
 * Lobby: das Rätsel auf dem eigenen Handy. Oben Emojis und was gesucht ist, darunter das Feld zum
 * Eintippen. Der Host prüft die Antwort; war sie daneben, steht das hier und man tippt weiter.
 * Die Zeit bis zur richtigen Antwort misst das Handy, Pausen zählen nicht mit.
 */
function Eintippen({ zustand: z, pausiert, senden }: Props) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const faktor = useSchriftFaktor();
  const lobby = useLobbyZug();
  const [text, setText] = useState('');
  const beginn = useRef(jetzt());
  const pauseSeit = useRef<number | null>(null);
  useEffect(() => {
    if (pausiert) pauseSeit.current = jetzt();
    else if (pauseSeit.current !== null) {
      beginn.current += jetzt() - pauseSeit.current;
      pauseSeit.current = null;
    }
  }, [pausiert]);

  const r = aktuellesRaetsel(z);
  const ich = lobby?.ich ?? null;
  if (!r || ich === null) return null;
  const daneben = z.versuche[ich]?.at(-1);
  const sauber = text.trim();
  const abschicken = () => {
    if (sauber.length === 0 || pausiert) return;
    const zeitMs = Math.max(0, Math.round(jetzt() - beginn.current));
    setText('');
    senden({ typ: 'tipp', spieler: ich, text: sauber, zeitMs });
  };
  const frist = lobby?.frist ?? null;
  return (
    <View style={styles.block} testID={`em-tippen-${z.index}`}>
      <BandBlock>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="etikett">
              {t('emojiRaetsel.raetselVon', { nummer: z.index + 1, anzahl: z.raetsel.length })}
            </Schrift>
            <Schrift art="ueberschrift">
              {t('emojiRaetsel.gesucht', { art: t(`emojiRaetsel.art.${r.art}`) })}
            </Schrift>
          </View>
          {frist ? (
            // Die Zeit läuft beim Host ab; die Uhr hier zeigt sie nur an.
            <Timer
              key={frist.name}
              dauerMs={frist.dauerMs}
              laeuft={frist.endet !== null}
              groesse={56}
              gefuellt
              testID="em-timer"
            />
          ) : null}
        </View>
      </BandBlock>
      <Emojis emojis={r.emojis} flach />
      <View style={styles.eingabe}>
        <TextInput
          value={text}
          onChangeText={(neu) => setText(neu.slice(0, TIPP_MAX_ZEICHEN))}
          onSubmitEditing={abschicken}
          maxLength={TIPP_MAX_ZEICHEN}
          placeholder={t('emojiRaetsel.lobbyEingabe')}
          placeholderTextColor={farben.textGedaempft}
          accessibilityLabel={t('emojiRaetsel.lobbyEingabe')}
          autoCapitalize="sentences"
          autoCorrect={false}
          autoComplete="off"
          autoFocus
          // Die Tastatur bleibt nach dem Senden offen: Wer danebenlag, tippt sofort weiter.
          submitBehavior="submit"
          returnKeyType="send"
          editable={!pausiert}
          testID="em-feld"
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
        <Knopf
          titel={t('emojiRaetsel.lobbySenden')}
          onPress={abschicken}
          deaktiviert={sauber.length === 0 || pausiert}
          testID="em-senden"
        />
      </View>
      {daneben !== undefined ? (
        <Schrift
          art="textFett"
          farbe={farben.falsch}
          accessibilityLiveRegion="assertive"
          testID="em-daneben"
        >
          {t('emojiRaetsel.lobbyDaneben', { text: daneben })}
        </Schrift>
      ) : (
        <Schrift art="klein" gedaempft>
          {t('emojiRaetsel.lobbyHinweis')}
        </Schrift>
      )}
    </View>
  );
}

/**
 * Lobby: die Lösung für alle. Darunter, wer wie schnell richtig war und was er dafür bekommt;
 * bei allen anderen steht, was sie zuletzt getippt haben.
 */
function Loesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const r = aktuellesRaetsel(z);
  const runde = z.runden[z.index];
  if (!r || !runde) return null;
  const zeit = (id: SpielerId) => runde.zeiten[id] ?? null;
  // Die Richtigen nach Zeit, dann alle anderen in ihrer Reihenfolge.
  const reihe = [...z.teilnehmer].sort(
    (a, b) => (zeit(a) ?? Number.POSITIVE_INFINITY) - (zeit(b) ?? Number.POSITIVE_INFINITY),
  );
  const letztes = z.index + 1 >= z.raetsel.length;
  return (
    <View style={styles.block} testID="aufloesung">
      <Emojis emojis={r.emojis} flach />
      <Merkzettel
        art="richtig"
        titel={r.loesung}
        oben={t('emojiRaetsel.loesung')}
        testID="em-loesung"
      />
      <Zeilen>
        {reihe.map((id) => {
          const p = spielerMitId(spieler, id);
          const ms = zeit(id);
          const getippt = runde.daneben[id];
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={
                ms !== null
                  ? t('emojiRaetsel.lobbyZeit', { sekunden: sekunden(ms) })
                  : getippt !== undefined
                    ? t('emojiRaetsel.lobbyGetippt', { text: getippt })
                    : t('emojiRaetsel.lobbyKeineAntwort')
              }
              hinten={<ChipDelta betrag={runde.chips[id] ?? 0} spieler={id} />}
              hervorgehoben={runde.platz[id] === 1}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf
        titel={letztes ? undefined : t('emojiRaetsel.lobbyNaechstes')}
        onPress={() => senden({ typ: 'weiter' })}
      />
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const chips = z.ergebnis?.chips ?? {};
  const anzahl = (id: SpielerId) => z.treffer.filter((x) => x === id).length;
  const reihe = [...z.teilnehmer].sort((a, b) => anzahl(b) - anzahl(a));
  const geloest = z.treffer.filter(Boolean).length;
  return (
    <View style={styles.block} testID="aufloesung">
      <ErgebnisKopf
        wert={t('emojiRaetsel.ende', { anzahl: geloest, gesamt: z.raetsel.length })}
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
                n > 0 ? t('emojiRaetsel.treffer', { count: n }) : t('emojiRaetsel.keinTreffer')
              }
              hinten={<ChipDelta betrag={chips[id] ?? 0} spieler={id} />}
              hervorgehoben={n > 0}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  flex: { flex: 1 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  karte: {
    borderWidth: 2.5,
    borderBottomWidth: 8,
    borderRadius: radius.karte,
    paddingVertical: abstand.l,
    paddingHorizontal: abstand.m,
  },
  karteFlach: { paddingVertical: abstand.m, borderBottomWidth: kante.kachel },
  eingabe: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  feld: {
    flex: 1,
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    borderWidth: 2.5,
    borderBottomWidth: kante.kachel + 1,
    borderRadius: radius.karte,
    paddingHorizontal: abstand.m,
    fontFamily: schriftfamilie.text,
  },
  reihe: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: abstand.s,
    minHeight: 48,
  },
  mitte: { textAlign: 'center' },
});
