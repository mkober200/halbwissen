import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { eigeneZuege, type HoeherOderTieferZustand } from '@/games/hoeherOderTiefer/logic';
import { Werte } from '@/games/hoeherOderTiefer/ui/HoeherOderTieferRunde';
import { ErgebnisKopf, FrageKopf } from '@/partie/ui/gemeinsam';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';

import type { WartetProps } from '../LobbySpiel';

/**
 * Höher oder tiefer, während andere noch ihre Serie spielen (DECISIONS.md „Höher oder tiefer in
 * der Lobby: jeder spielt seine Serie“): nur das eigene Ende der Serie, keine Zwischenstände der
 * anderen. Zuschauer sehen nur, dass gespielt wird.
 */
export function HoeherOderTieferWartet({ ansicht, zustand, ich }: WartetProps) {
  const { t } = useTranslation();
  const schritt = (ansicht as { schritt?: string } | null)?.schritt;
  if (schritt !== 'vergleich') return null;
  const z = zustand as HoeherOderTieferZustand | null;
  const letzter = z ? eigeneZuege(z, ich).at(-1) : undefined;
  if (!z || !letzter) {
    return (
      <View style={styles.block} testID="hot-wartet">
        <FrageKopf frage={t('hoeherOderTiefer.lobbyZuschauen')} />
      </View>
    );
  }
  const serie = z.serien[ich] ?? 0;
  const antwort = letzter.antworten[ich] ?? null;
  const titel =
    letzter.raus.length === 0
      ? t('hoeherOderTiefer.eigeneSerieGeschafft', { serie })
      : antwort === null
        ? t('hoeherOderTiefer.eigeneSerieKeineAntwort', { serie })
        : t('hoeherOderTiefer.eigeneSerieRaus', { serie });
  return (
    <View style={styles.block} testID="hot-wartet">
      <ErgebnisKopf frage={letzter.vergleich.frage} wert={titel} klein />
      <Werte vergleich={letzter.vergleich} loesung={letzter.loesung} gewaehlt={antwort} />
      <Schrift art="klein" gedaempft mittig>
        {t('hoeherOderTiefer.wartenAufAndere')}
      </Schrift>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
});
