import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import type { ansicht as erfundenAnsicht, Option } from '@/games/erfundeneWahrheit/logic';
import { BandBlock, Block } from '@/partie/ui/gemeinsam';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';

import type { WartetProps } from '../LobbySpiel';

const BUCHSTABEN = ['A', 'B', 'C'] as const;

type Eigenes = {
  optionen?: Option[];
  wahlen?: Record<SpielerId, number | null>;
  begriffe?: { begriff: string }[];
  erfindungen?: Record<string, string | null>;
} | null;

/**
 * Erfundene Wahrheit, während andere noch dran sind (DECISIONS.md „Erfundene Wahrheit: jeder
 * erfindet zu seinem Wort“): Beim Schreiben sieht, wer schon fertig ist, sein Wort und seine
 * Erfindung. Beim Wählen sieht der Schreiber seine eigene Erfindung, wer schon gewählt hat, seine
 * Wahl. Welche Bedeutung wahr ist, steht hier nie.
 */
export function ErfundenWartet({ ansicht, zustand, ich }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as ReturnType<typeof erfundenAnsicht>;
  const eigenes = zustand as Eigenes;
  if (a.schritt === 'erfinden') {
    // Die eigene Erfindung im laufenden Block (das Handy bekommt nur die eigenen).
    const meine = Object.keys(eigenes?.erfindungen ?? {})
      .map(Number)
      .filter((j) => j >= a.nummer - 1)
      .sort((x, y) => y - x)[0];
    const text = meine === undefined ? undefined : eigenes?.erfindungen?.[String(meine)];
    const wort = meine === undefined ? '' : (eigenes?.begriffe?.[meine]?.begriff ?? '');
    return (
      <Block testID="erfunden-wartet">
        <BandBlock>
          <Schrift art="ueberschrift">{wort || t('erfundeneWahrheit.lobbyAlleSchreiben')}</Schrift>
        </BandBlock>
        {text === undefined ? (
          <Schrift mittig testID="erfunden-erfindet">
            {t('erfundeneWahrheit.lobbyErfinden')}
          </Schrift>
        ) : (
          <View style={styles.eigenes}>
            <Schrift art="klein" gedaempft>
              {t('erfundeneWahrheit.lobbyAndereSchreiben')}
            </Schrift>
            <Schrift art="textFett" accessibilityLiveRegion="polite" testID="erfunden-eigenes">
              {text === null
                ? t('erfundeneWahrheit.lobbyKeineErfindung')
                : t('erfundeneWahrheit.lobbyDeineErfindung', { text })}
            </Schrift>
          </View>
        )}
      </Block>
    );
  }
  if (!a.begriff) return null;
  const erfindung = eigenes?.optionen?.find((o) => o.art === 'erfunden')?.text ?? null;
  const wahl = eigenes?.wahlen && ich in eigenes.wahlen ? eigenes.wahlen[ich] : undefined;
  return (
    <Block testID="erfunden-wartet">
      <BandBlock>
        <Schrift art="ueberschrift">{a.begriff}</Schrift>
      </BandBlock>
      {ich === a.erfinderId ? (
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
    </Block>
  );
}

const styles = StyleSheet.create({
  eigenes: { gap: abstand.xs },
});
