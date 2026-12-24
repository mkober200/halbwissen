import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useAbgabeBeiZeitende } from '@/partie/ui/Zeitende';
import { StyleSheet, View } from 'react-native';

import { WETT_VORWAHL } from '@/engine/scoring';
import { TIMER_MS } from '@/engine/timer';
import type { SpielerId } from '@/engine/typen';
import {
  ChipDelta,
  ErgebnisKopf,
  FrageKopf,
  Merkzettel,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
  Zeilen,
  Block,
} from '@/partie/ui/gemeinsam';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { WettEinsatz } from '@/partie/ui/WettEinsatz';
import { Auswahl } from '@/ui/Auswahl';
import { Knopf } from '@/ui/Knopf';
import { useBandFarbe } from '@/ui/Kopfband';
import { Schrift } from '@/ui/Schrift';
import { abstand, kante, radius, textAufFlaeche } from '@/ui/tokens';
import { glaubstDuMir, type GlaubstDuMirAktion, type GlaubstDuMirZustand } from '../logic';

type Props = RundenProps<GlaubstDuMirZustand, GlaubstDuMirAktion>;

/**
 * Glaubst du mir? (DECISIONS.md): Der Sprecher entscheidet geheim, was er sagt, und bekommt
 * dann den Satz zum Vorlesen. Die anderen hören ihn nur und tippen reihum „Glaub ich“ oder
 * „Glaub ich nicht“ und ihren Einsatz ein.
 */
