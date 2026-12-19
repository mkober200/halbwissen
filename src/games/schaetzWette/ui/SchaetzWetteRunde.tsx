import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { WETT_STUFEN } from '@/engine/scoring';
import type { SpielerId } from '@/engine/typen';
import { Auswahl } from '@/ui/Auswahl';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';
import { mitEinheit } from '@/ui/zahlen';
import {
  ChipDelta,
  FrageKopf,
  Reihum,
  type RundenProps,
  Spannung,
  SpielerWahl,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { schaetzWette, type SchaetzWetteAktion, type SchaetzWetteZustand } from '../logic';
import { einheitHinweis, SchaetzEingabe } from './SchaetzEingabe';

type Props = RundenProps<SchaetzWetteZustand, SchaetzWetteAktion>;

/** Schätz & Wette (SPEC 6.1): schätzen reihum verdeckt, wetten reihum offen, Auflösung. */
export function SchaetzWetteRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const schritt = schaetzWette.schritt(z);
  const frage = z.fragen[z.index];
  if (!frage) return null;
  const oben = t('partie.frageVon', { nummer: z.index + 1, anzahl: z.fragen.length });
  const unten = einheitHinweis(t, frage.einheit);
  const am = schritt.offen[0];

  if (z.schritt === 'schaetzen' && am) {
    return (
      <Reihum
        key={`schaetzen-${z.index}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <FrageKopf oben={oben} frage={frage.frage} unten={unten} />
        <SchaetzEingabe
          einheit={frage.einheit}
          onFertig={(wert) => senden({ typ: 'schaetzung', spieler: am, wert })}
        />
      </Reihum>
    );
  }

  if (z.schritt === 'wetten' && am) {
    return (
      <Reihum
        key={`wetten-${z.index}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim={false}
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <FrageKopf oben={oben} frage={frage.frage} />
        <WettEingabe {...props} wer={am} />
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

/** Zahlenstrahl mit Namen, dann Chips auf eine Schätzung setzen (SPEC 6.1 Schritte 2–3). */
function WettEingabe({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const einheit = z.fragen[z.index]?.einheit;
  const [auf, setAuf] = useState<SpielerId | null>(null);
  const [einsatz, setEinsatz] = useState<string>('0');
  const chips = spielerMitId(spieler, wer).chips;
  const mitSchaetzung = z.teilnehmer
    .filter((id) => typeof z.schaetzungen[id] === 'number')
    .map((id) => spielerMitId(spieler, id))
    .sort((a, b) => (z.schaetzungen[a.id] as number) - (z.schaetzungen[b.id] as number));
  const ohne = z.teilnehmer.filter((id) => typeof z.schaetzungen[id] !== 'number');
  const betrag = Number(einsatz);
  const bereit = betrag === 0 || auf !== null;

  return (
    <View style={styles.block}>
      <Schrift art="textFett">{t('schaetzWette.zahlenstrahl')}</Schrift>
      <SpielerWahl
        spieler={mitSchaetzung}
        gewaehlt={auf}
        onWahl={setAuf}
        beschriftung={t('schaetzWette.wetteAuf')}
        zusatz={(s) => mitEinheit(z.schaetzungen[s.id] as number, einheit)}
        testID="wette-ziel"
      />
      {ohne.length > 0 ? (
        <Schrift art="klein" gedaempft>
          {t('schaetzWette.ohneSchaetzung', {
            namen: ohne.map((id) => spielerMitId(spieler, id).name).join(', '),
          })}
        </Schrift>
      ) : null}
      <Schrift art="textFett">{t('schaetzWette.einsatz')}</Schrift>
      <Auswahl<string>
        beschriftung={t('schaetzWette.einsatz')}
        wert={einsatz}
        onWahl={setEinsatz}
        optionen={WETT_STUFEN.filter((stufe) => stufe <= chips).map((stufe) => ({
          wert: String(stufe),
          titel: String(stufe),
        }))}
        testID="wette-einsatz"
      />
      <Knopf
        titel={betrag === 0 ? t('schaetzWette.keineWette') : t('schaetzWette.wetten', { betrag })}
        deaktiviert={!bereit}
        onPress={() =>
          senden({ typ: 'wette', spieler: wer, auf: betrag === 0 ? null : auf, einsatz: betrag })
        }
        testID="wette-abgeben"
      />
    </View>
  );
}

/** Richtige Zahl, Quelle, Zusatzfakt und wer was gewonnen hat (SPEC 6.1 Schritt 4). */
function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const ergebnis = z.ergebnisse[z.ergebnisse.length - 1];
  if (!ergebnis) return null;
  const { frage } = ergebnis;
  const abstand = (id: SpielerId) => {
    const wert = ergebnis.schaetzungen[id];
    return typeof wert === 'number' ? Math.abs(wert - frage.antwort) : Infinity;
  };
  const reihenfolge = [...z.teilnehmer].sort((a, b) => abstand(a) - abstand(b));
  const gewinner = new Set(ergebnis.gewinner);

  return (
    <View style={styles.block} testID="aufloesung">
      <FrageKopf frage={frage.frage} />
      <View style={styles.antwort}>
        <Schrift art="etikett" gedaempft>
          {t('schaetzWette.richtig')}
        </Schrift>
        <Schrift art="titel" testID="richtige-zahl">
          {mitEinheit(frage.antwort, frage.einheit)}
        </Schrift>
        {frage.zusatzfakt ? <Schrift>{frage.zusatzfakt}</Schrift> : null}
        {frage.quelle ? (
          <Schrift art="klein" gedaempft>
            {t('partie.quelle', { quelle: frage.quelle })}
          </Schrift>
        ) : null}
      </View>
      {reihenfolge.map((id) => {
        const s = spielerMitId(spieler, id);
        const wert = ergebnis.schaetzungen[id];
        const wette = ergebnis.wetten[id];
        const teile = [
          typeof wert === 'number' ? mitEinheit(wert, frage.einheit) : t('partie.keineEingabe'),
        ];
        if (wette && wette.einsatz > 0 && wette.auf) {
          teile.push(
            t('schaetzWette.hatGesetzt', {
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
            hervorgehoben={gewinner.has(id)}
            hinten={<ChipDelta betrag={ergebnis.chips[id] ?? 0} />}
          />
        );
      })}
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  antwort: { gap: abstand.xs },
});
