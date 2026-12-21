import { useTranslation } from 'react-i18next';

import type { SpielerId } from '@/engine/typen';
import { FrageKopf, spielerMitId } from '@/partie/ui/gemeinsam';

import type { WartetProps } from '../LobbySpiel';

type Ansicht = {
  schritt: string;
  aktuell: number;
  duelle: { a: SpielerId; b: SpielerId; durchgaenge: { sieger: SpielerId | null }[] }[];
};

/**
 * Reaktion auf den Handys, die gerade nicht tippen (DECISIONS.md „Lobby: alle Spiele auf dem
 * eigenen Handy“): wer gegen wen spielt und wie es steht. Die Zeiten kommen erst mit dem Ergebnis.
 */
export function ReaktionWartet({ ansicht, spieler }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as Ansicht;
  const duell = a.duelle[a.aktuell];
  if (!duell) return null;
  const siege = (id: SpielerId) => duell.durchgaenge.filter((d) => d.sieger === id).length;
  const namen = {
    a: spielerMitId(spieler, duell.a).name,
    b: spielerMitId(spieler, duell.b).name,
  };
  return (
    <FrageKopf
      oben={t('reaktion.duellNummer', { nummer: a.aktuell + 1, anzahl: a.duelle.length })}
      frage={
        a.schritt === 'wetten'
          ? t('reaktion.lobbyWetten', namen)
          : t('reaktion.endstand', { ...namen, sa: siege(duell.a), sb: siege(duell.b) })
      }
    />
  );
}
