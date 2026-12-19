import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { WETT_STUFEN } from '@/engine/scoring';
import { Auswahl } from '@/ui/Auswahl';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand, radius } from '@/ui/tokens';
import {
  ChipDelta,
  EinsatzKopf,
  FrageKopf,
  Reihum,
  type RundenProps,
  Spannung,
  SpielerWahl,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { werVonUns, type WerVonUnsAktion, type WerVonUnsZustand } from '../logic';

type Props = RundenProps<WerVonUnsZustand, WerVonUnsAktion>;

/** Wer von uns …? (SPEC 6.11): Stimme und Tipp reihum verdeckt, Auflösung als Balken. */
export function WerVonUnsRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const schritt = werVonUns.schritt(z);
  const frage = z.fragen[z.index];
  const am = schritt.offen[0];
  if (!frage) return null;
  const oben = t('partie.frageVon', { nummer: z.index + 1, anzahl: z.fragen.length });

  if (z.schritt === 'abstimmen' && am) {
    return (
      <Reihum
        key={`abstimmen-${z.index}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <FrageKopf oben={oben} frage={frage.frage} />
        <Abgabe {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key={`aufloesung-${z.index}`}>
        <Balken {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Erst Tipp und Einsatz (vor der eigenen Aufgabe, DECISIONS.md), dann die eigene Stimme. */
function Abgabe({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const [stimme, setStimme] = useState<SpielerId | null>(null);
  const [tipp, setTipp] = useState<SpielerId | null>(null);
  const [einsatz, setEinsatz] = useState(0);
  const [getippt, setGetippt] = useState(false);
  const chips = spielerMitId(spieler, wer).chips;
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));

  if (!getippt) {
    return (
      <View style={styles.block}>
        <Schrift art="textFett">{t('werVonUns.tipp')}</Schrift>
        <SpielerWahl
          spieler={teilnehmer}
          gewaehlt={tipp}
          onWahl={(id) => {
            setTipp(id);
            // Wer tippt, will meist auch setzen: 50 Chips stehen gleich drin (DECISIONS.md).
            if (tipp === null && chips >= 50) setEinsatz(50);
          }}
          beschriftung={t('werVonUns.tipp')}
          testID="tipp"
        />
        <EinsatzKopf titel={t('werVonUns.einsatzTipp')} chips={chips} />
        <Auswahl<string>
          beschriftung={t('werVonUns.einsatzTipp')}
          wert={String(einsatz)}
          onWahl={(wert) => setEinsatz(Number(wert))}
          optionen={WETT_STUFEN.filter((stufe) => stufe <= chips).map((stufe) => ({
            wert: String(stufe),
            titel: String(stufe),
          }))}
          testID="wette-einsatz"
        />
        <Schrift art="klein" gedaempft>
          {t('siegerwette.regel')}
        </Schrift>
        <Knopf
          titel={t('werVonUns.weiterZurStimme')}
          deaktiviert={tipp === null}
          onPress={() => setGetippt(true)}
          testID="tipp-weiter"
        />
      </View>
    );
  }

  return (
    <View style={styles.block}>
      {tipp ? (
        <Schrift gedaempft>
          {einsatz > 0
            ? t('siegerwette.deinTipp', { betrag: einsatz, name: spielerMitId(spieler, tipp).name })
            : t('werVonUns.deinTippOhne', { name: spielerMitId(spieler, tipp).name })}
        </Schrift>
      ) : null}
      <Schrift art="textFett">{t('werVonUns.stimme')}</Schrift>
      <SpielerWahl
        spieler={teilnehmer}
        gewaehlt={stimme}
        onWahl={setStimme}
        beschriftung={t('werVonUns.stimme')}
        testID="stimme"
      />
      <Knopf
        titel={t('werVonUns.abgeben')}
        deaktiviert={stimme === null || tipp === null}
        onPress={() => {
          if (stimme && tipp) senden({ typ: 'abgabe', spieler: wer, stimme, tipp, einsatz });
        }}
        testID="abgabe"
      />
    </View>
  );
}

/** Stimmen pro Person als Balken. Wer für wen gestimmt hat, steht nirgends (SPEC 6.11). */
function Balken({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const ergebnis = z.ergebnisse[z.ergebnisse.length - 1];
  if (!ergebnis) return null;
  const meiste = Math.max(1, ...Object.values(ergebnis.stimmenProPerson));
  const reihenfolge = Object.entries(ergebnis.stimmenProPerson).sort((a, b) => b[1] - a[1]);
  const spitze = new Set(ergebnis.spitze);
  const richtig = ergebnis.richtigGetippt.map((id) => spielerMitId(spieler, id).name);

  return (
    <View style={styles.block} testID="aufloesung">
      <FrageKopf frage={ergebnis.frage.frage} />
      {reihenfolge.map(([id, anzahl]) => {
        const s = spielerMitId(spieler, id);
        return (
          <View
            key={id}
            style={styles.zeile}
            accessible
            accessibilityLabel={t('werVonUns.stimmenBeschriftung', { name: s.name, count: anzahl })}
          >
            <Avatar wahl={s.avatar} groesse={36} />
            <View style={styles.balkenSpalte}>
              <Schrift art="textFett" numberOfLines={1}>
                {s.name}
              </Schrift>
              <View style={[styles.spur, { backgroundColor: farben.linien }]}>
                <View
                  style={[
                    styles.balken,
                    {
                      width: `${(anzahl / meiste) * 100}%`,
                      backgroundColor: spitze.has(id)
                        ? farben.saeule.soziales
                        : farben.textGedaempft,
                    },
                  ]}
                />
              </View>
            </View>
            <Schrift art="ueberschrift">{anzahl}</Schrift>
          </View>
        );
      })}
      <Schrift testID="richtig-getippt">
        {richtig.length > 0
          ? t('werVonUns.richtigGetippt', { namen: richtig.join(', ') })
          : t('werVonUns.niemandRichtig')}
      </Schrift>
      {/* Chips pro Person; die Stimmen selbst bleiben geheim, nur Tipp und Einsatz stehen hier. */}
      {z.teilnehmer
        .filter((id) => (ergebnis.chips[id] ?? 0) !== 0)
        .map((id) => {
          const s = spielerMitId(spieler, id);
          const einsatz = ergebnis.einsaetze[id] ?? 0;
          return (
            <SpielerZeile
              key={`chips-${id}`}
              name={s.name}
              avatar={s.avatar}
              zusatz={einsatz > 0 ? t('werVonUns.einsatzGesetzt', { betrag: einsatz }) : undefined}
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
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  balkenSpalte: { flex: 1, gap: abstand.xs },
  spur: { height: 16, borderRadius: radius.klein, overflow: 'hidden' },
  balken: { height: '100%', borderRadius: radius.klein },
});
