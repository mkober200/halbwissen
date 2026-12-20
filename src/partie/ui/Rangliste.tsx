import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { Spieler, SpielerId } from '@/engine/typen';
import { ChipAnzeige } from '@/ui/ChipAnzeige';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';
import { ChipDelta } from './gemeinsam';
import { SpielerZeile, stimmungFuer } from './SpielerZeile';

export type RanglistenEintrag = {
  spieler: Spieler;
  platz: number;
  delta?: number;
  zusatz?: string;
};

/** Plätze nach Chips; Gleichstand teilt sich den Platz. */
export function plaetzeNachChips(
  spieler: readonly Spieler[],
): { spieler: Spieler; platz: number }[] {
  const sortiert = [...spieler].sort((a, b) => b.chips - a.chips);
  return sortiert.map((s) => ({
    spieler: s,
    platz: sortiert.findIndex((x) => x.chips === s.chips) + 1,
  }));
}

/** Rangliste mit Platz, Avatar, Name, Chips und optional der Veränderung (SPEC 4.4). */
export function Rangliste({
  eintraege,
  hervorheben,
}: {
  eintraege: readonly RanglistenEintrag[];
  hervorheben?: ReadonlySet<SpielerId>;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.liste} accessibilityRole="list">
      {eintraege.map((e) => (
        <SpielerZeile
          key={e.spieler.id}
          name={e.spieler.name}
          avatar={e.spieler.avatar}
          zusatz={e.zusatz}
          hervorgehoben={hervorheben?.has(e.spieler.id)}
          stimmung={stimmungFuer(e.delta)}
          testID={`rang-${e.spieler.id}`}
          vorne={
            <Schrift
              art="ueberschrift"
              style={styles.platz}
              accessibilityLabel={t('partie.platz', { platz: e.platz })}
            >
              {e.platz}.
            </Schrift>
          }
          hinten={
            <View style={styles.chips}>
              <ChipAnzeige betrag={e.spieler.chips} />
              {e.delta !== undefined ? <ChipDelta betrag={e.delta} /> : null}
            </View>
          }
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  liste: { gap: abstand.s },
  platz: { minWidth: 32 },
  chips: { alignItems: 'flex-end', gap: abstand.xs },
});
