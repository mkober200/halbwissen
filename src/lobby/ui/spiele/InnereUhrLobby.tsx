import { useState } from 'react';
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
  // Die Uhr verschwindet sofort mit „Start“, nicht erst, wenn der Host es bestätigt.
  const [gestartetBei, setGestartetBei] = useState<number | null>(null);
  const gestartet = gestartetBei === ansicht.index;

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
  const teilnehmer = ansicht.teilnehmer.map((id) => spielerMitId(spieler, id));

  if (eigenes?.teil === 'wette') {
    return (
      <MeinZug key={`wette-${ansicht.index}`} spieler={selbst} frist={frist}>
        <Schrift art="ueberschrift">
          {t('innereUhr.zielKurz', { count: ziel, zahl: formatiereZiel(ziel) })}
        </Schrift>
        {/* Siegerwette auf jeden, auch auf sich selbst (DECISIONS.md „Innere Uhr: Wette auf jeden“). */}
        <SiegerwetteEingabe
          spieler={teilnehmer}
          chips={selbst.chips}
          frage={t('innereUhr.wetteFrage')}
          knopf={(wette) =>
            wette.einsatz > 0 && wette.auf
              ? t('innereUhr.setzenMit', {
                  betrag: wette.einsatz,
                  name: spielerMitId(spieler, wette.auf).name,
                })
              : t('siegerwette.ohne')
          }
          onAbgeben={(wette) => senden({ typ: 'wette', spieler: ich, ...wette })}
        />
      </MeinZug>
    );
  }
  if (eigenes?.teil === 'messung') {
    return (
      // Bis „Start“ die übliche Uhr (30 s), danach keine: Beim Messen darf keine Zeit zu sehen
      // sein (SPEC 6.16, DECISIONS.md „Entscheidungen nach dem Lobby-Test“).
      <MeinZug
        key={`messung-${ansicht.index}`}
        spieler={selbst}
        frist={frist}
        ohneTimer={eigenes.gestartet || gestartet}
      >
        <Messung
          ziel={ziel}
          wer={ich}
          onGestartet={() => {
            setGestartetBei(ansicht.index);
            senden({ typ: 'gestartet', spieler: ich });
          }}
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
    : wette && wette.einsatz > 0 && wette.auf
      ? t('innereUhr.setzenMit', {
          betrag: wette.einsatz,
          name: spielerMitId(spieler, wette.auf).name,
        })
      : null;
  return (
    <Warten
      abgegeben={abgegeben}
      offen={ansicht.offen}
      spieler={spieler}
      taetigkeit="spielt"
      ohneUhr
    >
      <Schrift art="ueberschrift">
        {t('innereUhr.zielKurz', { count: ziel, zahl: formatiereZiel(ziel) })}
      </Schrift>
    </Warten>
  );
}
