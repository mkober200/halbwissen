import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { TIMER_MS } from '@/engine/timer';
import type { SpielerId } from '@/engine/typen';
import {
  ChipDelta,
  FrageKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Auswahl } from '@/ui/Auswahl';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';
import { handAufsHerz, type HandAufsHerzAktion, type HandAufsHerzZustand } from '../logic';

type Props = RundenProps<HandAufsHerzZustand, HandAufsHerzAktion>;

/**
 * Hand aufs Herz (DECISIONS.md): ein geheimer Bildschirm pro Zug. Oben die Wette auf den
 * Genauesten, darunter Ja oder Nein und die Schätzung. Die Auflösung zeigt nur die Anzahl.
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
        <FrageKopf
          oben={t('partie.frageVon', { nummer: z.index + 1, anzahl: z.fragen.length })}
          frage={frage.frage}
          kompakt
        />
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

function Zug({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const anzahl = z.teilnehmer.length;
  const [ja, setJa] = useState<boolean | null>(null);
  const [schaetzung, setSchaetzung] = useState(Math.ceil(anzahl / 2));
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  const nameVon = (id: SpielerId | null) => (id ? spielerMitId(spieler, id).name : '');

  return (
    <SiegerwetteEingabe
      spieler={teilnehmer}
      chips={spielerMitId(spieler, wer).chips}
      frage={t('handAufsHerz.wetteFrage')}
      aufgabeFertig={ja !== null}
      aufgabeHinweis={t('handAufsHerz.erstAntwort')}
      knopf={(wette) =>
        wette.einsatz > 0 && wette.auf
          ? t('handAufsHerz.abgebenMit', { betrag: wette.einsatz, name: nameVon(wette.auf) })
          : t('handAufsHerz.abgebenOhne')
      }
      onAbgeben={(wette) => {
        if (ja !== null) senden({ typ: 'abgabe', spieler: wer, ja, schaetzung, wette });
      }}
    >
      {/* Antwort und Schätzung nebeneinander, damit der Zug ohne Scrollen passt. */}
      <View style={styles.aufgabe}>
        <View style={styles.spalte}>
          <Schrift art="textFett" numberOfLines={1}>
            {t('handAufsHerz.undDu')}
          </Schrift>
          <Auswahl<string>
            beschriftung={t('handAufsHerz.undDu')}
            kompakt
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
          <Schrift art="textFett" numberOfLines={1}>
            {t('handAufsHerz.wieViele')}
          </Schrift>
          <Stepper wert={schaetzung} max={anzahl} onAendern={setSchaetzung} />
        </View>
      </View>
    </SiegerwetteEingabe>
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
  const { farben } = useTheme();
  const knopf = (zeichen: string, neu: number, beschriftung: string, testID: string) => {
    const aus = neu < 0 || neu > max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={beschriftung}
        accessibilityState={{ disabled: aus }}
        disabled={aus}
        onPress={() => onAendern(neu)}
        testID={testID}
        style={[
          styles.stufe,
          { borderColor: farben.text, backgroundColor: farben.flaeche },
          aus && styles.aus,
        ]}
      >
        <Schrift art="ueberschrift">{zeichen}</Schrift>
      </Pressable>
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
  const beste = ergebnis.beste.map((id) => spielerMitId(spieler, id).name);
  return (
    <View style={styles.block} testID="aufloesung">
      <Schrift gedaempft>{ergebnis.frage.frage}</Schrift>
      <Schrift art="titel" accessibilityRole="header" testID="ja-anzahl">
        {t('handAufsHerz.jaAnzahl', { count: ergebnis.jaAnzahl, gesamt: ergebnis.antworten })}
      </Schrift>
      {beste.length > 0 ? (
        <Schrift art="textFett">
          {t('handAufsHerz.genauester', { namen: beste.join(', ') })}
        </Schrift>
      ) : null}
      {/* Nur die Schätzungen, nie wer Ja gesagt hat (DECISIONS.md). */}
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
            hinten={<ChipDelta betrag={ergebnis.chips[id] ?? 0} />}
            hervorgehoben={ergebnis.beste.includes(id)}
          />
        );
      })}
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  aufgabe: { flexDirection: 'row', gap: abstand.m },
  spalte: { flex: 1, gap: abstand.xs },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stufe: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    borderRadius: radius.klein,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aus: { opacity: 0.35 },
  wert: { minWidth: 40, textAlign: 'center' },
});
