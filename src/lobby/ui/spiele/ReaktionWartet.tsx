import { useTranslation } from 'react-i18next';

import type { SpielerId } from '@/engine/typen';
import { FrageKopf, spielerMitId } from '@/partie/ui/gemeinsam';

import type { WartetProps } from '../LobbySpiel';

type Ansicht = {
  schritt: string;
  aktuell: number;
  duelle: { a: SpielerId; b: SpielerId }[];
};

/**
 * Reaktion auf den Handys, die gerade nicht tippen (DECISIONS.md „Lobby: alle Spiele auf dem
 * eigenen Handy“): nur, wer gegen wen spielt. Wer nicht duelliert, sieht das Duell nicht mit, auch
 * nicht den Zwischenstand (Lars 24.12.2026); alles kommt erst mit dem Ergebnis.
 */
export function ReaktionWartet({ ansicht, spieler }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as Ansicht;
  const duell = a.duelle[a.aktuell];
  if (!duell) return null;
  const namen = {
    a: spielerMitId(spieler, duell.a).name,
    b: spielerMitId(spieler, duell.b).name,
  };
  return (
    <FrageKopf
      frage={
        a.schritt === 'wetten'
          ? t('reaktion.lobbyWetten', namen)
          : t('reaktion.lobbyDuellLaeuft', namen)
      }
    />
  );
}
