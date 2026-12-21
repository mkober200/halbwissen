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
import { useZumEnde } from '@/ui/Scrollflaeche';
import { useBewegungReduziert } from '@/ui/zugang';

/** Abstand, in dem die Ehrungen nacheinander erscheinen. */
export const EHRUNG_ABSTAND_MS = 900;
/** Pause nach dem Sieger, bevor die erste Ehrung erscheint. */
export const EHRUNG_START_MS = 1000;

/**
 * Ehrungen unter dem Podium (DECISIONS.md „Rollen mit dem Podium, etwa fünf“): Die Rollen
 * erscheinen nacheinander als schmale Karten, die Fläche scrollt mit. Mit „Bewegung
 * reduzieren“ stehen alle sofort da.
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
  const zumEnde = useZumEnde();
  const [sichtbar, setSichtbar] = useState(reduziert ? awards.length : 0);

  useEffect(() => {
    if (sichtbar >= awards.length) return;
    const timer = setTimeout(
      () => setSichtbar((n) => n + 1),
      sichtbar === 0 ? EHRUNG_START_MS : EHRUNG_ABSTAND_MS,
    );
    return () => clearTimeout(timer);
  }, [sichtbar, awards.length]);

  // Jede neue Ehrung soll man sehen, auch wenn sie unter dem Bildschirmrand landet.
  useEffect(() => {
    if (sichtbar === 0 || reduziert) return;
    const timer = setTimeout(zumEnde, 80);
    return () => clearTimeout(timer);
  }, [sichtbar, reduziert, zumEnde]);

  return (
    <View style={styles.block} testID="ehrungen">
      <Schrift art="ueberschrift" mittig accessibilityRole="header">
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
  const da = useSharedValue(reduziert ? 1 : 0);
  useEffect(() => {
    da.set(withTiming(1, { duration: reduziert ? 0 : 400 }));
  }, [da, reduziert]);
  const stil = useAnimatedStyle(() => ({
    opacity: da.get(),
    transform: [{ translateY: (1 - da.get()) * 24 }, { scale: 0.92 + 0.08 * da.get() }],
  }));
  const Symbol = AWARD_SYMBOL[award.typ];
  return (
    <Animated.View
      style={[styles.karte, { backgroundColor: farben.flaeche, borderColor: farben.linien }, stil]}
      testID={`ehrung-${award.typ}`}
      accessible
      accessibilityLabel={`${t(`ehrungen.${award.typ}.name`)}: ${name}`}
    >
      <Symbol size={28} weight={SYMBOL_GEWICHT} color={farben.akzent} />
      <View style={styles.flex}>
        <Schrift art="ueberschrift" numberOfLines={1}>
          {t(`ehrungen.${award.typ}.name`)}
        </Schrift>
        <Schrift art="klein" gedaempft>
          {t('ehrungen.wer', {
            name,
            text: t(`ehrungen.${award.typ}.text`, {
              count: award.wert,
              anzahl: formatiereZahl(award.wert),
            }),
          })}
        </Schrift>
      </View>
      <Avatar wahl={avatar} groesse={40} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.s },
  flex: { flex: 1 },
  karte: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    paddingVertical: abstand.s,
    paddingHorizontal: abstand.m,
    borderWidth: 1,
    borderRadius: radius.klein,
  },
});
