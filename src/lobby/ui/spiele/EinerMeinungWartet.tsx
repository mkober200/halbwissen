import { useTranslation } from 'react-i18next';

import type { SpielerId } from '@/engine/typen';
import type { ansicht as meinungAnsicht } from '@/games/einerMeinung/logic';
import { BandBlock, Block } from '@/partie/ui/gemeinsam';
import { Schrift } from '@/ui/Schrift';

import type { WartetProps } from '../LobbySpiel';

/**
 * Einer Meinung, während andere noch schreiben (DECISIONS.md „Einer Meinung in der Lobby“): die
 * Frage und die eigene Antwort. Was die anderen geschrieben haben, steht hier nie.
 */
export function EinerMeinungWartet({ ansicht, zustand, ich }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as ReturnType<typeof meinungAnsicht>;
  const eigene = (zustand as { eingaben?: Record<SpielerId, string | null> } | null)?.eingaben;
  if (!a.frage) return null;
  return (
    <Block testID="eim-wartet">
      <BandBlock>
        <Schrift art="ueberschrift" testID="eim-frage">
          {a.frage}
        </Schrift>
      </BandBlock>
      {eigene && ich in eigene ? (
        <Schrift art="ueberschrift" accessibilityLiveRegion="polite" testID="eim-eigenes">
          {eigene[ich] === null
            ? t('einerMeinung.lobbyNichts')
            : t('einerMeinung.lobbyDeineAntwort', { antwort: eigene[ich] })}
        </Schrift>
      ) : null}
    </Block>
  );
}
