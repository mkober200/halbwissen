import { useTranslation } from 'react-i18next';

import { TIMER_MS } from '@/engine/timer';
import { Reihum, type RundenProps, Spannung, spielerMitId } from '@/partie/ui/gemeinsam';

import { finale, type FinaleAktion, type FinaleZustand, frageNummer, teilschritt } from '../logic';
import { FinaleAufdecken, FinaleFrageAnsicht, FinaleWahl } from './FinaleTeile';

type Props = RundenProps<FinaleZustand, FinaleAktion>;

/**
 * Finale „Alles auf eine Karte“ am einen Handy (DECISIONS.md „Finale: Einsatz, Schwierigkeit,
 * drei Fragen“): Einer nach dem anderen wählt geheim Einsatz und Stufe und beantwortet seine drei
 * Fragen, dann gibt er das Handy weiter. Danach wird aufgedeckt.
 */
export function FinaleRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const am = finale.schritt(z).offen[0];

  if (z.schritt === 'eingabe' && am) {
    const teil = teilschritt(z, am);
    const nummer = frageNummer(z, am);
    const frage = z.zugeteilt[am]?.[nummer];
    return (
      <Reihum
        key={`finale-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={teil === 'einsatz' ? TIMER_MS.finaleEinsatz : TIMER_MS.finaleAntwort}
        timerSchluessel={teil === 'einsatz' ? 'einsatz' : `frage-${nummer}`}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        {teil === 'einsatz' ? (
          <FinaleWahl
            key="einsatz"
            chips={spielerMitId(spieler, am).chips}
            onSetzen={(betrag, stufe) => senden({ typ: 'einsatz', spieler: am, betrag, stufe })}
          />
        ) : frage ? (
          <FinaleFrageAnsicht
            key={`frage-${nummer}`}
            frage={frage}
            nummer={nummer}
            pausiert={pausiert}
            hinweis={t(nummer === 2 ? 'finale.antwortHinweisLetzte' : 'finale.antwortHinweis')}
            onTipp={(option) => senden({ typ: 'antwort', spieler: am, option })}
          />
        ) : null}
      </Reihum>
    );
  }

  if (z.schritt === 'aufdecken') {
    return (
      <Spannung>
        <FinaleAufdecken
          aufdeckung={z.aufdeckung}
          spieler={spieler}
          pausiert={pausiert}
          onWeiter={() => senden({ typ: 'weiter' })}
        />
      </Spannung>
    );
  }
  return null;
}
