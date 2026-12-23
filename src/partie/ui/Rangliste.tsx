import { useTranslation } from 'react-i18next';
import { type LayoutRectangle, StyleSheet, View } from 'react-native';

import type { Spieler, SpielerId } from '@/engine/typen';
import { ChipAnzeige } from '@/ui/ChipAnzeige';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';
import { ChipDelta, useSehrEng } from './gemeinsam';
import { SpielerZeile, stimmungFuer } from './SpielerZeile';
import { ZWEI_SPALTEN_AB } from './zweiSpalten';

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
  onZeileLayout,
}: {
  eintraege: readonly RanglistenEintrag[];
  hervorheben?: ReadonlySet<SpielerId>;
  /** Meldet, wo jede Zeile steht, z. B. für die Taschendieb-Szene im Zwischenstand. */
  onZeileLayout?: (id: SpielerId, lage: LayoutRectangle) => void;
}) {
  const { t } = useTranslation();
  // Ab sieben Zeilen stehen Chips und Veränderung nebeneinander, damit die Liste auf den Bildschirm passt.
  // Ebenso, wenn der Bildschirm sonst nicht passt.
  const sehrEng = useSehrEng();
  const dicht = eintraege.length > DICHT_AB || sehrEng;
  // Große Runde auf einem sehr knapp gesetzten Bildschirm: Zeilen so flach wie möglich.
  const winzig = sehrEng && eintraege.length >= ZWEI_SPALTEN_AB;
  return (
    <View
      style={[styles.liste, dicht && styles.listeDicht, winzig && styles.listeWinzig]}
      accessibilityRole="list"
    >
      {eintraege.map((e) => {
        const zeile = (
          <SpielerZeile
            key={e.spieler.id}
            name={e.spieler.name}
            avatar={e.spieler.avatar}
            zusatz={e.zusatz}
            hervorgehoben={hervorheben?.has(e.spieler.id)}
            stimmung={stimmungFuer(e.delta)}
            testID={`rang-${e.spieler.id}`}
            winzig={winzig}
            vorne={
              <Schrift
                art={sehrEng ? 'textFett' : 'ueberschrift'}
                style={sehrEng ? styles.platzEng : styles.platz}
                accessibilityLabel={t('partie.platz', { platz: e.platz })}
              >
                {e.platz}.
              </Schrift>
            }
            hinten={
              <View style={dicht ? styles.chipsDicht : styles.chips}>
                <ChipAnzeige betrag={e.spieler.chips} />
                {e.delta !== undefined ? <ChipDelta betrag={e.delta} /> : null}
              </View>
            }
          />
        );
        return onZeileLayout ? (
          <View
            key={e.spieler.id}
            testID={`rang-lage-${e.spieler.id}`}
            onLayout={(ereignis) => onZeileLayout(e.spieler.id, ereignis.nativeEvent.layout)}
          >
            {zeile}
          </View>
        ) : (
          zeile
        );
      })}
    </View>
  );
}

/** Ab so vielen Zeilen wird die Rangliste enger gesetzt. */
export const DICHT_AB = 6;

const styles = StyleSheet.create({
  liste: { gap: abstand.s },
  listeDicht: { gap: abstand.xs },
  chipsDicht: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  listeWinzig: { gap: 3 },
  platz: { minWidth: 32 },
  platzEng: { minWidth: 24 },
  chips: { alignItems: 'flex-end', gap: abstand.xs },
});
