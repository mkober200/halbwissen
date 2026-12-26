import { useTranslation } from 'react-i18next';

import { type FinaleAktion, type FinaleAnsicht, type FinaleEigenes } from '@/games/finale/logic';
import {
  FinaleAufdecken,
  FinaleFrageAnsicht,
  FinaleLoesungen,
  FinaleWahl,
  useStufenName,
} from '@/games/finale/ui/FinaleTeile';
import { Spannung, spielerMitId } from '@/partie/ui/gemeinsam';
import { formatiereZahl } from '@/ui/zahlen';

import { type LobbySpielProps, MeinZug, Warten } from '../zug';

type Props = LobbySpielProps<FinaleAnsicht, FinaleEigenes, FinaleAktion>;

/**
 * Finale auf dem eigenen Handy (DECISIONS.md „Finale: Einsatz, Schwierigkeit, drei Fragen“):
 * Alle wählen gleichzeitig Einsatz und Stufe und beantworten ihre eigenen drei Fragen. Ob eine
 * Antwort stimmt, zeigt erst das gemeinsame Aufdecken: Sonst könnte man es am Tisch verraten.
 * Danach sieht jeder seine Fragen mit Lösung und Erklärung.
 */
export function FinaleLobby({ ansicht, eigenes, ich, spieler, pausiert, frist, senden }: Props) {
  const { t } = useTranslation();
  const name = useStufenName();
  const selbst = spielerMitId(spieler, ich);

  if (ansicht.schritt === 'aufdecken') {
    return (
      <Spannung>
        <FinaleAufdecken
          aufdeckung={ansicht.aufdeckung}
          offen={ansicht.aufgedeckt}
          onAufdecken={(bis) => senden({ typ: 'aufdecken', bis })}
          spieler={spieler}
          pausiert={pausiert}
          // Zuschauer und der große Bildschirm decken nicht auf.
          nurZusehen={!spieler.some((s) => s.id === ich)}
          onWeiter={() => senden({ typ: 'weiter' })}
          // Unter „Weiter“: Die drei Erklärungen sind lang, der Knopf bliebe sonst unter dem Rand.
          nachWeiter={<FinaleLoesungen loesungen={eigenes?.loesungen ?? []} />}
        />
      </Spannung>
    );
  }

  if (ansicht.schritt !== 'eingabe') return null;

  if (eigenes?.teilschritt === 'einsatz') {
    return (
      <MeinZug key="einsatz" spieler={selbst} frist={frist}>
        <FinaleWahl
          chips={selbst.chips}
          onSetzen={(betrag, stufe) => senden({ typ: 'einsatz', spieler: ich, betrag, stufe })}
        />
      </MeinZug>
    );
  }
  if (eigenes?.teilschritt === 'antwort' && eigenes.frage) {
    return (
      <MeinZug key={`frage-${eigenes.nummer}`} spieler={selbst} frist={frist}>
        <FinaleFrageAnsicht
          frage={eigenes.frage}
          nummer={eigenes.nummer}
          pausiert={pausiert}
          hinweis={t('lobby.finaleHinweis')}
          onTipp={(option) => senden({ typ: 'antwort', spieler: ich, option })}
        />
      </MeinZug>
    );
  }

  const einsatz = eigenes?.eigenerEinsatz;
  const stufe = eigenes?.eigeneStufe;
  // Wählen alle noch, heißt es „entscheiden sich“, sonst „antworten“ (Lars 24.12.2026: Wartetexte
  // nennen den echten Schritt).
  const alleAntworten =
    ansicht.offen.length > 0 && ansicht.offen.every((id) => ansicht.antwortend.includes(id));
  return (
    <Warten
      abgegeben={
        !eigenes
          ? undefined
          : typeof einsatz === 'number' && stufe
            ? t('finale.deinEinsatz', { betrag: formatiereZahl(einsatz), stufe: name(stufe) })
            : null
      }
      offen={ansicht.offen}
      spieler={spieler}
      taetigkeit={alleAntworten ? 'antwortet' : 'waehltEinsatz'}
    />
  );
}
