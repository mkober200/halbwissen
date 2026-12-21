import { useTranslation } from 'react-i18next';

import { frageText } from '@/content/pikant';
import type { SpielerId } from '@/engine/typen';
import type {
  WerVonUnsAktion,
  WerVonUnsAnsicht,
  WerVonUnsEigenes,
  WerVonUnsZustand,
} from '@/games/werVonUns/logic';
import { WerVonUnsRunde } from '@/games/werVonUns/ui/WerVonUnsRunde';
import { MitPosten } from '@/partie/ui/PostenKontext';
import { FrageKopf, spielerMitId } from '@/partie/ui/gemeinsam';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';

import { type LobbySpielProps, MeinZug, Warten } from '../zug';

type Props = LobbySpielProps<WerVonUnsAnsicht, WerVonUnsEigenes, WerVonUnsAktion>;

/**
 * Wer von uns …? auf dem eigenen Handy: Alle stimmen gleichzeitig ab. Wer für wen gestimmt hat,
 * erfährt kein anderes Handy (SPEC 6.11).
 */
export function WerVonUnsLobby({ ansicht, eigenes, ich, spieler, pausiert, frist, senden }: Props) {
  const { t } = useTranslation();
  const frage = ansicht.frage;
  const ergebnis = ansicht.ergebnis;
  if (!frage) return null;

  if (ansicht.schritt === 'aufloesung' && ergebnis) {
    const { gesetzt, ...rest } = ergebnis;
    const zustand: WerVonUnsZustand = {
      teilnehmer: ansicht.teilnehmer,
      fragen: Array.from({ length: ansicht.anzahl }, () => frage),
      index: ansicht.index,
      schritt: 'aufloesung',
      abgaben: {},
      ergebnisse: [{ ...rest, frage, einsaetze: gesetzt }],
    };
    return (
      <MitPosten spiel="werVonUns" zustand={zustand} spieler={spieler}>
        <WerVonUnsRunde zustand={zustand} spieler={spieler} pausiert={pausiert} senden={senden} />
      </MitPosten>
    );
  }

  if (ansicht.schritt !== 'abstimmen') return null;
  const oben = t('partie.frageVon', { nummer: ansicht.index + 1, anzahl: ansicht.anzahl });
  const text = frageText(frage, t('partie.pikant'));
  const selbst = spielerMitId(spieler, ich);
  const nameVon = (id: SpielerId | null) => (id ? spielerMitId(spieler, id).name : '');

  if (eigenes && ansicht.offen.includes(ich)) {
    return (
      <MeinZug key={`abstimmen-${ansicht.index}`} spieler={selbst} frist={frist}>
        <FrageKopf oben={oben} frage={text} kompakt />
        <SiegerwetteEingabe
          spieler={ansicht.teilnehmer.map((id) => spielerMitId(spieler, id))}
          chips={selbst.chips}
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
              senden({ typ: 'abgabe', spieler: ich, stimme: wette.auf, einsatz: wette.einsatz });
          }}
        />
      </MeinZug>
    );
  }

  const abgabe = eigenes?.eigeneAbgabe;
  const abgegeben = !eigenes
    ? undefined
    : abgabe
      ? abgabe.einsatz > 0
        ? t('werVonUns.abgebenMit', { name: nameVon(abgabe.stimme), betrag: abgabe.einsatz })
        : t('werVonUns.abgebenOhne', { name: nameVon(abgabe.stimme) })
      : t('partie.keineEingabe');
  return (
    <Warten abgegeben={abgegeben} offen={ansicht.offen} spieler={spieler}>
      <FrageKopf oben={oben} frage={text} />
    </Warten>
  );
}
