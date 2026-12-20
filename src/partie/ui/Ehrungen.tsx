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
import { useBewegungReduziert } from '@/ui/zugang';
import { BandBlock } from './gemeinsam';

/** Abstand, in dem die Ehrungen nacheinander erscheinen. */
export const EHRUNG_ABSTAND_MS = 900;

/**
 * Ehrungen nach dem Podium (DECISIONS.md „Ehrungen nach dem Podium“): Die Awards erscheinen
 * nacheinander als Karten. Mit „Bewegung reduzieren“ stehen alle sofort da.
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
      sichtbar === 0 ? 300 : EHRUNG_ABSTAND_MS,
    );
    return () => clearTimeout(timer);
  }, [sichtbar, awards.length]);

  return (
    <View style={styles.block} testID="ehrungen">
      <BandBlock>
        <Schrift art="titel" mittig accessibilityRole="header">
          {t('ehrungen.titel')}
        </Schrift>
      </BandBlock>
      {awards.length === 0 ? <Schrift gedaempft>{t('ehrungen.keine')}</Schrift> : null}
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
      <Symbol size={32} weight={SYMBOL_GEWICHT} color={farben.akzent} />
      <View style={styles.flex}>
        <Schrift art="etikett" gedaempft>
          {t(`ehrungen.${award.typ}.name`)}
        </Schrift>
        <Schrift art="ueberschrift" numberOfLines={1}>
          {name}
        </Schrift>
        <Schrift art="klein" gedaempft>
          {t(`ehrungen.${award.typ}.text`, {
            count: award.wert,
            anzahl: formatiereZahl(award.wert),
          })}
        </Schrift>
      </View>
      <Avatar wahl={avatar} groesse={44} />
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
    padding: abstand.m,
    borderWidth: 1,
    borderRadius: radius.klein,
  },
});
