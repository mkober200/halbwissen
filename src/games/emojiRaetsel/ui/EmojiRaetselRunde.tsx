import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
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
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, kraeftigerRand, radius } from '@/ui/tokens';
import { bildVon, zerlege } from '../bilder';
import {
  aktuellesRaetsel,
  emojiRaetsel,
  type EmojiRaetselAktion,
  type EmojiRaetselZustand,
} from '../logic';

type Props = RundenProps<EmojiRaetselZustand, EmojiRaetselAktion>;

/** Größtes Emoji in pt; bei vielen Emojis werden sie kleiner, damit alle in eine Zeile passen. */
const EMOJI_MAX = 72;

/**
 * Emoji-Rätsel im Ruf-Modus (SPEC 3.4, DECISIONS.md „Emoji-Rätsel: Ablauf und Sonderfälle“):
 * Das Handy liegt in der Mitte, alle raten zugleich und rufen laut.
 */
export function EmojiRaetselRunde(props: Props) {
  const { zustand: z } = props;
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
function Emojis({ emojis }: { emojis: string }) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const [breite, setBreite] = useState(0);
  const teile = zerlege(emojis);
  const groesse =
    breite > 0
      ? Math.min(EMOJI_MAX, Math.floor((breite - abstand.s * (teile.length - 1)) / teile.length))
      : 0;
  return (
    <View
      style={[
        styles.karte,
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
  reihe: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: abstand.s,
    minHeight: 48,
  },
  mitte: { textAlign: 'center' },
});
