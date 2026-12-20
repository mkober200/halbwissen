import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { WETT_VORWAHL } from '@/engine/scoring';
import { TIMER_MS } from '@/engine/timer';
import type { SpielerId } from '@/engine/typen';
import {
  ChipDelta,
  FrageKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  useKurzerBildschirm,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { WettEinsatz } from '@/partie/ui/WettEinsatz';
import { Auswahl } from '@/ui/Auswahl';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand } from '@/ui/tokens';
import { glaubstDuMir, type GlaubstDuMirAktion, type GlaubstDuMirZustand } from '../logic';

type Props = RundenProps<GlaubstDuMirZustand, GlaubstDuMirAktion>;

/**
 * Glaubst du mir? (DECISIONS.md): Der Sprecher entscheidet geheim, was er sagt, liest die
 * Behauptung vor und sagt es laut. Danach tippen alle anderen reihum Wahl und Einsatz ein.
 */
export function GlaubstDuMirRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const runde = z.runden[z.index];
  const am = glaubstDuMir.schritt(z).offen[0];
  if (!runde) return null;
  const sprecher = spielerMitId(spieler, runde.sprecher);
  const oben = t('glaubstDuMir.sprecherVon', { nummer: z.index + 1, anzahl: z.runden.length });

  if (z.schritt === 'sprechen' && am) {
    return (
      <Reihum
        key={`sprechen-${z.index}`}
        spieler={sprecher}
        geheim
        timerMs={TIMER_MS.sprecher}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Sprechen {...props} wer={am} oben={oben} />
      </Reihum>
    );
  }
  if (z.schritt === 'wetten' && am) {
    return (
      <Reihum
        key={`wetten-${z.index}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim={false}
        timerMs={TIMER_MS.wetten}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Wette {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key={`aufloesung-${z.index}`}>
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Nur der Sprecher sieht die Lösung und legt fest, was er sagt. */
function Sprechen({ zustand: z, senden, wer, oben }: Props & { wer: SpielerId; oben: string }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const runde = z.runden[z.index];
  if (!runde) return null;
  const { behauptung } = runde;
  return (
    <View style={styles.block}>
      <FrageKopf oben={oben} frage={behauptung.behauptung} kompakt />
      <Schrift
        art="ueberschrift"
        farbe={behauptung.wahr ? farben.richtig : farben.falsch}
        testID="loesung"
      >
        {behauptung.wahr ? t('glaubstDuMir.loesungWahr') : t('glaubstDuMir.loesungUnsinn')}
      </Schrift>
      <Schrift gedaempft>{behauptung.erklaerung}</Schrift>
      <Schrift art="klein" gedaempft>
        {t('glaubstDuMir.nurDu')}
      </Schrift>
      <Schrift art="textFett">{t('glaubstDuMir.wasSagst')}</Schrift>
      <View style={styles.zeile}>
        <Knopf
          titel={t('glaubstDuMir.sagStimmt')}
          onPress={() => senden({ typ: 'aussage', spieler: wer, stimmt: true })}
          style={styles.flex}
          testID="sage-stimmt"
        />
        <Knopf
          titel={t('glaubstDuMir.sagUnsinn')}
          onPress={() => senden({ typ: 'aussage', spieler: wer, stimmt: false })}
          style={styles.flex}
          testID="sage-unsinn"
        />
      </View>
    </View>
  );
}

/** Wahl und Einsatz auf einem Bildschirm (DECISIONS.md). */
function Wette({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const kurz = useKurzerBildschirm();
  const [glaube, setGlaube] = useState<boolean | null>(null);
  const [einsatz, setEinsatz] = useState(0);
  const runde = z.runden[z.index];
  if (!runde) return null;
  const sprecher = spielerMitId(spieler, runde.sprecher);
  const chips = spielerMitId(spieler, wer).chips;
  const wahl =
    glaube === null ? '' : glaube ? t('glaubstDuMir.glaubIch') : t('glaubstDuMir.glaubIchNicht');
  return (
    <View style={styles.block}>
      <Schrift gedaempft numberOfLines={kurz ? 2 : 3}>
        {runde.behauptung.behauptung}
      </Schrift>
      {z.aussage === null ? null : (
        <Schrift art="textFett" testID="glaube-aussage">
          {t('glaubstDuMir.sagt', {
            name: sprecher.name,
            aussage: z.aussage ? t('glaubstDuMir.aussageStimmt') : t('glaubstDuMir.aussageUnsinn'),
          })}
        </Schrift>
      )}
      <Schrift art="ueberschrift">{t('glaubstDuMir.glaubstDu', { name: sprecher.name })}</Schrift>
      <Auswahl<string>
        beschriftung={t('glaubstDuMir.glaubstDu', { name: sprecher.name })}
        wert={glaube === null ? '' : glaube ? 'ja' : 'nein'}
        onWahl={(wert) => {
          if (glaube === null && einsatz === 0) setEinsatz(Math.min(WETT_VORWAHL, chips));
          setGlaube(wert === 'ja');
        }}
        optionen={[
          { wert: 'ja', titel: t('glaubstDuMir.glaubIch') },
          { wert: 'nein', titel: t('glaubstDuMir.glaubIchNicht') },
        ]}
        testID="glaube"
      />
      <Schrift art="klein" gedaempft>
        {glaube === null ? t('glaubstDuMir.erstWahl') : t('siegerwette.regel')}
      </Schrift>
      <WettEinsatz
        titel={t('siegerwette.wieViel')}
        chips={chips}
        wert={einsatz}
        onAendern={setEinsatz}
        testID="glaube-einsatz"
      />
      <Knopf
        titel={
          glaube === null
            ? t('partie.fertig')
            : einsatz > 0
              ? t('glaubstDuMir.setzenMit', { wahl, betrag: einsatz })
              : t('glaubstDuMir.setzenOhne', { wahl })
        }
        deaktiviert={glaube === null}
        onPress={() => {
          if (glaube !== null) senden({ typ: 'wette', spieler: wer, glaube, einsatz });
        }}
        testID="glaube-abgeben"
      />
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const ergebnis = z.ergebnisse[z.ergebnisse.length - 1];
  if (!ergebnis) return null;
  const sprecher = spielerMitId(spieler, ergebnis.sprecher);
  const ehrlich = ergebnis.aussage === ergebnis.behauptung.wahr;
  const wahr = ergebnis.behauptung.wahr;
  return (
    <View style={styles.block} testID="aufloesung">
      <Schrift art="titel" farbe={wahr ? farben.richtig : farben.falsch} accessibilityRole="header">
        {wahr ? t('glaubstDuMir.loesungWahr') : t('glaubstDuMir.loesungUnsinn')}
      </Schrift>
      <Schrift art="ueberschrift">
        {ehrlich
          ? t('glaubstDuMir.ehrlich', { name: sprecher.name })
          : t('glaubstDuMir.gelogen', { name: sprecher.name })}
      </Schrift>
      <Schrift gedaempft>{ergebnis.behauptung.erklaerung}</Schrift>
      <SpielerZeile
        name={sprecher.name}
        avatar={sprecher.avatar}
        zusatz={
          ergebnis.reingelegt.length > 0
            ? t('glaubstDuMir.reingelegt', {
                name: sprecher.name,
                count: ergebnis.reingelegt.length,
              })
            : t('glaubstDuMir.niemandReingelegt', { name: sprecher.name })
        }
        hinten={
          <ChipDelta betrag={ergebnis.chips[ergebnis.sprecher] ?? 0} spieler={ergebnis.sprecher} />
        }
        hervorgehoben
      />
      {Object.entries(ergebnis.wetten).map(([id, wette]) => {
        const s = spielerMitId(spieler, id);
        const zusatz = wette
          ? `${wette.glaube ? t('glaubstDuMir.glaubIch') : t('glaubstDuMir.glaubIchNicht')}${
              wette.einsatz > 0
                ? `, ${t('werVonUns.einsatzGesetzt', { betrag: wette.einsatz })}`
                : ''
            }`
          : t('partie.keineEingabe');
        return (
          <SpielerZeile
            key={id}
            name={s.name}
            avatar={s.avatar}
            zusatz={zusatz}
            hinten={<ChipDelta betrag={ergebnis.chips[id] ?? 0} spieler={id} />}
          />
        );
      })}
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  flex: { flex: 1 },
});
