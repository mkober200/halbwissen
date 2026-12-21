import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { Award } from '@/engine/awards';
import type { Spieler } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { Schrift } from '@/ui/Schrift';
import { AWARD_SYMBOL, SYMBOL_GEWICHT } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, radius } from '@/ui/tokens';
import { formatiereZahl } from '@/ui/zahlen';
import { Taste } from '@/ui/Taste';
import { useBewegungReduziert } from '@/ui/zugang';
import { ChipInfoMarke } from './ChipInfo';

/** Abstand, in dem die Ehrungen nacheinander erscheinen. */
export const EHRUNG_ABSTAND_MS = 900;
/** Pause nach dem Sieger, bevor die erste Ehrung erscheint. */
export const EHRUNG_START_MS = 1000;

/**
 * Ehrungen unter dem Podium (DECISIONS.md „Rollen mit dem Podium, etwa fünf“): Die Rollen
 * erscheinen nacheinander als einzeilige Karten, damit alles ohne Scrollen auf den Bildschirm
 * passt. Antippen zeigt, wofür es die Rolle gab. Mit „Bewegung reduzieren“ stehen alle sofort da.
 */
export function Ehrungen({
  awards,
  spieler,
}: {
  awards: readonly Award[];
  spieler: readonly Spieler[];
}) {
  const { t } = useTranslation();
  const reduziert = useBewegungReduziert();
  const [sichtbar, setSichtbar] = useState(reduziert ? awards.length : 0);

  useEffect(() => {
    if (sichtbar >= awards.length) return;
    const timer = setTimeout(
      () => setSichtbar((n) => n + 1),
      sichtbar === 0 ? EHRUNG_START_MS : EHRUNG_ABSTAND_MS,
    );
    return () => clearTimeout(timer);
  }, [sichtbar, awards.length]);

  return (
    <View style={styles.block} testID="ehrungen">
      <Schrift art="etikett" gedaempft mittig accessibilityRole="header">
        {t('ehrungen.titel')}
      </Schrift>
      {awards.length === 0 ? (
        <Schrift gedaempft mittig>
          {t('ehrungen.keine')}
        </Schrift>
      ) : null}
      {awards.slice(0, sichtbar).map((a) => {
        const s = spieler.find((x) => x.id === a.spieler);
        return (
          <AwardKarte
            key={a.typ}
            award={a}
            name={s?.name ?? '?'}
            avatar={s?.avatar ?? null}
            reduziert={reduziert}
          />
        );
      })}
    </View>
  );
}

function AwardKarte({
  award,
  name,
  avatar,
  reduziert,
}: {
  award: Award;
  name: string;
  avatar: Spieler['avatar'];
  reduziert: boolean;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const [offen, setOffen] = useState(false);
  const da = useSharedValue(reduziert ? 1 : 0);
  useEffect(() => {
    da.set(withTiming(1, { duration: reduziert ? 0 : 400 }));
  }, [da, reduziert]);
  const stil = useAnimatedStyle(() => ({
    opacity: da.get(),
    transform: [{ translateY: (1 - da.get()) * 24 }, { scale: 0.92 + 0.08 * da.get() }],
  }));
  const Symbol = AWARD_SYMBOL[award.typ];
  const rolle = t(`ehrungen.${award.typ}.name`);
  const erklaerung = t('ehrungen.wer', {
    name,
    text: t(`ehrungen.${award.typ}.text`, {
      count: award.wert,
      anzahl: formatiereZahl(award.wert),
    }),
  });
  return (
    <Animated.View style={stil}>
      {/* Eine Zeile pro Rolle, damit Podium und Rollen auf einen Bildschirm passen. Antippen zeigt,
          wofür es die Rolle gab (DECISIONS.md „Rollen mit dem Podium, etwa fünf“). */}
      <Taste
        onPress={() => setOffen(!offen)}
        style={[styles.karte, { backgroundColor: farben.flaeche, borderColor: farben.linien }]}
        testID={`ehrung-${award.typ}`}
        accessibilityRole="button"
        accessibilityState={{ expanded: offen }}
        accessibilityLabel={`${rolle}: ${erklaerung}`}
      >
        <View style={styles.zeile}>
          <Symbol size={24} weight={SYMBOL_GEWICHT} color={farben.akzent} />
          <Schrift art="textFett" numberOfLines={1} style={styles.rolle}>
            {rolle}
          </Schrift>
          <Schrift numberOfLines={1} style={styles.name}>
            {name}
          </Schrift>
          <View>
            <Avatar wahl={avatar} groesse={30} />
            <ChipInfoMarke />
          </View>
        </View>
        {offen ? (
          <Schrift art="klein" gedaempft testID={`ehrung-${award.typ}-text`}>
            {erklaerung}
          </Schrift>
        ) : null}
      </Taste>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.xs },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  rolle: { flexShrink: 0 },
  name: { flex: 1, textAlign: 'right' },
  karte: {
    gap: abstand.xs,
    paddingVertical: abstand.xs,
    paddingHorizontal: abstand.m,
    borderWidth: 1,
    borderRadius: radius.klein,
  },
});
