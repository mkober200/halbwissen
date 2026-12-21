import { useTranslation } from 'react-i18next';

import type {
  InnereUhrAktion,
  InnereUhrAnsicht,
  InnereUhrEigenes,
  InnereUhrZustand,
} from '@/games/innereUhr/logic';
import { InnereUhrRunde, Messung } from '@/games/innereUhr/ui/InnereUhrRunde';
import { MitPosten } from '@/partie/ui/PostenKontext';
import { spielerMitId } from '@/partie/ui/gemeinsam';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { Schrift } from '@/ui/Schrift';
import { formatiereZiel } from '@/ui/zahlen';

import { type LobbySpielProps, MeinZug, Warten } from '../zug';

type Props = LobbySpielProps<InnereUhrAnsicht, InnereUhrEigenes, InnereUhrAktion>;

/**
 * Innere Uhr auf dem eigenen Handy (SPEC 6.16): Alle stoppen gleichzeitig, jeder für sich.
 * Gemessen wird auf dem eigenen Handy; der Host bekommt nur die fertige Dauer.
 */
export function InnereUhrLobby({ ansicht, eigenes, ich, spieler, pausiert, frist, senden }: Props) {
  const { t } = useTranslation();
  const ergebnis = ansicht.ergebnis;

  if (ansicht.schritt === 'aufloesung' && ergebnis) {
    const { gesetzt, ...rest } = ergebnis;
    const zustand: InnereUhrZustand = {
      teilnehmer: ansicht.teilnehmer,
      zielzeiten: Array.from({ length: ansicht.anzahl }, () => ergebnis.zielSekunden),
      index: ansicht.index,
      schritt: 'aufloesung',
      messungen: {},
      wetten: {},
      ergebnisse: [{ ...rest, wetten: gesetzt }],
    };
    return (
      <MitPosten spiel="innereUhr" zustand={zustand} spieler={spieler}>
        <InnereUhrRunde zustand={zustand} spieler={spieler} pausiert={pausiert} senden={senden} />
      </MitPosten>
    );
  }

  if (ansicht.schritt !== 'messen') return null;
  const ziel = ansicht.zielSekunden ?? 10;
  const selbst = spielerMitId(spieler, ich);
  const durchgang = (
    <Schrift art="etikett" gedaempft>
      {t('innereUhr.durchgang', { nummer: ansicht.index + 1, anzahl: ansicht.anzahl })}
    </Schrift>
  );

  if (eigenes?.teil === 'wette') {
    return (
      <MeinZug key={`wette-${ansicht.index}`} spieler={selbst} frist={frist}>
        {durchgang}
        <Schrift art="ueberschrift">
          {t('innereUhr.zielKurz', { count: ziel, zahl: formatiereZiel(ziel) })}
        </Schrift>
        {/* Nur auf sich selbst (DECISIONS.md): kein Name zu wählen, nur der Einsatz. */}
        <SiegerwetteEingabe
          spieler={[selbst]}
          chips={selbst.chips}
          frage={t('innereUhr.wetteFrage')}
          einsatzFrage={t('innereUhr.wetteFrage')}
          nurEinsatz
          vorgewaehlt={ich}
          knopf={(wette) =>
            wette.einsatz > 0
              ? t('innereUhr.aufMich', { betrag: wette.einsatz })
              : t('siegerwette.ohne')
          }
          onAbgeben={(wette) => senden({ typ: 'wette', spieler: ich, ...wette })}
        />
      </MeinZug>
    );
  }
  if (eigenes?.teil === 'messung') {
    return (
      // Ohne Uhr: Beim Messen darf keine Zeit zu sehen sein (SPEC 6.16).
      <MeinZug key={`messung-${ansicht.index}`} spieler={selbst} frist={frist} ohneTimer>
        {durchgang}
        <Messung
          ziel={ziel}
          wer={ich}
          senden={(aktion) => {
            // Die Zeit läuft beim Host ab (SPEC 18.4): Das eigene Handy meldet nur die Messung.
            if (aktion.typ !== 'zeitAbgelaufen') senden(aktion);
          }}
        />
      </MeinZug>
    );
  }

  const wette = eigenes?.eigeneWette;
  const abgegeben = !eigenes
    ? undefined
    : wette && wette.einsatz > 0
      ? t('innereUhr.aufMich', { betrag: wette.einsatz })
      : null;
  return (
    <Warten abgegeben={abgegeben} offen={ansicht.offen} spieler={spieler} ohneUhr>
      {durchgang}
      <Schrift art="ueberschrift">
        {t('innereUhr.zielKurz', { count: ziel, zahl: formatiereZiel(ziel) })}
      </Schrift>
    </Warten>
  );
}
