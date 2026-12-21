import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { vergebeAwards } from '@/engine/awards';
import type { PartieZustand } from '@/engine/partie';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { abstand } from '@/ui/tokens';
import { Ehrungen } from './Ehrungen';
import { spielerMitId } from './gemeinsam';
import { Podium, PODIUM_ABLAUF } from './Podium';
import { Rangliste } from './Rangliste';

/**
 * Endstand (SPEC 4.5) mit Siegerehrung (DECISIONS.md): Podium mit Platz 3, 2 und 1, dann der
 * Sieger groß, darunter die übrigen Plätze und die Ehrungen des Abends. „Revanche“ und „Zum
 * Start“ sind immer da.
 */
export function Endstand({
  zustand: z,
  onRevanche,
  onZumStart,
}: {
  zustand: PartieZustand;
  /** Ohne Angabe gibt es den Knopf nicht: In der Lobby startet nur der Host die Revanche. */
  onRevanche?: () => void;
  onZumStart: () => void;
}) {
  const { t } = useTranslation();
  const [stufe, setStufe] = useState(0);
  const [alle, setAlle] = useState(false);
  const awards = useMemo(
    () => vergebeAwards(z.statistik, z.endstand ?? []),
    [z.statistik, z.endstand],
  );
  const meldeStufe = useCallback((neu: number) => setStufe(neu), []);

  const plaetze = [...(z.endstand ?? [])]
    .sort((a, b) => a.platz - b.platz)
    .map((p) => ({ spieler: spielerMitId(z.spieler, p.spieler), platz: p.platz }));
  // Jeder Platz ist genau einmal vergeben (DECISIONS.md „Keine geteilten Plätze“).
  const sieger = plaetze[0]?.spieler;
  const podium = plaetze.slice(0, 3);
  const rest = plaetze.slice(3);
  // Erst wenn der Turm von Platz 1 steht, wird der Sieger genannt.
  const fertig = stufe >= PODIUM_ABLAUF.length;

  return (
    <View style={styles.block} testID="endstand">
      <Podium eintraege={podium} onStufe={meldeStufe} />
      {fertig ? (
        <Schrift art="titel" mittig accessibilityRole="header" testID="sieger">
          {t('partie.gewinnt', { name: sieger?.name ?? '' })}
        </Schrift>
      ) : null}
      {/* Ab Platz 4 per Knopf, damit Podium und Rollen auf einen Bildschirm passen
          (DECISIONS.md „Rollen mit dem Podium, etwa fünf“). */}
      {fertig && alle ? <Rangliste eintraege={rest} /> : null}
      {fertig && rest.length > 0 ? (
        <Knopf
          art="text"
          titel={alle ? t('podium.weniger') : t('podium.ganzeRangliste')}
          onPress={() => setAlle(!alle)}
          testID="ganze-rangliste"
        />
      ) : null}
      {/* Die Rollen erscheinen gleich mit dem Podium, darunter (DECISIONS.md „Rollen mit dem Podium, etwa fünf“). */}
      {fertig ? <Ehrungen awards={awards} spieler={z.spieler} /> : null}
      {/* Nach dem Podium stehen Revanche und Zum Start nebeneinander. */}
      <View style={fertig ? styles.zeile : styles.knoepfe}>
        {/* In der Lobby startet nur der Host die Revanche. */}
        {onRevanche ? (
          <Knopf
            art={fertig ? 'zweit' : undefined}
            titel={t('partie.revanche')}
            symbol={symbol.revanche}
            onPress={onRevanche}
            kompakt={fertig}
            style={fertig ? styles.flex : undefined}
            testID="revanche"
          />
        ) : null}
        <Knopf
          art="zweit"
          titel={t('partie.zumStart')}
          symbol={symbol.zumStart}
          onPress={onZumStart}
          kompakt={fertig}
          style={fertig ? styles.flex : undefined}
          testID="zum-start"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.s },
  knoepfe: { gap: abstand.s, marginTop: abstand.s },
  zeile: { flexDirection: 'row', gap: abstand.s, marginTop: abstand.s },
  flex: { flex: 1 },
});
