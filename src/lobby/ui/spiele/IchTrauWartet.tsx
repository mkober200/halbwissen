import { useTranslation } from 'react-i18next';

import type { ansicht as ichTrauAnsicht } from '@/games/ichTrauMirDasZu/logic';
import { EingabenListe, GebotsMarken, ThemaBand } from '@/games/ichTrauMirDasZu/ui/IchTrauRunde';
import { spielerMitId, Block } from '@/partie/ui/gemeinsam';
import { Schrift } from '@/ui/Schrift';

import type { WartetProps } from '../LobbySpiel';

/**
 * Ich trau mir das zu, wenn man gerade nichts eingeben muss (DECISIONS.md „Ich trau mir das zu
 * in der Lobby“): beim Bieten die Gebote, beim Wetten die Frage, beim Liefern die Treffer live.
 * Nur aus der öffentlichen Sicht, damit es auch für Zuschauer und den großen Bildschirm reicht:
 * Fremde Einsätze und die Antwortliste stehen hier nie. Die Uhr des Hosts steht darunter bei
 * „noch dran“ (`Warten`), hier keine zweite (Lobby-Test 23.12.).
 */
export function IchTrauWartet({ ansicht, ich, spieler }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as ReturnType<typeof ichTrauAnsicht>;
  const zahl = a.gebot?.zahl ?? 0;
  const bieter = a.gebot ? spielerMitId(spieler, a.gebot.von).name : '';

  if (a.schritt === 'bieten') {
    return (
      <Block eng testID="itm-wartet">
        <ThemaBand titel={a.thema} uhr={null} />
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
        <ThemaBand titel={a.thema} uhr={null} />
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
          uhr={null}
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
