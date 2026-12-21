import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import type { RundenId } from '@/engine/partie';
import { KARTEN } from '@/games/karten';
import { ErklaerKnopf } from '@/erklaerung/ErklaerKnopf';
import { MINISPIELE } from '@/games';
import { kartenChips, lobbyKartenChips } from '@/partie/staffelText';
import { Spielkarte } from '@/ui/Spielkarte';
import { spielSymbol } from '@/ui/symbole';

/** Die Spielkarte einer Runde mit den exakten Texten aus SPEC 6 und 7 (SPEC 10.1). */
export function SpielkartenAnsicht({
  id,
  onLos,
  wartetAuf,
  vorDemKnopf,
  spielerzahl,
  lobby = false,
}: {
  id: RundenId;
  onLos: () => void;
  /** Lobby, Mitspieler: Der Host startet; statt „Los geht’s“ steht hier sein Name. */
  wartetAuf?: string;
  vorDemKnopf?: ReactNode;
  /** In der Partie: Die Karte nennt dann die Chips nach Platz genau für so viele Spieler. */
  spielerzahl?: number;
  /**
   * Lobby: Wo ein Spiel dort anders läuft, stehen unter `spiele.<id>.lobby` eigene Texte
   * (DECISIONS.md „Spielkarten in der Lobby“).
   */
  lobby?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const k = KARTEN[id];
  const text = (teil: 'schritt1' | 'schritt2' | 'schritt3') => {
    const eigener = `spiele.${id}.lobby.${teil}`;
    return lobby && i18n.exists(eigener) ? t(eigener as typeof k.schritt1) : t(k[teil]);
  };
  return (
    <Spielkarte
      saeule={id === 'finale' ? undefined : MINISPIELE[id].saeule}
      spielSymbol={spielSymbol[id]}
      name={t(k.name)}
      prinzip={t(k.prinzip)}
      schritte={[text('schritt1'), text('schritt2'), text('schritt3')]}
      chips={
        lobby && i18n.exists(`spiele.${id}.lobby.chips`)
          ? lobbyKartenChips(t, id, spielerzahl)
          : kartenChips(t, id, spielerzahl)
      }
      onLos={onLos}
      wartetAuf={wartetAuf}
      vorDemKnopf={
        <>
          <ErklaerKnopf id={id} name={t(k.name)} />
          {vorDemKnopf}
        </>
      }
      anBand
      testID={`spielkarte-${id}`}
    />
  );
}
