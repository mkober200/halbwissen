import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import type { RundenId } from '@/engine/partie';
import { KARTEN } from '@/games/karten';
import { MINISPIELE } from '@/games';
import { kartenChips } from '@/partie/staffelText';
import { Spielkarte } from '@/ui/Spielkarte';
import { spielSymbol } from '@/ui/symbole';

/** Die Spielkarte einer Runde mit den exakten Texten aus SPEC 6 und 7 (SPEC 10.1). */
export function SpielkartenAnsicht({
  id,
  onLos,
  vorDemKnopf,
  spielerzahl,
}: {
  id: RundenId;
  onLos: () => void;
  vorDemKnopf?: ReactNode;
  /** In der Partie: Die Karte nennt dann die Chips nach Platz genau für so viele Spieler. */
  spielerzahl?: number;
}) {
  const { t } = useTranslation();
  const k = KARTEN[id];
  return (
    <Spielkarte
      saeule={id === 'finale' ? undefined : MINISPIELE[id].saeule}
      spielSymbol={spielSymbol[id]}
      name={t(k.name)}
      prinzip={t(k.prinzip)}
      schritte={[t(k.schritt1), t(k.schritt2), t(k.schritt3)]}
      chips={kartenChips(t, id, spielerzahl)}
      onLos={onLos}
      vorDemKnopf={vorDemKnopf}
      anBand
      testID={`spielkarte-${id}`}
    />
  );
}
