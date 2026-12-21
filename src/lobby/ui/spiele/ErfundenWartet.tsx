import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import type { ansicht as erfundenAnsicht, Option } from '@/games/erfundeneWahrheit/logic';
import { BandBlock, spielerMitId } from '@/partie/ui/gemeinsam';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';

import type { WartetProps } from '../LobbySpiel';

const BUCHSTABEN = ['A', 'B', 'C'] as const;

type Eigenes = { optionen?: Option[]; wahlen?: Record<SpielerId, number | null> } | null;

/**
 * Erfundene Wahrheit, während andere noch dran sind (DECISIONS.md „Erfundene Wahrheit in der
 * Lobby“): der Begriff, und wer gerade erfindet. Beim Wählen sieht der Erfinder seine eigene
 * Erfindung, wer schon gewählt hat, seine Wahl. Welche Bedeutung wahr ist, steht hier nie.
 */
export function ErfundenWartet({ ansicht, zustand, ich, spieler }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as ReturnType<typeof erfundenAnsicht>;
  const eigenes = zustand as Eigenes;
  if (!a.begriff) return null;
  const erfinder = a.erfinderId ? spielerMitId(spieler, a.erfinderId).name : '';
  const erfindung = eigenes?.optionen?.find((o) => o.art === 'erfunden')?.text ?? null;
  const wahl = eigenes?.wahlen && ich in eigenes.wahlen ? eigenes.wahlen[ich] : undefined;
  return (
    <View style={styles.block} testID="erfunden-wartet">
      <BandBlock>
        <Schrift art="etikett">
          {t('erfundeneWahrheit.lobbyBegriff', { nummer: a.nummer, anzahl: a.anzahl })}
        </Schrift>
        <Schrift art="ueberschrift">{a.begriff}</Schrift>
      </BandBlock>
      {a.schritt === 'erfinden' ? (
        <Schrift mittig testID="erfunden-erfindet">
          {t('erfundeneWahrheit.lobbyErfindet', { name: erfinder })}
        </Schrift>
      ) : ich === a.erfinderId ? (
        <View style={styles.eigenes}>
          <Schrift art="klein" gedaempft>
            {t('erfundeneWahrheit.lobbyAndereWaehlen')}
          </Schrift>
          <Schrift art="textFett" accessibilityLiveRegion="polite" testID="erfunden-eigenes">
            {erfindung === null
              ? t('erfundeneWahrheit.lobbyKeineErfindung')
              : t('erfundeneWahrheit.lobbyDeineErfindung', { text: erfindung })}
          </Schrift>
        </View>
      ) : wahl !== undefined ? (
        <View style={styles.eigenes}>
          <Schrift art="ueberschrift" accessibilityLiveRegion="polite" testID="erfunden-wahl">
            {wahl === null
              ? t('erfundeneWahrheit.lobbyKeineWahl')
              : t('erfundeneWahrheit.lobbyDeineWahl', { buchstabe: BUCHSTABEN[wahl] ?? '' })}
          </Schrift>
          {wahl !== null ? <Schrift>{a.bedeutungen[wahl] ?? ''}</Schrift> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  eigenes: { gap: abstand.xs },
});
