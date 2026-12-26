import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { TIMER_MS } from '@/engine/timer';
import type { SpielerId } from '@/engine/typen';
import { Knopf } from '@/ui/Knopf';
import { Reihum, type RundenProps, Spannung, spielerMitId } from '@/partie/ui/gemeinsam';

import {
  finale,
  type FinaleAktion,
  type FinaleLoesung,
  type FinaleZustand,
  frageNummer,
  teilschritt,
} from '../logic';
import {
  FinaleAufdecken,
  FinaleFrageAnsicht,
  FinaleLoesungenJeSpieler,
  FinaleWahl,
} from './FinaleTeile';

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
  // Nach dem Aufdecken: wessen Lösungen gerade zu sehen sind.
  const [loesungenVon, setLoesungenVon] = useState<SpielerId | null>(null);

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
          offen={z.aufgedeckt ?? z.aufdeckung.length}
          onAufdecken={(bis) => senden({ typ: 'aufdecken', bis })}
          spieler={spieler}
          pausiert={pausiert}
          onWeiter={() => senden({ typ: 'weiter' })}
          unten={
            <Knopf
              art="zweit"
              titel={t('finale.loesungenAnsehen')}
              onPress={() => setLoesungenVon(z.aufdeckung[0]?.spieler ?? null)}
              testID="finale-loesungen-ansehen"
            />
          }
          statt={
            loesungenVon ? (
              <FinaleLoesungenJeSpieler
                teilnehmer={z.aufdeckung.map((a) => a.spieler)}
                spieler={spieler}
                wer={loesungenVon}
                loesungen={loesungenFuer(z, loesungenVon)}
                onWahl={setLoesungenVon}
                onZurueck={() => setLoesungenVon(null)}
              />
            ) : undefined
          }
        />
      </Spannung>
    );
  }
  return null;
}

/** Die drei Fragen eines Spielers mit seinen Antworten (am einen Handy liegt alles vor). */
function loesungenFuer(z: FinaleZustand, wer: SpielerId): FinaleLoesung[] {
  return (z.zugeteilt[wer] ?? []).map((f, i) => ({
    frage: f.frage,
    thema: f.thema,
    optionen: f.optionen,
    richtig: f.richtig,
    erklaerung: f.erklaerung,
    gewaehlt: z.antworten[wer]?.[i] ?? null,
  }));
}
