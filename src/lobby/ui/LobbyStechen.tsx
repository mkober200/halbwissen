import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { StechenAktion, StechenZustand } from '@/engine/stechen';
import type { OeffentlichePartie, PrivateSicht } from '@/engine/sicht';
import type { SpielerId } from '@/engine/typen';
import { einheitHinweis, SchaetzEingabe } from '@/games/schaetzWette/ui/SchaetzEingabe';
import type { Frist } from '@/net/sitzung';
import { Block, ErgebnisKopf, FrageKopf, spielerMitId } from '@/partie/ui/gemeinsam';
import { StechenAnsicht } from '@/partie/ui/StechenAnsicht';
import { mitEinheit } from '@/ui/zahlen';

import { MeinZug, Warten } from './zug';

type Props = {
  partie: OeffentlichePartie;
  privat: PrivateSicht | null;
  ich: SpielerId;
  frist: Frist | null;
  senden: (aktion: StechenAktion) => void;
};

/** So lange steht die Ansage vor der ersten Stechen-Frage. */
export const STECHEN_ANSAGE_MS = 3_500;

/**
 * Stechen in der Lobby (DECISIONS.md „Stechen“): Die Beteiligten schätzen gleichzeitig auf dem
 * eigenen Handy, alle anderen sehen zu. „Gegen“-Bildschirm und Auflösung sind dieselben wie im
 * Ein-Handy-Modus.
 */
export function LobbyStechen({ partie, privat, ich, frist, senden }: Props) {
  const { t } = useTranslation();
  const s = partie.stechen;
  // Vor der ersten Frage steht wie am einen Handy kurz die Ansage „Gleichstand auf Platz 1. Eine
  // Schätzfrage entscheidet …“ (Vorschlag 14 des Prüfberichts).
  const ansageJetzt = !!s && s.schritt === 'schaetzen' && s.index === 0;
  const [ansageVorbei, setAnsageVorbei] = useState(false);
  useEffect(() => {
    if (!ansageJetzt || ansageVorbei) return;
    const zeit = setTimeout(() => setAnsageVorbei(true), STECHEN_ANSAGE_MS);
    return () => clearTimeout(zeit);
  }, [ansageJetzt, ansageVorbei]);
  if (!s) return null;
  const { spieler } = partie;

  if (ansageJetzt && !ansageVorbei) {
    return (
      <Block testID="stechen-ansage">
        <ErgebnisKopf wert={t('stechen.titel')} unten={t('stechen.text')} />
      </Block>
    );
  }

  if (s.schritt === 'schaetzen' && s.frage) {
    const frage = s.frage;
    const kopf = (
      <FrageKopf
        oben={s.index > 0 ? t('stechen.titelNummer', { nummer: s.index + 1 }) : t('stechen.titel')}
        frage={frage.frage}
        unten={einheitHinweis(t, frage.einheit)}
      />
    );
    if (privat?.zug) {
      return (
        <MeinZug key={`stechen-${s.index}`} spieler={spielerMitId(spieler, ich)} frist={frist}>
          {kopf}
          <SchaetzEingabe
            einheit={frage.einheit}
            onFertig={(wert) => senden({ typ: 'schaetzung', spieler: ich, wert })}
          />
        </MeinZug>
      );
    }
    const zahl = privat?.stechen;
    return (
      <Warten
        abgegeben={
          !s.beteiligte.includes(ich) || !privat
            ? undefined
            : typeof zahl === 'number'
              ? t('lobby.deineSchaetzung', { zahl: mitEinheit(zahl, frage.einheit) })
              : t('partie.keineEingabe')
        }
        offen={s.offen}
        spieler={spieler}
        taetigkeit="schaetzt"
      >
        {kopf}
      </Warten>
    );
  }

  // „Gegen“ und Auflösung zeigen nur Öffentliches; die Fragen selbst kennt nur der Host.
  const letzte = s.runden[s.runden.length - 1];
  const platzhalter = letzte?.frage ?? { id: '', frage: '', antwort: 0, einheit: '', quelle: '' };
  const zustand: StechenZustand = {
    beteiligte: s.beteiligte,
    fragen: Array.from({ length: s.fragenAnzahl }, () => platzhalter),
    index: s.index,
    schritt: s.schritt,
    schaetzungen: {},
    runden: s.runden,
    sieger: s.sieger,
  };
  return (
    <StechenAnsicht
      stechen={zustand}
      spieler={spieler}
      pausiert={partie.pausiert}
      senden={senden}
    />
  );
}
