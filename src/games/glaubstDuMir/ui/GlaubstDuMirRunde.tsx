import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { pottLage, WETT_VORWAHL } from '@/engine/scoring';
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
import { Avatar } from '@/ui/Avatar';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand } from '@/ui/tokens';
import { glaubstDuMir, type GlaubstDuMirAktion, type GlaubstDuMirZustand } from '../logic';

type Props = RundenProps<GlaubstDuMirZustand, GlaubstDuMirAktion>;

/**
 * Glaubst du mir? (DECISIONS.md): Der Sprecher entscheidet geheim, was er sagt. Dann zeigen
 * alle auf „3, 2, 1“ den Daumen und tippen danach reihum Wahl und Einsatz ein.
 */
export function GlaubstDuMirRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  // Pro Sprecher einmal die Daumen-Ansage, dann die Einsätze.
  const [daumenBei, setDaumenBei] = useState<number | null>(null);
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
  if (z.schritt === 'wetten' && daumenBei !== z.index) {
    return <Daumen {...props} oben={oben} onWeiter={() => setDaumenBei(z.index)} key={z.index} />;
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

/** Für alle: Der Sprecher liest vor, alle zeigen gleichzeitig den Daumen. */
function Daumen({
  zustand: z,
  spieler,
  oben,
  onWeiter,
}: Props & { oben: string; onWeiter: () => void }) {
  const { t } = useTranslation();
  const runde = z.runden[z.index];
  if (!runde || z.aussage === null) return null;
  const sprecher = spielerMitId(spieler, runde.sprecher);
  const aussage = z.aussage ? t('glaubstDuMir.aussageStimmt') : t('glaubstDuMir.aussageUnsinn');
  return (
    <View style={styles.block} testID="daumen">
      <FrageKopf oben={oben} frage={runde.behauptung.behauptung} />
      <View style={styles.zeile}>
        <Avatar wahl={sprecher.avatar} groesse={40} />
        <Schrift art="textFett" style={styles.flex}>
          {t('glaubstDuMir.ansage', { name: sprecher.name, aussage })}
        </Schrift>
      </View>
      <Schrift>{t('glaubstDuMir.daumen')}</Schrift>
      <Knopf titel={t('glaubstDuMir.daumenGezeigt')} onPress={onWeiter} testID="daumen-gezeigt" />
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
      {kurz ? null : (
        <Schrift gedaempft numberOfLines={3}>
          {runde.behauptung.behauptung}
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
        {glaube === null ? t('glaubstDuMir.erstWahl') : t('glaubstDuMir.wieDeinDaumen')}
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
        hinten={<ChipDelta betrag={ergebnis.chips[ergebnis.sprecher] ?? 0} />}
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
            hinten={<ChipDelta betrag={ergebnis.chips[id] ?? 0} />}
          />
        );
      })}
      <WeiterKnopf
        onPress={() => senden({ typ: 'weiter' })}
        pott={pottLage(
          Object.entries(ergebnis.wetten).map(([spieler, w]) => ({
            spieler,
            einsatz: w?.einsatz ?? 0,
            richtig: !ergebnis.reingelegt.includes(spieler),
          })),
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  flex: { flex: 1 },
});
