import { useTranslation } from 'react-i18next';

import { ICH_TRAU } from '@/engine/scoring';
import type { ansicht as ichTrauAnsicht } from '@/games/ichTrauMirDasZu/logic';
import { EingabenListe, GebotsMarken, ThemaBand } from '@/games/ichTrauMirDasZu/ui/IchTrauRunde';
import { spielerMitId, Block } from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { Schrift } from '@/ui/Schrift';
import { Timer } from '@/ui/Timer';

import type { WartetProps } from '../LobbySpiel';

/**
 * Ich trau mir das zu, wenn man gerade nichts eingeben muss (DECISIONS.md „Ich trau mir das zu
 * in der Lobby“): beim Bieten die Gebote, beim Wetten die Frage, beim Liefern die Treffer live.
 * Nur aus der öffentlichen Sicht, damit es auch für Zuschauer und den großen Bildschirm reicht:
 * Fremde Einsätze und die Antwortliste stehen hier nie.
 */
export function IchTrauWartet({ ansicht, ich, spieler }: WartetProps) {
  const { t } = useTranslation();
  const lobby = useLobbyZug();
  const a = ansicht as ReturnType<typeof ichTrauAnsicht>;
  const laeuft = !(lobby?.pausiert ?? false);
  const zahl = a.gebot?.zahl ?? 0;
  const bieter = a.gebot ? spielerMitId(spieler, a.gebot.von).name : '';
  const uhr = (schluessel: string, dauerMs: number) => (
    <Timer
      key={schluessel}
      dauerMs={dauerMs}
      laeuft={laeuft}
      groesse={56}
      gefuellt
      testID="itm-timer"
    />
  );

  if (a.schritt === 'bieten') {
    return (
      <Block eng testID="itm-wartet">
        <ThemaBand
          titel={a.thema}
          uhr={uhr(`bieten-${a.nummer}-${a.dran ?? ''}-${zahl}`, ICH_TRAU.bietenMs)}
        />
        <Schrift art="textFett" mittig testID="itm-stand">
          {a.gebot
            ? t('ichTrauMirDasZu.hoechstesGebot', { zahl, name: bieter })
            : t('ichTrauMirDasZu.nochKeinGebot')}
        </Schrift>
        <GebotsMarken offen={a} spieler={spieler} />
      </Block>
    );
  }
  if (a.schritt === 'wetten') {
    const text =
      a.gebot?.von === ich
        ? t('ichTrauMirDasZu.lobbyAndereWetten', { zahl })
        : a.gewettet.includes(ich)
          ? t('ichTrauMirDasZu.lobbyGewettet', { name: bieter, zahl })
          : t('ichTrauMirDasZu.wetteFrage', { name: bieter, zahl });
    return (
      <Block eng testID="itm-wartet">
        <ThemaBand titel={a.thema} uhr={uhr(`wetten-${a.nummer}`, ICH_TRAU.wetteMs)} />
        <Schrift art="ueberschrift" mittig testID="itm-wartet-text">
          {text}
        </Schrift>
      </Block>
    );
  }
  if (a.schritt === 'liefern') {
    return (
      <Block eng testID="itm-wartet">
        <ThemaBand
          oben={t('ichTrauMirDasZu.liefernOben', { name: bieter, zahl })}
          titel={a.thema}
          uhr={uhr(`liefern-${a.nummer}`, ICH_TRAU.liefernMs)}
        />
        <Schrift art="titel" mittig testID="itm-treffer">
          {t('ichTrauMirDasZu.stand', { treffer: a.treffer, zahl })}
        </Schrift>
        <EingabenListe offen={a} />
      </Block>
    );
  }
  return null;
}
