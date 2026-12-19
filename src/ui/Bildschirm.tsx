import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Schrift } from './Schrift';
import { SYMBOL_GEWICHT, symbol } from './symbole';
import { useTheme } from './theme';
import { abstand, TIPPFLAECHE_MIN } from './tokens';

type Props = {
  children: ReactNode;
  /** Titel oben. Ohne Titel gibt es keine Kopfzeile. */
  titel?: string;
  /** Zeigt links oben „Zurück“. */
  onZurueck?: () => void;
  /** Inhalt links in der Kopfzeile statt eines Titels, z. B. das Logo. */
  links?: ReactNode;
  /** Platz rechts oben in der Kopfzeile, z. B. für einen Symbol-Knopf. */
  rechts?: ReactNode;
  /** Feste Leiste unten, z. B. für die Hauptaktion. */
  unten?: ReactNode;
  /** Inhalt senkrecht mittig, wenn er kürzer ist als der Bildschirm. */
  mittig?: boolean;
  testID?: string;
};

/** Grundgerüst aller Bildschirme: sicherer Bereich, Kopfzeile, scrollbarer Inhalt, max. 560 pt breit. */
export function Bildschirm({
  children,
  titel,
  onZurueck,
  links,
  rechts,
  unten,
  mittig,
  testID,
}: Props) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const Zurueck = symbol.zurueck;

  return (
    <SafeAreaView style={[styles.wurzel, { backgroundColor: farben.hintergrund }]} testID={testID}>
      {titel !== undefined || onZurueck || links || rechts ? (
        <View style={styles.kopf}>
          {onZurueck ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('allgemein.zurueck')}
              onPress={onZurueck}
              hitSlop={abstand.s}
              style={styles.zurueck}
            >
              <Zurueck size={28} color={farben.text} weight={SYMBOL_GEWICHT} />
            </Pressable>
          ) : null}
          {titel ? (
            <View accessible accessibilityRole="header" style={styles.titel}>
              <Schrift art="ueberschrift" numberOfLines={1}>
                {titel}
              </Schrift>
            </View>
          ) : (
            <View style={styles.titel}>{links}</View>
          )}
          {rechts}
        </View>
      ) : null}
      <ScrollView
        contentContainerStyle={[styles.inhalt, mittig && styles.mittig]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {unten ? <View style={styles.unten}>{unten}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wurzel: { flex: 1 },
  kopf: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    paddingHorizontal: abstand.m,
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  zurueck: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -abstand.s,
  },
  titel: { flex: 1 },
  inhalt: {
    flexGrow: 1,
    padding: abstand.l,
    gap: abstand.l,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  mittig: { justifyContent: 'center' },
  unten: {
    paddingHorizontal: abstand.l,
    paddingBottom: abstand.m,
    paddingTop: abstand.s,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
});
