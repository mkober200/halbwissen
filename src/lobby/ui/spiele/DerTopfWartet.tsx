import { useTranslation } from 'react-i18next';

import type { ansicht as topfAnsicht, DerTopfZustand } from '@/games/derTopf/logic';
import { rundenText } from '@/games/derTopf/ui/DerTopfRunde';
import { BandBlock, Block } from '@/partie/ui/gemeinsam';
import { Schrift } from '@/ui/Schrift';
import { formatiereZahl } from '@/ui/zahlen';

import type { WartetProps } from '../LobbySpiel';

/**
 * Der Topf, wenn man schon eingezahlt hat oder zuschaut (DECISIONS.md „Der Topf in der Lobby“):
 * Runde und der eigene Beitrag. Die Uhr des Hosts steht darunter bei „noch dran“ (`Warten`), wie
 * in den anderen Spielen. Fremde Beiträge stehen hier nie, nur wer noch einzahlt (darunter).
 */
export function DerTopfWartet({ ansicht, zustand, ich }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as ReturnType<typeof topfAnsicht>;
  if (a.schritt !== 'einzahlen') return null;
  const eigener = (zustand as DerTopfZustand | null)?.einzahlungen?.[a.runde - 1]?.[ich];
  return (
    <Block eng testID="topf-wartet">
      <BandBlock>
        <Schrift art="etikett">{rundenText(t, a)}</Schrift>
        {/* Zuschauer zahlen nicht ein: Für sie sind es nicht „die anderen“ (Lobby-Test 24.12.). */}
        <Schrift art="ueberschrift">
          {t(zustand === null ? 'derTopf.wartenZuschauer' : 'derTopf.warten')}
        </Schrift>
      </BandBlock>
      {eigener !== undefined ? (
        <Schrift art="textFett" mittig testID="topf-eigener">
          {eigener > 0
            ? t('derTopf.lobbyEigene', { betrag: formatiereZahl(eigener) })
            : t('derTopf.lobbyNichts')}
        </Schrift>
      ) : null}
      <Schrift art="klein" gedaempft mittig>
        {t('derTopf.regel')}
      </Schrift>
    </Block>
  );
}
