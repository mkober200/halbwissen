import { Block, Merkzettel } from '@/partie/ui/gemeinsam';
import { useTranslation } from 'react-i18next';

import type { ansicht as hinweisAnsicht } from '@/games/fuenfHinweise/logic';
import { HinweisListe } from '@/games/fuenfHinweise/ui/FuenfHinweiseRunde';
import { Schrift } from '@/ui/Schrift';

import type { WartetProps } from '../LobbySpiel';

/**
 * Fünf Hinweise, wenn man selbst geraten hat oder zuschaut (DECISIONS.md „Fünf Hinweise in der
 * Lobby“): Die Hinweise laufen weiter, dazu ob man selbst richtig lag. Die Lösung kommt erst mit
 * der Auflösung (DECISIONS.md „Entscheidungen nach dem Lobby-Test“). Was die anderen getippt
 * haben, steht hier nie, nur ob sie richtig lagen (wie am einen Handy).
 */
export function FuenfHinweiseWartet({ ansicht, ich }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as ReturnType<typeof hinweisAnsicht>;
  if (a.schritt !== 'raten') return null;
  const eigenes = a.geraten[ich];
  // Wer geraten hat, sieht nur, ob er richtig lag: grün oder rot, ohne die Lösung.
  return (
    <Block eng testID="fh-wartet">
      <HinweisListe offen={a} />
      {eigenes ? (
        <Merkzettel
          art={eigenes === 'richtig' ? 'richtig' : 'falsch'}
          titel={t(`fuenfHinweise.lobby.${eigenes}`)}
          testID="fh-eigenes"
        />
      ) : (
        <Schrift art="textFett" mittig accessibilityLiveRegion="polite" testID="fh-eigenes">
          {t('fuenfHinweise.lobby.zuschauen')}
        </Schrift>
      )}
    </Block>
  );
}
