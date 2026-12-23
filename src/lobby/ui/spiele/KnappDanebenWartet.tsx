import { useTranslation } from 'react-i18next';

import type { ansicht as kdAnsicht } from '@/games/knappDaneben/logic';
import { KachelFeld, Lage, LetzterZug, Titel } from '@/games/knappDaneben/ui/KnappDanebenRunde';
import { Block, spielerMitId } from '@/partie/ui/gemeinsam';
import { Schrift } from '@/ui/Schrift';

import type { WartetProps } from '../LobbySpiel';

/**
 * Knapp daneben, während ein anderer dran ist: alle sehen die Kacheln live, wer dran ist, was
 * zuletzt passiert ist.
 */
export function KnappDanebenWartet({ ansicht, spieler }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as ReturnType<typeof kdAnsicht>;
  if (!a.titel) return null;
  const dran = a.offen[0];
  return (
    <Block eng testID="knappdaneben-wartet">
      <Titel titel={a.titel} />
      <Lage kacheln={a.kacheln} naechster={a.naechsterWert} />
      <KachelFeld kacheln={a.kacheln} spieler={spieler} />
      <LetzterZug zug={a.zuege[a.zuege.length - 1]} spieler={spieler} />
      {dran ? (
        <Schrift mittig>
          {t('knappDaneben.lobbyDran', {
            name: spielerMitId(spieler, dran).name,
            beutel: a.beutel[dran] ?? 0,
          })}
        </Schrift>
      ) : null}
    </Block>
  );
}
