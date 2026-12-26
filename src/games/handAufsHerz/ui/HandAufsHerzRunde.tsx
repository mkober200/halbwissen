import { BONUS } from '@/engine/scoring';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { frageText } from '@/content/pikant';
import { TIMER_MS } from '@/engine/timer';
import type { SpielerId } from '@/engine/typen';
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
  Block,
} from '@/partie/ui/gemeinsam';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Auswahl } from '@/ui/Auswahl';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand, kante, kraeftigerRand, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';
import { handAufsHerz, type HandAufsHerzAktion, type HandAufsHerzZustand } from '../logic';
import { Taste } from '@/ui/Taste';

type Props = RundenProps<HandAufsHerzZustand, HandAufsHerzAktion>;

/**
 * Ganz ehrlich (DECISIONS.md): ein geheimer Bildschirm pro Zug mit Ja oder Nein und der
 * Schätzung. Die Auflösung zeigt nur die Anzahl der Ja-Stimmen.
 */
export function HandAufsHerzRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const am = handAufsHerz.schritt(z).offen[0];
  const frage = z.fragen[z.index];
  if (!frage) return null;

  if (z.schritt === 'antworten' && am) {
    return (
      <Reihum
        key={`antworten-${z.index}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={TIMER_MS.wetten}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <FrageKopf frage={frageText(frage, t('partie.pikant'))} kompakt />
        <Zug {...props} wer={am} />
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

function Zug({ zustand: z, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const anzahl = z.teilnehmer.length;
  const [ja, setJa] = useState<boolean | null>(null);
  const [schaetzung, setSchaetzung] = useState(Math.ceil(anzahl / 2));

  // Ohne Wette (DECISIONS.md): nur Ja oder Nein, die Schätzung und ein Knopf.
  return (
    <Block>
      <View style={styles.spalte}>
        <Schrift art="textFett">{t('handAufsHerz.undDu')}</Schrift>
        <Auswahl<string>
          beschriftung={t('handAufsHerz.undDu')}
          wert={ja === null ? '' : ja ? 'ja' : 'nein'}
          onWahl={(wert) => setJa(wert === 'ja')}
          optionen={[
            { wert: 'ja', titel: t('handAufsHerz.ja') },
            { wert: 'nein', titel: t('handAufsHerz.nein') },
          ]}
          testID="hah-antwort"
        />
      </View>
      <View style={styles.spalte}>
        <Schrift art="textFett">{t('handAufsHerz.wieViele', { anzahl })}</Schrift>
        <Stepper wert={schaetzung} max={anzahl} onAendern={setSchaetzung} />
      </View>
      <Knopf
        titel={ja === null ? t('handAufsHerz.erstAntwort') : t('handAufsHerz.abgeben')}
        deaktiviert={ja === null}
        onPress={() => {
          if (ja !== null) senden({ typ: 'abgabe', spieler: wer, ja, schaetzung });
        }}
        testID="hah-abgeben"
      />
    </Block>
  );
}

/** Eine Zahl von 0 bis `max` mit zwei großen Knöpfen. */
function Stepper({
  wert,
  max,
  onAendern,
}: {
  wert: number;
  max: number;
  onAendern: (wert: number) => void;
}) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const knopf = (zeichen: string, neu: number, beschriftung: string, testID: string) => {
    const aus = neu < 0 || neu > max;
    return (
      <Taste
        accessibilityRole="button"
        accessibilityLabel={beschriftung}
        accessibilityState={{ disabled: aus }}
        disabled={aus}
        onPress={() => onAendern(neu)}
        testID={testID}
        style={[
          styles.stufe,
          { borderColor: kraeftigerRand[modus], backgroundColor: farben.flaeche },
          aus && styles.aus,
        ]}
      >
        <Schrift art="ueberschrift">{zeichen}</Schrift>
      </Taste>
    );
  };
  return (
    <View style={styles.stepper}>
      {knopf('−', wert - 1, t('handAufsHerz.weniger'), 'schaetzung-weniger')}
      <Schrift
        art="titel"
        style={styles.wert}
        accessibilityLabel={t('handAufsHerz.schaetzungBeschriftung', { zahl: wert })}
        testID="schaetzung-wert"
      >
        {wert}
      </Schrift>
      {knopf('+', wert + 1, t('handAufsHerz.mehr'), 'schaetzung-mehr')}
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const ergebnis = z.ergebnisse[z.ergebnisse.length - 1];
  if (!ergebnis) return null;
  // Gold und „Am genauesten“ nur, wenn es dafür auch Chips gibt: Unter 6 Spielern zählt nur ein
  // genauer Treffer, sonst sähe ±0 wie ein Gewinn aus (Vorschlag 15 des Prüfberichts).
  const besteMitChips = ergebnis.beste.filter((id) => (ergebnis.chips[id] ?? 0) > 0);
  const beste = besteMitChips.map((id) => spielerMitId(spieler, id).name);
  return (
    <Block testID="aufloesung">
      <ErgebnisKopf
        frage={frageText(ergebnis.frage, t('partie.pikant'))}
        wert={t('handAufsHerz.jaAnzahl', {
          count: ergebnis.jaAnzahl,
          gesamt: ergebnis.antworten,
        })}
        unten={
          ergebnis.antworten < BONUS.handAufsHerzAbAntworten
            ? t('handAufsHerz.zuWenige', { anzahl: BONUS.handAufsHerzAbAntworten })
            : beste.length > 0
              ? t('handAufsHerz.genauester', { namen: beste.join(', ') })
              : t('handAufsHerz.keinerGenau')
        }
        klein
        testID="ja-anzahl"
      />
      {/* Nur die Schätzungen, nie wer Ja gesagt hat (DECISIONS.md). */}
      <Zeilen>
        {Object.entries(ergebnis.schaetzungen).map(([id, zahl]) => {
          const s = spielerMitId(spieler, id);
          return (
            <SpielerZeile
              key={id}
              name={s.name}
              avatar={s.avatar}
              zusatz={
                zahl === null ? t('partie.keineEingabe') : t('handAufsHerz.schaetzte', { zahl })
              }
              hinten={<ChipDelta betrag={ergebnis.chips[id] ?? 0} spieler={id} />}
              hervorgehoben={besteMitChips.includes(id)}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}

const styles = StyleSheet.create({
  spalte: { gap: abstand.s },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.l,
  },
  stufe: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    borderRadius: radius.kachel - 4,
    borderWidth: 2.5,
    borderBottomWidth: 2.5 + kante.kachel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aus: { opacity: 0.35 },
  wert: { minWidth: 56, textAlign: 'center' },
});
