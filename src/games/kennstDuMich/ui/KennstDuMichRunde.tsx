import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { WETT_VORWAHL } from '@/engine/scoring';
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
} from '@/partie/ui/gemeinsam';
import { RueckmeldungZeile, useRueckmeldung } from '@/partie/ui/Rueckmeldung';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { WettEinsatz } from '@/partie/ui/WettEinsatz';
import { Auswahl } from '@/ui/Auswahl';
import { Avatar } from '@/ui/Avatar';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand } from '@/ui/tokens';
import { kennstDuMich, type KennstDuMichAktion, type KennstDuMichZustand } from '../logic';

type Props = RundenProps<KennstDuMichZustand, KennstDuMichAktion>;

/**
 * Kennst du mich? (DECISIONS.md): Die Person im Mittelpunkt wählt geheim, dann tippt jeder
 * andere geheim auf einem Bildschirm, was sie gewählt hat, und setzt Chips darauf.
 */
export function KennstDuMichRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const runde = z.runden[z.index];
  const am = kennstDuMich.schritt(z).offen[0];
  // Nach dem Tipp kurz die richtige Antwort grün, dann wird abgegeben (DECISIONS.md).
  const rueckmeldung = useRueckmeldung();
  if (!runde) return null;
  const oben = t('kennstDuMich.rundeVon', { nummer: z.index + 1, anzahl: z.runden.length });

  if (z.schritt === 'waehlen' && am) {
    return (
      <Reihum
        key={`waehlen-${z.index}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={TIMER_MS.mittelpunkt}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Waehlen {...props} wer={am} oben={oben} />
      </Reihum>
    );
  }
  if (z.schritt === 'tippen' && am) {
    return (
      <Reihum
        key={`tippen-${z.index}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={TIMER_MS.wetten}
        pausiert={pausiert || rueckmeldung.aktiv}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Tippen
          {...props}
          wer={am}
          gewaehlt={rueckmeldung.fuer(`${z.index}-${am}`)}
          onTipp={(wahl, einsatz) =>
            rueckmeldung.tippe(`${z.index}-${am}`, wahl, () =>
              senden({ typ: 'tipp', spieler: am, wahl, einsatz }),
            )
          }
        />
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

/** Nur die Person im Mittelpunkt: ein Tipp auf die eigene Antwort. */
function Waehlen({ zustand: z, senden, wer, oben }: Props & { wer: SpielerId; oben: string }) {
  const { t } = useTranslation();
  const runde = z.runden[z.index];
  if (!runde) return null;
  const lang = runde.frage.optionen.some((option) => option.length > OPTION_LANG);
  return (
    <View style={styles.block}>
      <FrageKopf oben={oben} frage={runde.frage.frage} />
      <Schrift gedaempft>{t('kennstDuMich.nurDu')}</Schrift>
      {/* Lange Antworten untereinander, damit kein Wort umbricht. */}
      <View style={lang ? styles.spalte : styles.zeile}>
        {runde.frage.optionen.map((option, i) => (
          <Knopf
            key={i}
            titel={option}
            onPress={() => senden({ typ: 'antwort', spieler: wer, wahl: i })}
            style={lang ? undefined : styles.flex}
            testID={`kdm-wahl-${i}`}
          />
        ))}
      </View>
    </View>
  );
}

/** Ein Bildschirm pro Zug: Antwort antippen, Einsatz wählen, ein Knopf. */
function Tippen({
  zustand: z,
  spieler,
  wer,
  gewaehlt: getippt,
  onTipp,
}: Props & {
  wer: SpielerId;
  /** Abgegebener Tipp, solange die Rückmeldung steht. */
  gewaehlt: number | null;
  onTipp: (wahl: number, einsatz: number) => void;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const [wahl, setWahl] = useState<number | null>(null);
  const [einsatz, setEinsatz] = useState(0);
  const runde = z.runden[z.index];
  if (!runde) return null;
  const person = spielerMitId(spieler, runde.person);
  const chips = spielerMitId(spieler, wer).chips;
  const frageText = t('kennstDuMich.wasHat', { name: person.name });
  const gewaehlt = wahl === null ? '' : runde.frage.optionen[wahl];
  if (getippt !== null && z.antwort !== null) {
    // Rückmeldung: Was die Person wirklich gewählt hat, grün; ein falscher Tipp rot.
    const richtig = getippt === z.antwort;
    return (
      <View style={styles.block} testID="kdm-rueckmeldung">
        <Schrift gedaempft numberOfLines={3}>
          {runde.frage.frage}
        </Schrift>
        <RueckmeldungZeile richtig={richtig} />
        <Schrift art="ueberschrift" farbe={farben.richtig}>
          {t('rueckmeldung.gewaehlt', {
            name: person.name,
            antwort: runde.frage.optionen[z.antwort] ?? '',
          })}
        </Schrift>
        {richtig ? null : (
          <Schrift farbe={farben.falsch}>
            {`${t('rueckmeldung.deinTipp')}: ${runde.frage.optionen[getippt] ?? ''}`}
          </Schrift>
        )}
      </View>
    );
  }
  return (
    <View style={styles.block}>
      <FrageKopf frage={runde.frage.frage} kompakt />
      <View style={styles.zeile}>
        <Avatar wahl={person.avatar} groesse={40} />
        <Schrift art="ueberschrift" style={styles.flex}>
          {frageText}
        </Schrift>
      </View>
      <Auswahl<string>
        beschriftung={frageText}
        wert={wahl === null ? '' : String(wahl)}
        onWahl={(wert) => {
          if (wahl === null && einsatz === 0) setEinsatz(Math.min(WETT_VORWAHL, chips));
          setWahl(Number(wert));
        }}
        optionen={runde.frage.optionen.map((option, i) => ({ wert: String(i), titel: option }))}
        testID="kdm-tipp"
      />
      <WettEinsatz
        titel={t('kennstDuMich.wieViel')}
        chips={chips}
        wert={einsatz}
        onAendern={setEinsatz}
        testID="kdm-einsatz"
      />
      <Knopf
        titel={
          wahl === null
            ? t('kennstDuMich.erstWahl')
            : einsatz > 0
              ? t('kennstDuMich.tippMit', { wahl: gewaehlt, betrag: einsatz })
              : t('kennstDuMich.tippOhne', { wahl: gewaehlt })
        }
        deaktiviert={wahl === null}
        onPress={() => {
          if (wahl !== null) onTipp(wahl, einsatz);
        }}
        testID="kdm-abgeben"
      />
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const e = z.ergebnisse[z.ergebnisse.length - 1];
  if (!e) return null;
  const person = spielerMitId(spieler, e.person);
  const antwort = e.frage.optionen[e.wahl] ?? '';
  return (
    <View style={styles.block} testID="aufloesung">
      <ErgebnisKopf
        frage={e.frage.frage}
        oben={t('kennstDuMich.hatGewaehlt', { name: person.name })}
        wert={antwort}
        klein
      />
      <Zeilen>
        <SpielerZeile
          name={person.name}
          avatar={person.avatar}
          zusatz={
            e.erkannt.length > 0
              ? t('kennstDuMich.erkannt', { count: e.erkannt.length, name: person.name })
              : t('kennstDuMich.niemandErkannt', { name: person.name })
          }
          hinten={<ChipDelta betrag={e.chips[e.person] ?? 0} spieler={e.person} />}
          hervorgehoben
        />
        {Object.entries(e.tipps).map(([id, tipp]) => {
          const s = spielerMitId(spieler, id);
          const zusatz = tipp
            ? `${e.frage.optionen[tipp.wahl] ?? ''}${
                tipp.einsatz > 0
                  ? `, ${t('werVonUns.einsatzGesetzt', { betrag: tipp.einsatz })}`
                  : ''
              }`
            : t('partie.keineEingabe');
          return (
            <SpielerZeile
              key={id}
              name={s.name}
              avatar={s.avatar}
              zusatz={zusatz}
              hinten={<ChipDelta betrag={e.chips[id] ?? 0} spieler={id} />}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

/** Ab so vielen Zeichen stehen die zwei Antworten untereinander. */
const OPTION_LANG = 12;

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  spalte: { gap: abstand.s },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  flex: { flex: 1 },
});
