import { useTranslation } from 'react-i18next';

import type { RundenId } from '@/engine/partie';
import { KARTEN } from '@/games/karten';
import { MINISPIELE } from '@/games';
import { Spielkarte } from '@/ui/Spielkarte';

/** Die Spielkarte einer Runde mit den exakten Texten aus SPEC 6 und 7 (SPEC 10.1). */
export function SpielkartenAnsicht({ id, onLos }: { id: RundenId; onLos: () => void }) {
  const { t } = useTranslation();
  const k = KARTEN[id];
  return (
    <Spielkarte
      saeule={id === 'finale' ? undefined : MINISPIELE[id].saeule}
      name={t(k.name)}
      prinzip={t(k.prinzip)}
      schritte={[t(k.schritt1), t(k.schritt2), t(k.schritt3)]}
      chips={t(k.chips)}
      onLos={onLos}
      testID={`spielkarte-${id}`}
    />
  );
}
