import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { frageText } from '@/content/pikant';
import type { SpielerId } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { TIMER_MS } from '@/engine/timer';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { useBandFarbe } from '@/ui/Kopfband';
import { abstand, kraeftigerRand, radius, schriftfamilie } from '@/ui/tokens';
import { ZWEI_SPALTEN_AB } from '@/partie/ui/zweiSpalten';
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
  useSehrEng,
} from '@/partie/ui/gemeinsam';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { GleichstandHinweis } from '@/partie/ui/Gleichstand';
import { istGleichstand } from '@/engine/siegerwette';
import { alleGleichViele, werVonUns, type WerVonUnsAktion, type WerVonUnsZustand } from '../logic';
import { KURZ_UNTER } from '@/ui/enge';
import { useFenster, useNutzhoehe } from '@/ui/fenster';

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
        <FrageKopf frage={frageText(frage, t('partie.pikant'))} kompakt />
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

/** Auf kleinen Handys stehen die Balken schon ab so vielen Spielern in zwei Spalten, wenn es sonst nicht passt. */
const ZWEI_SPALTEN_KLEIN_AB = 5;

/** Stimmen pro Person als Balken. Wer für wen gestimmt hat, steht nirgends (SPEC 6.11). */
function Balken({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const band = useBandFarbe();
  // Auf normal hohen Handys enger, damit Balken und Chips ohne Scrollen passen.
  const eng = useFenster().height < 900;
  // Passt es trotzdem nicht, werden die Balken noch flacher (DECISIONS.md „Kein Scrollen:
  // Bildschirme passen sich an“). Ab 8 Spielern stehen sie wie die Chips in zwei Spalten.
  const sehrEng = useSehrEng();
  const kleinesHandy = useNutzhoehe() < KURZ_UNTER;
  const ergebnis = z.ergebnisse[z.ergebnisse.length - 1];
  if (!ergebnis) return null;
  const meiste = Math.max(1, ...Object.values(ergebnis.stimmenProPerson));
  const reihenfolge = Object.entries(ergebnis.stimmenProPerson).sort((a, b) => b[1] - a[1]);
  const spitze = new Set(ergebnis.spitze);
  const richtig = ergebnis.richtigGetippt.map((id) => spielerMitId(spieler, id).name);
  const gleichstand = istGleichstand(ergebnis.spitze);
  const alleGleich = alleGleichViele(ergebnis.stimmenProPerson);
  const ohneStimme = (ergebnis.ohneStimme ?? []).map((id) => spielerMitId(spieler, id).name);
  // Auf kleinen Handys reicht der Platz sonst schon ab fünf Spielern nicht.
  const zweiSpalten =
    reihenfolge.length >= ZWEI_SPALTEN_AB ||
    (sehrEng && kleinesHandy && reihenfolge.length >= ZWEI_SPALTEN_KLEIN_AB);
  // Sehr knapp in einer Spalte: Name, Balken und Zahl stehen in einer Zeile.
  const einzeilig = sehrEng && !zweiSpalten;
  const halb = Math.ceil(reihenfolge.length / 2);

  return (
    <View
      style={[styles.block, eng && styles.blockEng, sehrEng && styles.blockSehrEng]}
      testID="aufloesung"
    >
      <ErgebnisKopf
        frage={frageText(ergebnis.frage, t('partie.pikant'))}
        oben={t('werVonUns.meisteStimmen')}
        wert={ergebnis.spitze.map((id) => spielerMitId(spieler, id).name).join(', ')}
        klein
      />
      <View style={zweiSpalten ? styles.spalten : styles.balkenListe}>
        {(zweiSpalten ? [reihenfolge.slice(0, halb), reihenfolge.slice(halb)] : [reihenfolge]).map(
          (teil, spalte) => (
            <View key={spalte} style={[styles.balkenListe, zweiSpalten && styles.spalte]}>
              {teil.map(([id, anzahl]) => {
                const s = spielerMitId(spieler, id);
                return (
                  <View
                    key={id}
                    style={[styles.zeile, (zweiSpalten || sehrEng) && styles.zeileEng]}
                    accessible
                    accessibilityLabel={t('werVonUns.stimmenBeschriftung', {
                      name: s.name,
                      count: anzahl,
                    })}
                    testID={`balken-${id}`}
                  >
                    <Avatar
                      wahl={s.avatar}
                      groesse={sehrEng ? 22 : eng ? 28 : 36}
                      stimmung={spitze.has(id) && !gleichstand ? 'froh' : 'normal'}
                    />
                    <View
                      style={[
                        styles.balkenSpalte,
                        sehrEng && styles.balkenSpalteEng,
                        einzeilig && styles.balkenSpalteEinzeilig,
                      ]}
                    >
                      <Schrift
                        art={sehrEng ? 'klein' : 'textFett'}
                        numberOfLines={1}
                        style={[sehrEng && styles.fett, einzeilig && styles.nameEinzeilig]}
                      >
                        {s.name}
                      </Schrift>
                      <View
                        style={[
                          styles.spur,
                          eng && styles.spurEng,
                          sehrEng && styles.spurSehrEng,
                          einzeilig && styles.spurEinzeilig,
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
                    <Schrift art={sehrEng ? 'textFett' : 'ueberschrift'}>{anzahl}</Schrift>
                  </View>
                );
              })}
            </View>
          ),
        )}
      </View>
      {alleGleich ? (
        <Schrift art="textFett" testID="gleichstand">
          {t('werVonUns.alleGleich')}
        </Schrift>
      ) : gleichstand ? (
        <GleichstandHinweis vorn={ergebnis.spitze} spieler={spieler} ohneBonus />
      ) : sehrEng && kleinesHandy && zweiSpalten && richtig.length > 0 ? null : (
        // Kleines Handy, große Runde: Wer richtig getippt hat, zeigen die Chips darunter.
        <Schrift
          art={sehrEng ? 'klein' : 'text'}
          numberOfLines={sehrEng ? 1 : undefined}
          testID="richtig-getippt"
        >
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
      {ohneStimme.length > 0 ? (
        <Schrift art="klein" gedaempft numberOfLines={2} testID="ohne-stimme">
          {t('werVonUns.ohneStimme', { namen: ohneStimme.join(', ') })}
        </Schrift>
      ) : null}
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  blockEng: { gap: 6 },
  blockSehrEng: { gap: abstand.xs },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  zeileEng: { gap: abstand.s },
  balkenSpalte: { flex: 1, gap: 2 },
  balkenSpalteEng: { gap: 0 },
  balkenSpalteEinzeilig: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  nameEinzeilig: { width: 84 },
  spurEinzeilig: { flex: 1, height: 10 },
  balkenListe: { gap: 3 },
  spalten: { flexDirection: 'row', gap: abstand.m },
  spalte: { flex: 1 },
  fett: { fontFamily: schriftfamilie.textFett },
  spur: { height: 18, borderRadius: radius.klein, borderWidth: 2, overflow: 'hidden' },
  spurEng: { height: 10 },
  spurSehrEng: { height: 8 },
  balken: { height: '100%' },
});
