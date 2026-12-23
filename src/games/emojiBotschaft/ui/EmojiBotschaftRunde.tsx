import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { EMOJI_BOTSCHAFT } from '@/engine/scoring';
import type { SpielerId } from '@/engine/typen';
import {
  Block,
  ChipDelta,
  ErgebnisKopf,
  Merkzettel,
  Reihum,
  type RundenProps,
  Spannung,
  SpielerWahl,
  spielerMitId,
  useKurzerBildschirm,
  useSehrEng,
  WeiterKnopf,
  Zeilen,
} from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { AntwortOption } from '@/partie/ui/Rueckmeldung';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { useAbgabeBeiZeitende } from '@/partie/ui/Zeitende';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { Taste } from '@/ui/Taste';
import { useTheme } from '@/ui/theme';
import { abstand, kante, kraeftigerRand, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';

import { GRUPPEN } from '../auswahl';
import {
  emojiBotschaft,
  type EmojiBotschaftAktion,
  type EmojiBotschaftZustand,
  neueMoeglich,
  vorschlaege,
} from '../logic';
import { TWEMOJI } from '../twemoji';

type Props = RundenProps<EmojiBotschaftZustand, EmojiBotschaftAktion>;

const BUCHSTABEN = ['A', 'B'] as const;
/** Größtes Emoji der gezeigten Botschaft in pt. */
const EMOJI_GROSS = 88;
const EMOJI_FLACH = 60;
/** Spalten im Raster der Auswahl. */
const SPALTEN = 6;

/**
 * Emoji-Botschaft (DECISIONS.md „Emoji-Botschaft: Ablauf und Sonderfälle“): Der Botschafter
 * bekommt das Handy, wählt geheim einen von 2 Begriffen und legt 1 bis 3 Emojis. Dann liegt das
 * Handy in der Mitte, alle rufen, und er tippt an, wer es zuerst erraten hat.
 */
export function EmojiBotschaftRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = emojiBotschaft.schritt(z);
  const am = schritt.offen[0];
  if ((z.schritt === 'waehlen' || z.schritt === 'legen') && am) {
    // Wählen und Legen hinter einem einzigen Weitergabe-Bildschirm; die Uhr beginnt neu.
    return (
      <Reihum
        key={`eb-geheim-${z.index}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        timerSchluessel={schritt.name}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        {z.schritt === 'waehlen' ? (
          <Waehlen {...props} wer={am} />
        ) : (
          <Legen key={`eb-legen-${z.index}`} {...props} wer={am} />
        )}
      </Reihum>
    );
  }
  if ((z.schritt === 'raten' || z.schritt === 'wer') && am) {
    return (
      <Reihum
        key={`eb-raten-${z.index}`}
        spieler={spielerMitId(spieler, am)}
        geheim={false}
        timerMs={schritt.timerMs}
        timerSchluessel={schritt.name}
        festeZeit={schritt.festeZeit}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Raten {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="eb-aufloesung">
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Ein Emoji als Twemoji-Bild, auf allen Handys gleich (SPEC 17.5). */
export function EmojiBild({ emoji, groesse }: { emoji: string; groesse: number }) {
  const xml = TWEMOJI[emoji];
  return xml ? <SvgXml xml={xml} width={groesse} height={groesse} /> : null;
}

/** Die gezeigte Botschaft groß in einer Karte. */
export function Botschaft({
  emojis,
  flach = false,
}: {
  emojis: readonly string[];
  flach?: boolean;
}) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const [breite, setBreite] = useState(0);
  const anzahl = Math.max(emojis.length, 1);
  const groesse =
    breite > 0
      ? Math.min(
          flach ? EMOJI_FLACH : EMOJI_GROSS,
          Math.floor((breite - abstand.m * (anzahl - 1)) / anzahl),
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
      accessibilityLabel={t('emojiBotschaft.botschaftA11y', { emojis: emojis.join(' ') })}
      testID="eb-botschaft"
    >
      <View
        style={[styles.reihe, { minHeight: flach ? EMOJI_FLACH : EMOJI_GROSS }]}
        onLayout={(e: LayoutChangeEvent) => setBreite(e.nativeEvent.layout.width)}
      >
        {groesse > 0
          ? emojis.map((emoji, i) => (
              <EmojiBild key={`${emoji}-${i}`} emoji={emoji} groesse={groesse} />
            ))
          : null}
      </View>
    </View>
  );
}

/** Zwei Begriffe zur Wahl, dazu bis zu 3-mal „Neue Vorschläge“. */
function Waehlen({ zustand: z, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  return (
    <Block testID="eb-waehlen">
      <Merkzettel fett={t('emojiBotschaft.waehlen')} text={t('emojiBotschaft.waehlenText')} />
      {vorschlaege(z).map((b, i) => (
        <AntwortOption
          key={b.id}
          buchstabe={BUCHSTABEN[i] ?? String(i + 1)}
          text={b.begriff}
          richtig={false}
          falsch={false}
          disabled={false}
          onPress={() => senden({ typ: 'waehle', spieler: wer, wahl: i })}
          testID={`eb-vorschlag-${i}`}
        />
      ))}
      {neueMoeglich(z) ? (
        <Knopf
          titel={t('emojiBotschaft.neue', { anzahl: EMOJI_BOTSCHAFT.neueMax - z.neu })}
          art="zweit"
          onPress={() => senden({ typ: 'neueVorschlaege', spieler: wer })}
          testID="eb-neue"
        />
      ) : null}
    </Block>
  );
}

/**
 * Die Emojis aussuchen: oben die bis zu 3 Plätze (Antippen nimmt eins wieder weg), darunter die
 * Gruppen und das Raster mit 24 Emojis. Läuft die Zeit ab, zählt, was schon liegt.
 */
function Legen({ zustand: z, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const kurz = useKurzerBildschirm();
  const sehrEng = useSehrEng();
  const [gelegt, setGelegt] = useState<string[]>([]);
  const [gruppe, setGruppe] = useState(0);
  const [breite, setBreite] = useState(0);
  const zeigen = () => {
    if (gelegt.length === 0) return false;
    senden({ typ: 'zeigen', spieler: wer, emojis: gelegt });
    return true;
  };
  useAbgabeBeiZeitende(zeigen);
  if (!z.gewaehlt) return null;
  const voll = gelegt.length >= EMOJI_BOTSCHAFT.emojisMax;
  const zelle =
    breite > 0
      ? Math.max(TIPPFLAECHE_MIN, Math.floor((breite - abstand.xs * (SPALTEN - 1)) / SPALTEN))
      : TIPPFLAECHE_MIN;
  const bild = Math.round(zelle * (sehrEng ? 0.62 : 0.7));
  const platz = kurz ? 56 : 68;
  return (
    <Block testID="eb-legen">
      <Merkzettel
        oben={sehrEng ? undefined : t('emojiBotschaft.deinBegriff')}
        titel={z.gewaehlt.begriff}
        testID="eb-begriff"
      />
      <View style={styles.plaetze}>
        {Array.from({ length: EMOJI_BOTSCHAFT.emojisMax }, (_, i) => {
          const emoji = gelegt[i];
          return (
            <Taste
              key={i}
              disabled={!emoji}
              onPress={() => setGelegt((g) => g.filter((__, j) => j !== i))}
              accessibilityRole="button"
              accessibilityLabel={
                emoji ? t('emojiBotschaft.wegnehmenA11y', { emoji }) : t('emojiBotschaft.leer')
              }
              style={[
                styles.platz,
                {
                  width: platz,
                  height: platz,
                  backgroundColor: farben.flaeche,
                  borderColor: emoji ? kraeftigerRand[modus] : farben.textGedaempft,
                  borderStyle: emoji ? 'solid' : 'dashed',
                },
              ]}
              testID={`eb-platz-${i}`}
            >
              {emoji ? <EmojiBild emoji={emoji} groesse={platz - 18} /> : null}
            </Taste>
          );
        })}
      </View>
      <View style={styles.gruppen} accessibilityRole="tablist">
        {GRUPPEN.map((g, i) => {
          const an = i === gruppe;
          return (
            <Taste
              key={g.id}
              onPress={() => setGruppe(i)}
              accessibilityRole="tab"
              accessibilityState={{ selected: an }}
              style={[
                styles.gruppe,
                {
                  backgroundColor: an ? farben.text : farben.flaeche,
                  borderColor: an ? farben.text : farben.linien,
                },
              ]}
              testID={`eb-gruppe-${g.id}`}
            >
              <Schrift art="klein" farbe={an ? farben.hintergrund : farben.text} numberOfLines={1}>
                {t(`emojiBotschaft.gruppe.${g.id}`)}
              </Schrift>
            </Taste>
          );
        })}
      </View>
      <View
        style={styles.raster}
        onLayout={(e: LayoutChangeEvent) => setBreite(e.nativeEvent.layout.width)}
        testID="eb-raster"
      >
        {(GRUPPEN[gruppe]?.emojis ?? []).map((emoji) => (
          <Taste
            key={emoji}
            disabled={voll}
            onPress={() =>
              setGelegt((g) => (g.length < EMOJI_BOTSCHAFT.emojisMax ? [...g, emoji] : g))
            }
            accessibilityRole="button"
            accessibilityLabel={emoji}
            style={[styles.zelle, { width: zelle, height: zelle, opacity: voll ? 0.4 : 1 }]}
            testID={`eb-emoji-${emoji}`}
          >
            <EmojiBild emoji={emoji} groesse={bild} />
          </Taste>
        ))}
      </View>
      <Knopf
        titel={gelegt.length === 0 ? t('emojiBotschaft.waehleEmojis') : t('emojiBotschaft.zeigen')}
        deaktiviert={gelegt.length === 0}
        onPress={zeigen}
        testID="eb-zeigen"
      />
    </Block>
  );
}

/** Die Botschaft groß, darunter: Wer hat es zuerst erraten? Geht schon während des Ratens. */
function Raten({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const lobby = useLobbyZug();
  const sehrEng = useSehrEng();
  const [rater, setRater] = useState<SpielerId | null>(null);
  const name = spielerMitId(spieler, wer).name;
  const andere = z.teilnehmer.filter((id) => id !== wer).map((id) => spielerMitId(spieler, id));
  const zeitUm = z.schritt === 'wer';
  return (
    <Block testID="eb-raten">
      <Botschaft emojis={z.emojis} flach={sehrEng || andere.length > 6} />
      {/* Am einen Handy liegt es in der Mitte: Der Begriff steht nur auf dem eigenen Handy der Lobby. */}
      {lobby && z.gewaehlt ? (
        <Merkzettel oben={t('emojiBotschaft.deinBegriff')} titel={z.gewaehlt.begriff} />
      ) : null}
      <Schrift art="textFett" style={styles.mitte}>
        {zeitUm
          ? t('emojiBotschaft.zeitUm')
          : lobby
            ? t('emojiBotschaft.ratenLobby')
            : t('emojiBotschaft.raten', { name })}
      </Schrift>
      <SpielerWahl
        spieler={andere}
        gewaehlt={rater}
        onWahl={setRater}
        beschriftung={t('emojiBotschaft.werFrage')}
        raster
        testID="eb-rater"
      />
      <Knopf
        titel={
          rater
            ? t('emojiBotschaft.erratenVon', { name: spielerMitId(spieler, rater).name })
            : t('emojiBotschaft.waehleRater')
        }
        deaktiviert={!rater}
        onPress={() => senden({ typ: 'erraten', spieler: wer, rater })}
        testID="eb-erraten"
      />
      <Knopf
        titel={t('emojiBotschaft.keiner')}
        art="zweit"
        onPress={() => senden({ typ: 'erraten', spieler: wer, rater: null })}
        testID="eb-keiner"
      />
    </Block>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const sehrEng = useSehrEng();
  const chips = z.ergebnis?.chips ?? {};
  const erraten = z.botschaften.filter((b) => b.rater).length;
  return (
    <Block testID="aufloesung">
      <ErgebnisKopf
        wert={t('emojiBotschaft.ende', { anzahl: erraten, gesamt: z.botschaften.length })}
        klein
      />
      {sehrEng ? null : (
        <View style={styles.liste}>
          {z.botschaften.map((b, i) => (
            <View key={i} style={styles.botschaftZeile} testID={`eb-ergebnis-${i}`}>
              <View style={styles.kleineReihe}>
                {b.emojis.map((e, j) => (
                  <EmojiBild key={`${e}-${j}`} emoji={e} groesse={28} />
                ))}
              </View>
              <Schrift art="textFett" style={styles.flex} numberOfLines={1}>
                {b.begriff.begriff}
              </Schrift>
            </View>
          ))}
        </View>
      )}
      <Zeilen>
        {z.teilnehmer.map((id) => {
          const p = spielerMitId(spieler, id);
          const teile: string[] = [];
          for (const b of z.botschaften) {
            if (b.botschafter === id) {
              const von = b.rater ? spielerMitId(spieler, b.rater).name : null;
              teile.push(
                `${t('emojiBotschaft.beschrieb', { begriff: b.begriff.begriff })}, ${
                  b.emojis.length === 0
                    ? t('emojiBotschaft.keineEmojis')
                    : von
                      ? t('emojiBotschaft.erraten', { name: von })
                      : t('emojiBotschaft.nichtErraten')
                }`,
              );
            }
            if (b.rater === id)
              teile.push(t('emojiBotschaft.geraten', { begriff: b.begriff.begriff }));
          }
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={teile.join(' · ') || undefined}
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
  mitte: { textAlign: 'center' },
  karte: {
    borderWidth: 2.5,
    borderBottomWidth: 8,
    borderRadius: radius.karte,
    paddingVertical: abstand.l,
    paddingHorizontal: abstand.m,
  },
  karteFlach: { paddingVertical: abstand.s, borderBottomWidth: kante.kachel },
  reihe: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: abstand.m },
  plaetze: { flexDirection: 'row', justifyContent: 'center', gap: abstand.m },
  platz: {
    borderWidth: 2.5,
    borderRadius: radius.karte,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gruppen: { flexDirection: 'row', flexWrap: 'wrap', gap: abstand.xs, justifyContent: 'center' },
  gruppe: {
    minHeight: TIPPFLAECHE_MIN,
    width: '32%',
    borderWidth: 2,
    borderRadius: radius.klein,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: abstand.xs,
  },
  raster: { flexDirection: 'row', flexWrap: 'wrap', gap: abstand.xs },
  zelle: { alignItems: 'center', justifyContent: 'center' },
  liste: { gap: abstand.xs },
  botschaftZeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  kleineReihe: { flexDirection: 'row', gap: 2, minWidth: 3 * 28 + 4 },
});