export function GlaubstDuMirRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const runde = z.runden[z.index];
  const am = glaubstDuMir.schritt(z).offen[0];
  // Was der Sprecher gewählt hat, solange er vorliest (pro Sprecher). Zum Vorlesen startet der
  // Timer neu mit voller Zeit (Wunsch des Nutzers); läuft er ab, gilt die gewählte Aussage.
  const [vorlesen, setVorlesen] = useState<{ index: number; stimmt: boolean } | null>(null);
  if (!runde) return null;
  const sprecher = spielerMitId(spieler, runde.sprecher);

  if (z.schritt === 'sprechen' && am) {
    return (
      <Reihum
        key={`sprechen-${z.index}`}
        spieler={sprecher}
        geheim
        timerMs={TIMER_MS.sprecher}
        timerSchluessel={vorlesen?.index === z.index ? 'vorlesen' : 'sprechen'}
        pausiert={pausiert}
        onZeitAbgelaufen={() => {
          if (vorlesen?.index === z.index) {
            setVorlesen(null);
            senden({ typ: 'aussage', spieler: am, stimmt: vorlesen.stimmt });
          } else senden({ typ: 'zeitAbgelaufen', spieler: am });
        }}
      >
        {vorlesen?.index === z.index ? (
          <Vorlesen
            {...props}
            stimmt={vorlesen.stimmt}
            onFertig={() => {
              setVorlesen(null);
              senden({ typ: 'aussage', spieler: am, stimmt: vorlesen.stimmt });
            }}
          />
        ) : (
          <Sprechen {...props} onWahl={(stimmt) => setVorlesen({ index: z.index, stimmt })} />
        )}
      </Reihum>
    );
  }
  if (z.schritt === 'wetten' && am) {
    return (
      <Reihum
        key={`wetten-${z.index}-${am}`}
        spieler={spielerMitId(spieler, am)}
        // Erst die Weitergabe: Die Uhr läuft erst, wenn der Nächste das Handy hat (Android-Test).
        geheim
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
function Sprechen({ zustand: z, onWahl }: Props & { onWahl: (stimmt: boolean) => void }) {
  const { t } = useTranslation();
  const runde = z.runden[z.index];
  if (!runde) return null;
  const { behauptung } = runde;
  return (
    <Block>
      <FrageKopf frage={behauptung.behauptung} kompakt />
      <Merkzettel
        art={behauptung.wahr ? 'richtig' : 'falsch'}
        titel={behauptung.wahr ? t('glaubstDuMir.loesungWahr') : t('glaubstDuMir.loesungUnsinn')}
        text={behauptung.erklaerung}
        klein={t('glaubstDuMir.nurDu')}
        testID="loesung"
      />
      <Schrift art="textFett">{t('glaubstDuMir.wasSagst')}</Schrift>
      <View style={styles.zeile}>
        <Knopf
          titel={t('glaubstDuMir.sagStimmt')}
          onPress={() => onWahl(true)}
          style={styles.flex}
          testID="sage-stimmt"
        />
        <Knopf
          titel={t('glaubstDuMir.sagUnsinn')}
          onPress={() => onWahl(false)}
          style={styles.flex}
          testID="sage-unsinn"
        />
      </View>
    </Block>
  );
}

/** Die Behauptung mit Satzzeichen am Ende, damit der fertige Satz flüssig weitergeht. */
export function mitPunkt(satz: string): string {
  const s = satz.trim();
  return /[.!?…“"]$/.test(s) ? s : `${s}.`;
}

/** Nur der Sprecher: ein fertiger Satz zum Vorlesen, mit seiner Antwort am Ende. */
function Vorlesen({
  zustand: z,
  stimmt,
  onFertig,
}: Props & { stimmt: boolean; onFertig: () => void }) {
  const { t } = useTranslation();
  const band = useBandFarbe();
  const runde = z.runden[z.index];
  // Läuft die Zeit beim Vorlesen ab, gilt, was der Sprecher gewählt hat (auch in der Lobby, wo die
  // Uhr beim Host läuft): Er hat es ja schon laut gesagt.
  useAbgabeBeiZeitende(() => {
    onFertig();
    return true;
  });
  if (!runde) return null;
  return (
    <Block testID="vorlesen">
      <Schrift art="etikett" gedaempft>
        {t('glaubstDuMir.liesVor')}
      </Schrift>
      {/* Ein fertiger Satz zum Vorlesen, je nach Wahl mit „stimmt“ oder „Unsinn“ am Ende. */}
      <View style={[styles.sag, { backgroundColor: band.basis, borderColor: band.kante }]}>
        <Schrift art="ueberschrift" farbe={textAufFlaeche} testID="vorlesen-antwort">
          {runde.behauptung.dass
            ? t(stimmt ? 'glaubstDuMir.satzDassStimmt' : 'glaubstDuMir.satzDassUnsinn', {
                dass: mitPunkt(runde.behauptung.dass),
              })
            : t(stimmt ? 'glaubstDuMir.satzGanzStimmt' : 'glaubstDuMir.satzGanzUnsinn', {
                behauptung: mitPunkt(runde.behauptung.behauptung),
              })}
        </Schrift>
      </View>
      <Knopf titel={t('glaubstDuMir.vorgelesen')} onPress={onFertig} testID="vorgelesen" />
    </Block>
  );
}

/** Nur „Glaub ich“ oder „Glaub ich nicht“ und der Einsatz; den Satz hat man nur gehört. */
function Wette({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const [glaube, setGlaube] = useState<boolean | null>(null);
  const [einsatz, setEinsatz] = useState(0);
  const runde = z.runden[z.index];
  if (!runde) return null;
  const sprecher = spielerMitId(spieler, runde.sprecher);
  const chips = spielerMitId(spieler, wer).chips;
  const wahl =
    glaube === null ? '' : glaube ? t('glaubstDuMir.glaubIch') : t('glaubstDuMir.glaubIchNicht');
  return (
    <Block>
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
    </Block>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const ergebnis = z.ergebnisse[z.ergebnisse.length - 1];
  if (!ergebnis) return null;
  const sprecher = spielerMitId(spieler, ergebnis.sprecher);
  const ehrlich = ergebnis.aussage === ergebnis.behauptung.wahr;
  const wahr = ergebnis.behauptung.wahr;
  // Nichts gewählt: Der Durchgang fällt weg (DECISIONS.md „Entscheidungen nach dem Lobby-Test“).
  const nichts = ergebnis.aussage === null;
  return (
    <Block testID="aufloesung">
      <ErgebnisKopf
        frage={ergebnis.behauptung.behauptung}
        wert={wahr ? t('glaubstDuMir.loesungWahr') : t('glaubstDuMir.loesungUnsinn')}
        unten={
          nichts
            ? t('glaubstDuMir.nichtsGesagt', { name: sprecher.name })
            : ehrlich
              ? t('glaubstDuMir.ehrlich', { name: sprecher.name })
              : t('glaubstDuMir.gelogen', { name: sprecher.name })
        }
        klein
      />
      <Schrift gedaempft>{ergebnis.behauptung.erklaerung}</Schrift>
      <Zeilen>
        <SpielerZeile
          name={sprecher.name}
          avatar={sprecher.avatar}
          zusatz={
            nichts
              ? t('glaubstDuMir.faelltWeg')
              : ergebnis.reingelegt.length > 0
                ? t('glaubstDuMir.reingelegt', {
                    name: sprecher.name,
                    count: ergebnis.reingelegt.length,
                  })
                : t('glaubstDuMir.niemandReingelegt', { name: sprecher.name })
          }
          hinten={
            <ChipDelta
              betrag={ergebnis.chips[ergebnis.sprecher] ?? 0}
              spieler={ergebnis.sprecher}
            />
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
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}

const styles = StyleSheet.create({
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  flex: { flex: 1 },
  sag: {
    alignSelf: 'stretch',
    paddingVertical: abstand.s,
    paddingHorizontal: abstand.m,
    borderRadius: radius.kachel,
    borderBottomWidth: kante.kachel,
  },
});
