import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { TIMER_MS } from '@/engine/timer';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand, radius } from '@/ui/tokens';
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
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { werVonUns, type WerVonUnsAktion, type WerVonUnsZustand } from '../logic';

type Props = RundenProps<WerVonUnsZustand, WerVonUnsAktion>;

/** Tipp mit Einsatz, bevor man selbst abstimmt (DECISIONS.md). */
type Tipp = { schluessel: string; tipp: SpielerId; einsatz: number };

/** Wer von uns …? (SPEC 6.11): Stimme und Tipp reihum verdeckt, Auflösung als Balken. */
export function WerVonUnsRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const [getippt, setGetippt] = useState<Tipp | null>(null);
  const schritt = werVonUns.schritt(z);
  const frage = z.fragen[z.index];
  const am = schritt.offen[0];
  if (!frage) return null;
  const oben = t('partie.frageVon', { nummer: z.index + 1, anzahl: z.fragen.length });

  if (z.schritt === 'abstimmen' && am) {
    const schluessel = `${z.index}-${am}`;
    const meinTipp = getippt?.schluessel === schluessel ? getippt : null;
    const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
    return (
      <Reihum
        key={`abstimmen-${schluessel}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        // Erst 30 s für Tipp und Einsatz, dann 20 s für die Stimme (SPEC 4.8, DECISIONS.md).
        timerMs={meinTipp ? TIMER_MS.abstimmen : TIMER_MS.wetten}
        timerSchluessel={meinTipp ? 'stimme' : 'tipp'}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <FrageKopf oben={oben} frage={frage.frage} kompakt />
        {meinTipp ? (
          <Stimme {...props} wer={am} tipp={meinTipp} />
        ) : (
          <SiegerwetteEingabe
            spieler={teilnehmer}
            chips={spielerMitId(spieler, am).chips}
            frage={t('werVonUns.tipp')}
            nameNoetig
            knopf={() => t('werVonUns.weiterZurStimme')}
            onAbgeben={(wette) => {
              if (wette.auf) setGetippt({ schluessel, tipp: wette.auf, einsatz: wette.einsatz });
            }}
          />
        )}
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

/** Die eigene Stimme, nach Tipp und Einsatz. */
function Stimme({
  zustand: z,
  spieler,
  senden,
  wer,
  tipp: { tipp, einsatz },
}: Props & { wer: SpielerId; tipp: Tipp }) {
  const { t } = useTranslation();
  const [stimme, setStimme] = useState<SpielerId | null>(null);
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  const name = spielerMitId(spieler, tipp).name;
  return (
    <View style={styles.block}>
      <Schrift gedaempft>
        {einsatz > 0
          ? t('siegerwette.deinTipp', { betrag: einsatz, name })
          : t('werVonUns.deinTippOhne', { name })}
      </Schrift>
      <Schrift art="textFett">{t('werVonUns.stimme')}</Schrift>
      <SpielerWahl
        spieler={teilnehmer}
        gewaehlt={stimme}
        onWahl={setStimme}
        beschriftung={t('werVonUns.stimme')}
        raster
        testID="stimme"
      />
      <Knopf
        titel={t('werVonUns.abgeben')}
        deaktiviert={stimme === null}
        onPress={() => {
          if (stimme) senden({ typ: 'abgabe', spieler: wer, stimme, tipp, einsatz });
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
