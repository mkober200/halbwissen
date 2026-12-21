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
 * Umrisse & Flaggen im Ruf-Modus (SPEC 3.4, DECISIONS.md „Umrisse & Flaggen: Ablauf und
 * Sonderfälle“): Das Handy liegt in der Mitte, alle raten zugleich und rufen laut.
 */
export function UmrisseFlaggenRunde(props: Props) {
  const { zustand: z } = props;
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
function BildKarte({ bild }: { bild: Bild }) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const [breite, setBreite] = useState(0);
  const hoehe = Math.min(BILD_HOEHE, breite * (bild.motiv === 'flagge' ? 0.75 : 1));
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
      >
        {breite > 0 && xml ? (
          <View
            style={
              bild.motiv === 'flagge' ? [styles.flagge, { borderColor: farben.linien }] : undefined
            }
          >
            <SvgXml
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
  const r = aktuellesBild(z);
  const schritt = umrisseFlaggen.schritt(z);
  if (!r) return null;
  const aufgedeckt = z.schritt === 'wer';
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  return (
    <View style={styles.block} testID={`uf-bild-${z.index}`}>
      <BandBlock>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="etikett">
              {t('umrisseFlaggen.bildVon', { nummer: z.index + 1, anzahl: z.bilder.length })}
            </Schrift>
            <Schrift art="ueberschrift">{t(`umrisseFlaggen.frage.${r.motiv}`)}</Schrift>
          </View>
          {schritt.timerMs !== null ? (
            <Timer
              key={schritt.name}
              dauerMs={schritt.timerMs}
              laeuft={!pausiert}
              onAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: z.teilnehmer[0] ?? '' })}
              groesse={56}
              gefuellt
              testID="uf-timer"
            />
          ) : null}
        </View>
      </BandBlock>
      <BildKarte bild={r} />
      {aufgedeckt ? (
        <>
          <Merkzettel
            art="richtig"
            titel={r.loesung}
            oben={t('umrisseFlaggen.loesung')}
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
    paddingVertical: abstand.m,
    paddingHorizontal: abstand.m,
  },
  mitteBox: { alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  flagge: { borderWidth: 1 },
  mitte: { textAlign: 'center' },
});
