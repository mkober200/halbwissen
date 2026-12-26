import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { istGleichstand } from '@/engine/siegerwette';
import type { SpielerId } from '@/engine/typen';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';
import { mitEinheit } from '@/ui/zahlen';
import {
  ChipDelta,
  ErgebnisKopf,
  FrageKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  useKurzerBildschirm,
  WeiterKnopf,
  Zeilen,
  Block,
  useSehrEng,
  useWinzig,
  GutZuWissen,
} from '@/partie/ui/gemeinsam';
import { GleichstandHinweis, wettText } from '@/partie/ui/Gleichstand';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile, stimmungFuer } from '@/partie/ui/SpielerZeile';
import {
  schaetzWette,
  type SchaetzWetteAktion,
  type SchaetzWetteZustand,
  kannHierKlauen,
  klautHier,
  wettetGerade,
} from '../logic';
import { einheitHinweis, SchaetzEingabe } from './SchaetzEingabe';

type Props = RundenProps<SchaetzWetteZustand, SchaetzWetteAktion>;

/** Schätz & Wette: reihum geheim erst wetten, dann schätzen, danach die Auflösung. */
export function SchaetzWetteRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const kurz = useKurzerBildschirm();
  const schritt = schaetzWette.schritt(z);
  const frage = z.fragen[z.index];
  if (!frage) return null;
  const unten = einheitHinweis(t, frage.einheit);
  const am = schritt.offen[0];

  if (z.schritt === 'schaetzen' && am) {
    const wetten = wettetGerade(z, am);
    const eigene = z.wetten[am];
    return (
      // Ein geheimer Zug: erst die Wette, dann die Zahl, ohne erneute Weitergabe.
      <Reihum
        key={`schaetzen-${z.index}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        timerSchluessel={wetten ? 'wette' : 'zahl'}
        halbierbar={!wetten}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <FrageKopf
          frage={frage.frage}
          kompakt={wetten || kurz}
          unten={
            !wetten && eigene && eigene.einsatz > 0 && eigene.auf
              ? `${unten} · ${t('siegerwette.deinTipp', {
                  betrag: eigene.einsatz,
                  name: spielerMitId(spieler, eigene.auf).name,
                })}`
              : unten
          }
        />
        {wetten ? (
          <>
            {klautHier(z, am) ? (
              <Schrift art="klein" mittig testID="klaut-hier">
                {t('schaetzWette.klautHierOhneEingabe', {
                  name: spielerMitId(spieler, z.klauen?.[am] ?? '').name,
                })}
              </Schrift>
            ) : null}
            <SiegerwetteEingabe
              spieler={z.teilnehmer.map((id) => spielerMitId(spieler, id))}
              chips={spielerMitId(spieler, am).chips}
              frage={t('schaetzWette.wetteFrage')}
              onAbgeben={(wette) => senden({ typ: 'wette', spieler: am, ...wette })}
            />
          </>
        ) : (
          <>
            <KlauenHinweis {...props} am={am} />
            <SchaetzEingabe
              einheit={frage.einheit}
              onFertig={(wert) => senden({ typ: 'schaetzung', spieler: am, wert })}
            />
          </>
        )}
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

/**
 * Joker „Antwort klauen“: Der Dieb sucht sich eine der Fragen aus (DECISIONS.md „Schätz & Wette:
 * wieder 3 Fragen, Antwort klauen bei einer Frage“). Ohne Wahl klaut er bei der letzten.
 */
function KlauenHinweis({ zustand: z, spieler, senden, am }: Props & { am: SpielerId }) {
  const { t } = useTranslation();
  const opfer = z.klauen?.[am];
  if (!opfer) return null;
  const name = spielerMitId(spieler, opfer).name;
  if (kannHierKlauen(z, am))
    return (
      <Knopf
        titel={t('schaetzWette.hierKlauen', { name })}
        art="zweit"
        onPress={() => senden({ typ: 'hierKlauen', spieler: am })}
        testID="hier-klauen"
      />
    );
  // Bei der Frage, bei der er klaut, gibt er keine Schätzung ab: Der Hinweis steht bei der Wette.
  return null;
}

/** Richtige Zahl, Quelle, Zusatzfakt und wer was gewonnen hat (SPEC 6.1 Schritt 4). */
function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  // Sehr knapp: Die Quelle entfällt, damit alle Schätzungen auf den Bildschirm passen.
  const sehrEng = useSehrEng();
  // Kleinstes Handy mit Gleichstand: Der Wissenssatz steht hinter einem Knopf, damit „Weiter“
  // ganz im Bild ist.
  const winzig = useWinzig();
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
    <Block testID="aufloesung">
      <ErgebnisKopf
        frage={frage.frage}
        oben={t('schaetzWette.richtig')}
        wert={mitEinheit(frage.antwort, frage.einheit)}
        testID="richtige-zahl"
      />
      {frage.zusatzfakt || (frage.quelle && !sehrEng) ? (
        <View style={styles.antwort}>
          <GutZuWissen
            text={frage.zusatzfakt}
            hinterKnopf={winzig && istGleichstand(ergebnis.gewinner, ergebnis.geklaut)}
          />
          {frage.quelle && !sehrEng ? (
            <Schrift art="klein" gedaempft>
              {t('partie.quelle', { quelle: frage.quelle })}
            </Schrift>
          ) : null}
        </View>
      ) : null}
      <GleichstandHinweis vorn={ergebnis.gewinner} spieler={spieler} geklaut={ergebnis.geklaut} />
      {sehrEng ? null : <Schrift art="textFett">{t('schaetzWette.alleSchaetzungen')}</Schrift>}
      <Zeilen>
        {reihenfolge.map((id) => {
          const s = spielerMitId(spieler, id);
          const wert = ergebnis.schaetzungen[id];
          const wette = ergebnis.wetten[id];
          const teile = [
            typeof wert === 'number' ? mitEinheit(wert, frage.einheit) : t('partie.keineEingabe'),
          ];
          const opfer = ergebnis.geklaut?.[id];
          if (opfer) teile.push(t('joker.geklautVon', { name: spielerMitId(spieler, opfer).name }));
          const zuWette = wettText(t, spieler, wette, ergebnis.gewinner, ergebnis.geklaut);
          if (zuWette) teile.push(zuWette);
          return (
            <SpielerZeile
              key={id}
              name={s.name}
              avatar={s.avatar}
              zusatz={teile.join(' · ')}
              hervorgehoben={gewinner.has(id)}
              stimmung={stimmungFuer(ergebnis.chips[id])}
              hinten={<ChipDelta betrag={ergebnis.chips[id] ?? 0} spieler={id} />}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}

const styles = StyleSheet.create({
  antwort: { gap: abstand.xs },
});
