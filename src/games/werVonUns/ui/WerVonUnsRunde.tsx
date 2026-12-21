import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { frageText } from '@/content/pikant';
import type { SpielerId } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { TIMER_MS } from '@/engine/timer';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { useBandFarbe } from '@/ui/Kopfband';
import { abstand, kraeftigerRand, radius } from '@/ui/tokens';
import {
  ChipDelta,
  ErgebnisKopf,
  FrageKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
  Zeilen,
} from '@/partie/ui/gemeinsam';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { GleichstandHinweis } from '@/partie/ui/Gleichstand';
import { istGleichstand } from '@/engine/siegerwette';
import { alleGleichViele, werVonUns, type WerVonUnsAktion, type WerVonUnsZustand } from '../logic';
import { useFenster } from '@/ui/fenster';

type Props = RundenProps<WerVonUnsZustand, WerVonUnsAktion>;

/**
 * Wer von uns …? (SPEC 6.11, DECISIONS.md): Ein Bildschirm pro Zug. Der angetippte Name ist
 * Stimme und Tipp zugleich, darunter der Einsatz. Auflösung als Balken.
 */
export function WerVonUnsRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const schritt = werVonUns.schritt(z);
  const frage = z.fragen[z.index];
  const am = schritt.offen[0];
  if (!frage) return null;
  const oben = t('partie.frageVon', { nummer: z.index + 1, anzahl: z.fragen.length });

  if (z.schritt === 'abstimmen' && am) {
    const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
    const nameVon = (id: SpielerId | null) => (id ? spielerMitId(spieler, id).name : '');
    return (
      <Reihum
        key={`abstimmen-${z.index}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={TIMER_MS.wetten}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <FrageKopf oben={oben} frage={frageText(frage, t('partie.pikant'))} kompakt />
        <SiegerwetteEingabe
          spieler={teilnehmer}
          chips={spielerMitId(spieler, am).chips}
          frage={t('werVonUns.stimme')}
          einsatzFrage={t('werVonUns.einsatzFrage')}
          nameNoetig
          knopf={(wette) =>
            // Ohne gewählten Namen steht kein halber Satz auf dem Knopf.
            !wette.auf
              ? t('werVonUns.erstStimme')
              : wette.einsatz > 0
                ? t('werVonUns.abgebenMit', { name: nameVon(wette.auf), betrag: wette.einsatz })
                : t('werVonUns.abgebenOhne', { name: nameVon(wette.auf) })
          }
          onAbgeben={(wette) => {
            if (wette.auf)
              senden({ typ: 'abgabe', spieler: am, stimme: wette.auf, einsatz: wette.einsatz });
          }}
        />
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

/** Stimmen pro Person als Balken. Wer für wen gestimmt hat, steht nirgends (SPEC 6.11). */
function Balken({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const band = useBandFarbe();
  // Auf normal hohen Handys enger, damit Balken und Chips ohne Scrollen passen.
  const eng = useFenster().height < 900;
  const ergebnis = z.ergebnisse[z.ergebnisse.length - 1];
  if (!ergebnis) return null;
  const meiste = Math.max(1, ...Object.values(ergebnis.stimmenProPerson));
  const reihenfolge = Object.entries(ergebnis.stimmenProPerson).sort((a, b) => b[1] - a[1]);
  const spitze = new Set(ergebnis.spitze);
  const richtig = ergebnis.richtigGetippt.map((id) => spielerMitId(spieler, id).name);
  const gleichstand = istGleichstand(ergebnis.spitze);
  const alleGleich = alleGleichViele(ergebnis.stimmenProPerson);

  return (
    <View style={[styles.block, eng && styles.blockEng]} testID="aufloesung">
      <ErgebnisKopf
        frage={frageText(ergebnis.frage, t('partie.pikant'))}
        oben={t('werVonUns.meisteStimmen')}
        wert={ergebnis.spitze.map((id) => spielerMitId(spieler, id).name).join(', ')}
        klein
      />
      <View style={styles.balkenListe}>
        {reihenfolge.map(([id, anzahl]) => {
          const s = spielerMitId(spieler, id);
          return (
            <View
              key={id}
              style={styles.zeile}
              accessible
              accessibilityLabel={t('werVonUns.stimmenBeschriftung', {
                name: s.name,
                count: anzahl,
              })}
            >
              <Avatar
                wahl={s.avatar}
                groesse={eng ? 28 : 36}
                stimmung={spitze.has(id) && !gleichstand ? 'froh' : 'normal'}
              />
              <View style={styles.balkenSpalte}>
                <Schrift art="textFett" numberOfLines={1}>
                  {s.name}
                </Schrift>
                <View
                  style={[
                    styles.spur,
                    eng && styles.spurEng,
                    { backgroundColor: farben.flaeche, borderColor: kraeftigerRand[modus] },
                  ]}
                >
                  <View
                    style={[
                      styles.balken,
                      {
                        width: `${(anzahl / meiste) * 100}%`,
                        backgroundColor: spitze.has(id) ? band.basis : farben.textGedaempft,
                      },
                    ]}
                  />
                </View>
              </View>
              <Schrift art="ueberschrift">{anzahl}</Schrift>
            </View>
          );
        })}
      </View>
      {alleGleich ? (
        <Schrift art="textFett" testID="gleichstand">
          {t('werVonUns.alleGleich')}
        </Schrift>
      ) : gleichstand ? (
        <GleichstandHinweis vorn={ergebnis.spitze} spieler={spieler} ohneBonus />
      ) : (
        <Schrift testID="richtig-getippt">
          {richtig.length > 0
            ? t('werVonUns.richtigGetippt', { namen: richtig.join(', ') })
            : t('werVonUns.niemandRichtig')}
        </Schrift>
      )}
      {/* Chips pro Person; die Stimmen selbst bleiben geheim, nur Tipp und Einsatz stehen hier.
          Bei Gleichstand stehen auch die da, die ihren Einsatz zurückbekommen. */}
      <Zeilen>
        {z.teilnehmer
          .filter(
            (id) =>
              (ergebnis.chips[id] ?? 0) !== 0 || (gleichstand && (ergebnis.einsaetze[id] ?? 0) > 0),
          )
          .map((id) => {
            const s = spielerMitId(spieler, id);
            const einsatz = ergebnis.einsaetze[id] ?? 0;
            const zurueck = gleichstand && einsatz > 0 && (ergebnis.chips[id] ?? 0) === 0;
            return (
              <SpielerZeile
                key={`chips-${id}`}
                name={s.name}
                avatar={s.avatar}
                zusatz={
                  einsatz > 0
                    ? t(zurueck ? 'werVonUns.einsatzZurueck' : 'werVonUns.einsatzGesetzt', {
                        betrag: einsatz,
                      })
                    : undefined
                }
                hinten={<ChipDelta betrag={ergebnis.chips[id] ?? 0} spieler={id} />}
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
  blockEng: { gap: 6 },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  balkenSpalte: { flex: 1, gap: 2 },
  balkenListe: { gap: 3 },
  spur: { height: 18, borderRadius: radius.klein, borderWidth: 2, overflow: 'hidden' },
  spurEng: { height: 10 },
  balken: { height: '100%' },
});
