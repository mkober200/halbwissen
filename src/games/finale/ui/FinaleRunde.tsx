import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { TIMER_MS } from '@/engine/timer';
import type { SpielerId } from '@/engine/typen';
import { ChipAnzeige } from '@/ui/ChipAnzeige';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';
import {
  ChipDelta,
  FrageKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { AntwortOption, RueckmeldungZeile, useRueckmeldung } from '@/partie/ui/Rueckmeldung';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import {
  finale,
  type FinaleAktion,
  type FinaleZustand,
  schnellEinsatz,
  teilschritt,
} from '../logic';
import { EinsatzRegler } from '@/ui/EinsatzRegler';

type Props = RundenProps<FinaleZustand, FinaleAktion>;

const BUCHSTABEN = ['A', 'B', 'C', 'D'] as const;

/** Finale „Alles auf eine Karte“ (SPEC 7). */
export function FinaleRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const am = finale.schritt(z).offen[0];
  // Nach dem Tipp kurz die richtige Antwort grün, dann wird abgegeben (DECISIONS.md).
  const rueckmeldung = useRueckmeldung();

  if (z.schritt === 'thema') {
    return (
      <View style={styles.block} testID="finale-thema">
        <Schrift art="etikett" gedaempft>
          {t('finale.themaTitel')}
        </Schrift>
        <Schrift art="logo">{z.frage?.thema}</Schrift>
        <Schrift>{t('finale.themaText')}</Schrift>
        <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
      </View>
    );
  }

  if (z.schritt === 'eingabe' && am) {
    const teil = teilschritt(z, am);
    return (
      <Reihum
        key={`finale-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={teil === 'einsatz' ? TIMER_MS.finaleEinsatz : TIMER_MS.finaleAntwort}
        timerSchluessel={teil ?? undefined}
        pausiert={pausiert || rueckmeldung.aktiv}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        {teil === 'einsatz' ? (
          <Einsatz key="einsatz" {...props} wer={am} />
        ) : (
          <Antwort
            key="antwort"
            {...props}
            wer={am}
            gewaehlt={rueckmeldung.fuer(am)}
            onTipp={(option) =>
              rueckmeldung.tippe(am, option, () => senden({ typ: 'antwort', spieler: am, option }))
            }
          />
        )}
      </Reihum>
    );
  }

  if (z.schritt === 'aufdecken') {
    return (
      <Spannung>
        <Aufdecken {...props} />
      </Spannung>
    );
  }
  return null;
}

function Einsatz({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const chips = spielerMitId(spieler, wer).chips;
  const [betrag, setBetrag] = useState(0);
  return (
    <View style={styles.block}>
      <Schrift art="etikett" gedaempft>
        {t('finale.themaTitel')}
      </Schrift>
      <Schrift art="titel">{z.frage?.thema}</Schrift>
      <Schrift>{t('finale.einsatzText', { betrag: chips })}</Schrift>
      <View style={styles.betrag}>
        <ChipAnzeige betrag={betrag} groesse="gross" testID="einsatz-betrag" />
      </View>
      <EinsatzRegler wert={betrag} max={chips} onAendern={setBetrag} />
      <View style={styles.schnell}>
        {(['nichts', 'haelfte', 'alles'] as const).map((art) => (
          <Knopf
            key={art}
            art="zweit"
            kompakt
            titel={t(`finale.${art}`)}
            onPress={() => setBetrag(schnellEinsatz(art, chips))}
            style={styles.flex}
            testID={`einsatz-${art}`}
          />
        ))}
      </View>
      <Knopf
        titel={t('finale.setzen', { betrag })}
        onPress={() => senden({ typ: 'einsatz', spieler: wer, betrag })}
        testID="einsatz-setzen"
      />
    </View>
  );
}

function Antwort({
  zustand: z,
  pausiert,
  gewaehlt,
  onTipp,
}: Props & { wer: SpielerId; gewaehlt: number | null; onTipp: (option: number) => void }) {
  const { t } = useTranslation();
  const frage = z.frage;
  if (!frage) return null;
  const getippt = gewaehlt !== null;
  return (
    <View style={styles.block}>
      <FrageKopf oben={frage.thema} frage={frage.frage} />
      {frage.optionen.map((option, i) => (
        <AntwortOption
          key={i}
          buchstabe={BUCHSTABEN[i] ?? ''}
          text={option}
          richtig={getippt && i === frage.richtig}
          falsch={getippt && i === gewaehlt && i !== frage.richtig}
          disabled={pausiert || getippt}
          onPress={() => onTipp(i)}
          testID={`option-${i}`}
        />
      ))}
      {getippt ? (
        <RueckmeldungZeile richtig={gewaehlt === frage.richtig} />
      ) : (
        <Schrift art="klein" gedaempft>
          {t('finale.antwortHinweis')}
        </Schrift>
      )}
    </View>
  );
}

/** Einsätze nacheinander aufdecken, vom Letzten zum Ersten (SPEC 7 Schritt 4). */
function Aufdecken({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const [offen, setOffen] = useState(0);
  const frage = z.frage;
  if (!frage) return null;
  const alle = offen >= z.aufdeckung.length;
  return (
    <View style={styles.block} testID="finale-aufdecken">
      <FrageKopf oben={frage.thema} frage={frage.frage} />
      <View style={styles.antwort}>
        <Schrift art="etikett" gedaempft>
          {t('finale.richtig')}
        </Schrift>
        <Schrift art="titel">
          {BUCHSTABEN[frage.richtig]}: {frage.optionen[frage.richtig]}
        </Schrift>
        <Schrift>{frage.erklaerung}</Schrift>
        {frage.quelle ? (
          <Schrift art="klein" gedaempft>
            {t('partie.quelle', { quelle: frage.quelle })}
          </Schrift>
        ) : null}
      </View>
      {z.aufdeckung.slice(0, offen).map((a) => {
        const s = spielerMitId(spieler, a.spieler);
        const gewaehlt =
          a.option === null
            ? t('partie.keineEingabe')
            : `${BUCHSTABEN[a.option]}: ${frage.optionen[a.option]}`;
        return (
          <SpielerZeile
            key={a.spieler}
            name={s.name}
            avatar={s.avatar}
            zusatz={t('finale.aufgedeckt', { betrag: a.einsatz, antwort: gewaehlt })}
            hervorgehoben={a.richtig && a.einsatz > 0}
            hinten={<ChipDelta betrag={a.aenderung} />}
          />
        );
      })}
      {alle ? (
        <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
      ) : (
        <Knopf
          titel={t('finale.naechster', {
            name: spielerMitId(spieler, z.aufdeckung[offen]?.spieler ?? '').name,
          })}
          onPress={() => setOffen((n) => n + 1)}
          testID="finale-naechster"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  flex: { flex: 1 },
  betrag: { alignItems: 'center' },
  schnell: { flexDirection: 'row', gap: abstand.s },
  antwort: { gap: abstand.xs },
});
