import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import {
  ChipDelta,
  FrageKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';
import { mitEinheit } from '@/ui/zahlen';
import { type Vergleich } from '../inhalt';
import {
  aktuellerVergleich,
  hoeherOderTiefer,
  type HoeherOderTieferAktion,
  type HoeherOderTieferZustand,
  laufendeSerie,
  naechsterAmZug,
  type Seite,
  SERIE_MAX,
  stufe,
  VERGLEICHE_LOBBY,
} from '../logic';

type Props = RundenProps<HoeherOderTieferZustand, HoeherOderTieferAktion>;

/**
 * Höher oder tiefer (SPEC 6.3): Erst wettet jeder geheim, wer gewinnt. Ein Handy: Dann spielt
 * einer nach dem anderen seine Serie, offen, mit 10 s pro Vergleich, jeder Vergleich schwerer.
 * Nach jedem Vergleich sehen alle die Werte.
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
        key={`hot-vergleich-${z.index}-${am}`}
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
      frage={
        z.modus === 'einHandy'
          ? t('hoeherOderTiefer.wetteFrageSerie')
          : t('hoeherOderTiefer.wetteFrage')
      }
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
  const v = aktuellerVergleich(z);
  if (!v) return null;
  return (
    <View style={styles.block}>
      <FrageKopf
        oben={
          z.modus === 'einHandy'
            ? t('hoeherOderTiefer.standSerie', {
                serie: laufendeSerie(z),
                stufe: t(`hoeherOderTiefer.stufe.${stufe(v)}`),
                bestwert: Math.max(0, ...Object.values(z.serien)),
              })
            : t('hoeherOderTiefer.standLobby', {
                nr: z.zuege.length + 1,
                von: VERGLEICHE_LOBBY,
                drin: z.drin.length,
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
      <Schrift art="textFett" gedaempft mittig>
        {t('hoeherOderTiefer.oder')}
      </Schrift>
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
  const { farben } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.seite,
        { borderColor: farben.text, backgroundColor: pressed ? farben.linien : farben.flaeche },
      ]}
    >
      <Schrift art="ueberschrift" mittig>
        {name}
      </Schrift>
    </Pressable>
  );
}

/** Beide Werte, die richtige Seite markiert. */
function Werte({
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
                borderColor: richtig ? farben.richtig : farben.linien,
              },
              richtig && styles.wertRichtig,
            ]}
            testID={`hot-wert-${seite}`}
          >
            <Schrift art="textFett">{v[seite].name}</Schrift>
            <Schrift art="ueberschrift">{mitEinheit(v[seite].wert, v.einheit)}</Schrift>
            {richtig || gewaehlt === seite ? (
              <Schrift art="klein" farbe={richtig ? farben.richtig : farben.falsch}>
                {[
                  richtig ? t('hoeherOderTiefer.richtig') : null,
                  gewaehlt === seite ? t('hoeherOderTiefer.getippt') : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Schrift>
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
  if (!zug) return null;
  const wer = zug.fuer[0];
  const name = wer ? spielerMitId(spieler, wer).name : '';
  const antwort = wer ? zug.antworten[wer] : null;
  const serie = wer ? (z.serien[wer] ?? 0) : 0;
  const titel =
    z.modus === 'einHandy'
      ? zug.raus.length === 0
        ? serie >= SERIE_MAX
          ? t('hoeherOderTiefer.geschafft', { name, serie })
          : t('hoeherOderTiefer.richtigSerie', { name, serie })
        : antwort === null
          ? t('hoeherOderTiefer.keineAntwortSerie', { name, serie })
          : t('hoeherOderTiefer.istRausSerie', { name, serie })
      : zug.raus.length === 0
        ? t('hoeherOderTiefer.bleibtDrin', { name })
        : antwort === null
          ? t('hoeherOderTiefer.keineAntwortRaus', { name })
          : t('hoeherOderTiefer.istRaus', { name });
  const naechster = naechsterAmZug(z);
  return (
    <View style={styles.block} testID="hot-zug">
      <Schrift art="etikett" gedaempft>
        {zug.vergleich.frage}
      </Schrift>
      <Schrift art="titel" accessibilityRole="header" accessibilityLiveRegion="polite">
        {titel}
      </Schrift>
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
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const e = z.ergebnis;
  if (!e) return null;
  // Wann jemand ausgeschieden ist: spätere zuerst.
  const rausBei: Record<SpielerId, number> = {};
  z.ausgeschieden.forEach((gruppe, i) => gruppe.forEach((id) => (rausBei[id] = i)));
  const serie = (id: SpielerId) => z.serien[id] ?? 0;
  const einHandy = z.modus === 'einHandy';
  // Ein Handy: längste Serie zuerst. Lobby: wer später raus ist, zuerst.
  const reihenfolge = [...z.teilnehmer].sort((a, b) =>
    einHandy ? serie(b) - serie(a) : (rausBei[b] ?? Infinity) - (rausBei[a] ?? Infinity),
  );
  const namen = e.gewinner.map((id) => spielerMitId(spieler, id).name).join(', ');
  const kopf = einHandy
    ? e.gewinner.length === 0
      ? t('hoeherOderTiefer.niemandSerie')
      : e.gewinner.length === 1
        ? t('hoeherOderTiefer.laengsteSerie', { name: namen })
        : t('hoeherOderTiefer.gleichLang', { namen })
    : e.gewinner.length === 0
      ? t('hoeherOderTiefer.niemand')
      : e.gewinner.length === 1
        ? t('hoeherOderTiefer.letzterIst', { name: namen })
        : t('hoeherOderTiefer.mehrereDrin', { namen });
  return (
    <View style={styles.block} testID="aufloesung">
      <Schrift art="ueberschrift" accessibilityRole="header">
        {kopf}
      </Schrift>
      {reihenfolge.map((id) => {
        const s = spielerMitId(spieler, id);
        const wette = e.wetten[id];
        const teile = einHandy
          ? [
              t('hoeherOderTiefer.serie', { serie: serie(id) }),
              ...(e.zweite.includes(id) ? [t('hoeherOderTiefer.zweitlaengste')] : []),
            ]
          : [
              e.gewinner.includes(id)
                ? t('hoeherOderTiefer.nochDrin')
                : e.zweite.includes(id)
                  ? t('hoeherOderTiefer.zweiter')
                  : t('hoeherOderTiefer.raus'),
            ];
        if (wette && wette.auf && wette.einsatz > 0) {
          teile.push(
            t('hoeherOderTiefer.gesetztAuf', {
              betrag: wette.einsatz,
              name: spielerMitId(spieler, wette.auf).name,
            }),
          );
        }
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
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  seite: {
    minHeight: TIPPFLAECHE_MIN * 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
    borderWidth: 2,
    borderRadius: radius.klein,
  },
  werte: { flexDirection: 'row', gap: abstand.s },
  wert: {
    flex: 1,
    gap: abstand.xs,
    padding: abstand.m,
    borderWidth: 1,
    borderRadius: radius.klein,
  },
  wertRichtig: { borderWidth: 3 },
});
