import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand, radius } from '@/ui/tokens';
import {
  FrageKopf,
  Reihum,
  type RundenProps,
  Spannung,
  SpielerWahl,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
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

function Abgabe({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const [stimme, setStimme] = useState<SpielerId | null>(null);
  const [tipp, setTipp] = useState<SpielerId | null>(null);
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  return (
    <View style={styles.block}>
      <Schrift art="textFett">{t('werVonUns.stimme')}</Schrift>
      <SpielerWahl
        spieler={teilnehmer}
        gewaehlt={stimme}
        onWahl={setStimme}
        beschriftung={t('werVonUns.stimme')}
        testID="stimme"
      />
      <Schrift art="textFett">{t('werVonUns.tipp')}</Schrift>
      <SpielerWahl
        spieler={teilnehmer}
        gewaehlt={tipp}
        onWahl={setTipp}
        beschriftung={t('werVonUns.tipp')}
        testID="tipp"
      />
      <Knopf
        titel={t('werVonUns.abgeben')}
        deaktiviert={stimme === null || tipp === null}
        onPress={() => {
          if (stimme && tipp) senden({ typ: 'abgabe', spieler: wer, stimme, tipp });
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
