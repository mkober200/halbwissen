import { Block, Merkzettel } from '@/partie/ui/gemeinsam';
import { useTranslation } from 'react-i18next';

import { FUENF_HINWEISE } from '@/engine/scoring';
import type { FuenfHinweiseZustand, ansicht as hinweisAnsicht } from '@/games/fuenfHinweise/logic';
import { HinweisListe } from '@/games/fuenfHinweise/ui/FuenfHinweiseRunde';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { Schrift } from '@/ui/Schrift';
import { Timer } from '@/ui/Timer';

import type { WartetProps } from '../LobbySpiel';

/**
 * Fünf Hinweise, wenn man selbst geraten hat oder zuschaut (DECISIONS.md „Fünf Hinweise in der
 * Lobby“): Die Hinweise laufen weiter, dazu ob man selbst richtig lag. Was die anderen getippt
 * haben, steht hier nie, nur ob sie richtig lagen (wie am einen Handy).
 */
export function FuenfHinweiseWartet({ ansicht, zustand, ich }: WartetProps) {
  const { t } = useTranslation();
  const lobby = useLobbyZug();
  const a = ansicht as ReturnType<typeof hinweisAnsicht>;
  if (a.schritt !== 'raten') return null;
  const eigenes = a.geraten[ich];
  // Wer geraten hat, sieht gleich die Lösung: grün, wenn er richtig lag, sonst rot.
  const lokal = zustand as FuenfHinweiseZustand | null;
  const loesung = eigenes ? (lokal?.raetsel[lokal.index]?.loesung ?? '') : '';
  return (
    <Block eng testID="fh-wartet">
      <HinweisListe
        offen={a}
        rechts={
          <Timer
            key={`${a.nummer}-${a.hinweis}`}
            dauerMs={FUENF_HINWEISE.hinweisMs}
            laeuft={!(lobby?.pausiert ?? false)}
            groesse={56}
            gefuellt
            testID="fh-timer"
          />
        }
      />
      {eigenes && loesung ? (
        <Merkzettel
          art={eigenes === 'richtig' ? 'richtig' : 'falsch'}
          titel={t(`fuenfHinweise.lobby.${eigenes}`)}
          oben={t('fuenfHinweise.lobby.loesungIst')}
          fett={loesung}
          testID="fh-eigenes"
        />
      ) : (
        <Schrift art="textFett" mittig accessibilityLiveRegion="polite" testID="fh-eigenes">
          {eigenes ? t(`fuenfHinweise.lobby.${eigenes}`) : t('fuenfHinweise.lobby.zuschauen')}
        </Schrift>
      )}
    </Block>
  );
}
