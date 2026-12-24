import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import type { RundenId } from '@/engine/partie';
import { durchgaengeFuer } from '@/games/durchgaenge';
import { KARTEN, prinzipText } from '@/games/karten';
import { ErklaerKnopf } from '@/erklaerung/ErklaerKnopf';
import { MINISPIELE } from '@/games';
import { kartenChips, lobbyKartenChips } from '@/partie/staffelText';
import { Spielkarte } from '@/ui/Spielkarte';
import { spielSymbol } from '@/ui/symbole';

/** Die Spielkarte einer Runde mit den exakten Texten aus SPEC 6 und 7 (SPEC 10.1). */
export function SpielkartenAnsicht({
  id,
  onLos,
  losTitel,
  wartetText,
  vorDemKnopf,
  knopfNebenLos,
  unterDemKnopf,
  spielerzahl,
  lobby = false,
  erklaerungFuerAlle,
}: {
  id: RundenId;
  onLos: () => void;
  /** Lobby: „Ich bin bereit“ statt „Los geht’s“. */
  losTitel?: string;
  /** Lobby: Statt des Knopfs steht hier, auf wen dieses Handy wartet. */
  wartetText?: string;
  vorDemKnopf?: ReactNode;
  knopfNebenLos?: ReactNode;
  unterDemKnopf?: ReactNode;
  /** In der Partie: Die Karte nennt dann die Chips nach Platz genau für so viele Spieler. */
  spielerzahl?: number;
  /**
   * Lobby: Wo ein Spiel dort anders läuft, stehen unter `spiele.<id>.lobby` eigene Texte
   * (DECISIONS.md „Spielkarten in der Lobby“).
   */
  lobby?: boolean;
  /** Lobby, Spielleitung: „Erklärvideo für alle starten“ statt „Erklärung ansehen“. */
  erklaerungFuerAlle?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const k = KARTEN[id];
  const text = (teil: 'schritt1' | 'schritt2' | 'schritt3') => {
    const eigener = `spiele.${id}.lobby.${teil}`;
    if (lobby && i18n.exists(eigener)) return t(eigener as typeof k.schritt1);
    const nachZahl = teil === 'schritt1' ? schritt1NachZahl(id, spielerzahl) : null;
    return nachZahl && i18n.exists(nachZahl) ? t(nachZahl as typeof k.schritt1) : t(k[teil]);
  };
  // In der Partie steht vorn, wie viele Durchgänge es werden („3 Fragen.“), wo der Kartentext
  // das nicht schon sagt (DECISIONS.md „Zweite Testrunde“).
  const zahl =
    spielerzahl === undefined
      ? null
      : durchgaengeFuer(id, spielerzahl, lobby ? 'lobby' : 'einHandy');
  const vorn = zahl ? `${t(`spielkarte.durchgaenge.${zahl.art}`, { count: zahl.anzahl })} ` : '';
  return (
    <Spielkarte
      saeule={id === 'finale' ? undefined : MINISPIELE[id].saeule}
      spielSymbol={spielSymbol[id]}
      name={t(k.name)}
      prinzip={prinzipText(t, (s) => i18n.exists(s), id, lobby)}
      schritte={[`${vorn}${text('schritt1')}`, text('schritt2'), text('schritt3')]}
      chips={
        lobby && i18n.exists(`spiele.${id}.lobby.chips`)
          ? lobbyKartenChips(t, id, spielerzahl)
          : kartenChips(t, id, spielerzahl)
      }
      onLos={onLos}
      losTitel={losTitel}
      wartetText={wartetText}
      unterDemKnopf={unterDemKnopf}
      vorDenChips={<ErklaerKnopf id={id} name={t(k.name)} onFuerAlle={erklaerungFuerAlle} />}
      vorDemKnopf={vorDemKnopf}
      knopfNebenLos={knopfNebenLos}
      anBand
      testID={`spielkarte-${id}`}
    />
  );
}

/**
 * Halbe-halbe: Schritt 1 passend zur Spielerzahl (Gegenprüfung 6): Paare, eine Dreiergruppe bei
 * ungerader Zahl, zu dritt spielen alle zusammen. Ohne Spielerzahl gilt der allgemeine Text.
 */
export function schritt1NachZahl(id: RundenId, spielerzahl: number | undefined): string | null {
  if (id !== 'halbeHalbe' || spielerzahl === undefined) return null;
  const art = spielerzahl === 3 ? 'Drei' : spielerzahl % 2 === 0 ? 'Gerade' : 'Ungerade';
  return `spiele.${id}.schritt1${art}`;
}
