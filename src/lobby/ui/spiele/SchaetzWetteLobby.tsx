import { useTranslation } from 'react-i18next';

import type {
  SchaetzWetteAktion,
  SchaetzWetteAnsicht,
  SchaetzWetteEigenes,
  SchaetzWetteZustand,
} from '@/games/schaetzWette/logic';
import { einheitHinweis, SchaetzEingabe } from '@/games/schaetzWette/ui/SchaetzEingabe';
import { SchaetzWetteRunde } from '@/games/schaetzWette/ui/SchaetzWetteRunde';
import { MitPosten } from '@/partie/ui/PostenKontext';
import { FrageKopf, spielerMitId, useKurzerBildschirm } from '@/partie/ui/gemeinsam';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { mitEinheit } from '@/ui/zahlen';

import { useHalbiertHinweis } from '@/partie/ui/JokerKontext';

import { type LobbySpielProps, MeinZug, Warten } from '../zug';

type Props = LobbySpielProps<SchaetzWetteAnsicht, SchaetzWetteEigenes, SchaetzWetteAktion>;

/**
 * Schätz & Wette auf dem eigenen Handy: Jeder wettet und schätzt für sich, alle gleichzeitig.
 * Die Auflösung ist dieselbe wie im Ein-Handy-Modus.
 */
export function SchaetzWetteLobby({
  ansicht,
  eigenes,
  ich,
  spieler,
  pausiert,
  frist,
  senden,
}: Props) {
  const { t } = useTranslation();
  const kurz = useKurzerBildschirm();
  const ergebnis = ansicht.ergebnis;
  // Wer per Joker nur die halbe Zeit hat, erfährt es beim Schätzen (DECISIONS.md „Entscheidungen
  // nach dem Lobby-Test“).
  useHalbiertHinweis(ich, eigenes?.teil === 'schaetzung');

  if (ansicht.schritt === 'aufloesung' && ergebnis) {
    // Bei der Auflösung ist alles öffentlich: Daraus entsteht der Zustand für die Anzeige.
    const { aufgedeckt, gesetzt, ...rest } = ergebnis;
    const zustand: SchaetzWetteZustand = {
      teilnehmer: ansicht.teilnehmer,
      fragen: Array.from({ length: ansicht.anzahl }, () => ergebnis.frage),
      index: ansicht.index,
      schritt: 'aufloesung',
      schaetzungen: {},
      wetten: {},
      ergebnisse: [{ ...rest, schaetzungen: aufgedeckt, wetten: gesetzt }],
    };
    return (
      <MitPosten spiel="schaetzWette" zustand={zustand} spieler={spieler}>
        <SchaetzWetteRunde
          zustand={zustand}
          spieler={spieler}
          pausiert={pausiert}
          senden={senden}
        />
      </MitPosten>
    );
  }

  const frage = ansicht.frage;
  if (ansicht.schritt !== 'schaetzen' || !frage) return null;
  const unten = einheitHinweis(t, frage.einheit);
  const selbst = spielerMitId(spieler, ich);
  const wette = eigenes?.eigeneWette;
  const tipp =
    wette && wette.einsatz > 0 && wette.auf
      ? t('siegerwette.deinTipp', {
          betrag: wette.einsatz,
          name: spielerMitId(spieler, wette.auf).name,
        })
      : null;

  const klau = eigenes?.klau ?? null;
  const klauName = klau ? spielerMitId(spieler, klau.opfer).name : '';

  if (eigenes?.teil === 'wette') {
    return (
      <MeinZug key={`wette-${ansicht.index}`} spieler={selbst} frist={frist}>
        <FrageKopf frage={frage.frage} kompakt unten={unten} />
        {klau?.hier ? (
          <Schrift art="klein" mittig testID="klaut-hier">
            {t('schaetzWette.klautHierLobby', { name: klauName })}
          </Schrift>
        ) : null}
        <SiegerwetteEingabe
          spieler={ansicht.teilnehmer.map((id) => spielerMitId(spieler, id))}
          chips={selbst.chips}
          frage={t('schaetzWette.wetteFrage')}
          onAbgeben={(w) => senden({ typ: 'wette', spieler: ich, ...w })}
        />
      </MeinZug>
    );
  }
  if (eigenes?.teil === 'schaetzung') {
    return (
      <MeinZug key={`schaetzung-${ansicht.index}`} spieler={selbst} frist={frist}>
        <FrageKopf frage={frage.frage} kompakt={kurz} unten={tipp ? `${unten} · ${tipp}` : unten} />
        {/* Joker „Antwort klauen“: Der Dieb sucht sich eine der Fragen aus, wie am einen Handy. */}
        {klau?.kannHier ? (
          <Knopf
            titel={t('schaetzWette.hierKlauen', { name: klauName })}
            art="zweit"
            deaktiviert={pausiert}
            onPress={() => senden({ typ: 'hierKlauen', spieler: ich })}
            testID="hier-klauen"
          />
        ) : null}
        <SchaetzEingabe
          einheit={frage.einheit}
          onFertig={(wert) => senden({ typ: 'schaetzung', spieler: ich, wert })}
        />
      </MeinZug>
    );
  }

  const zahl = eigenes?.eigeneSchaetzung;
  const abgegeben = !eigenes
    ? undefined
    : [
        typeof zahl === 'number'
          ? t('lobby.deineSchaetzung', { zahl: mitEinheit(zahl, frage.einheit) })
          : t('partie.keineEingabe'),
        ...(tipp ? [tipp] : []),
      ].join(' · ');
  return (
    <Warten abgegeben={abgegeben} offen={ansicht.offen} spieler={spieler} taetigkeit="schaetzt">
      <FrageKopf frage={frage.frage} unten={unten} />
    </Warten>
  );
}
