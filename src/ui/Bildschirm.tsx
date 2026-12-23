import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bandbogen, BandFarbeProvider, INHALT_MAX, useBandMasse } from './Kopfband';
import { Schrift, SchriftFarbeProvider } from './Schrift';
import { Scrollflaeche } from './Scrollflaeche';
import { SYMBOL_GEWICHT, symbol } from './symbole';
import { useTheme } from './theme';
import { abstand, akzentFlaeche, textAufFlaeche, TIPPFLAECHE_MIN } from './tokens';
import { Taste } from './Taste';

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
  /** Titel im Kopfband etwas tiefer, mit mehr Luft nach oben (Lars 23.12.2026, „Modus wählen“). */
  kopfTiefer?: boolean;
  testID?: string;
};

/**
 * Grundgerüst aller Bildschirme außerhalb der Partie: rotes Kopfband mit Bogen wie auf dem
 * Startbildschirm, darauf „Zurück“ und der Titel groß in Weiß, darunter scrollbarer Inhalt,
 * max. 560 pt breit (DECISIONS.md „Menüs im neuen Design“).
 */
export function Bildschirm({
  children,
  titel,
  onZurueck,
  links,
  rechts,
  unten,
  mittig,
  kopfTiefer,
  testID,
}: Props) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const rand = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const masse = useBandMasse();
  const Zurueck = symbol.zurueck;
  const band = akzentFlaeche;
  const mitKopf = titel !== undefined || onZurueck !== undefined || !!links || !!rechts;

  return (
    <BandFarbeProvider value={band}>
      <View style={[styles.wurzel, { backgroundColor: farben.hintergrund }]} testID={testID}>
        <View style={{ backgroundColor: mitKopf ? band.basis : undefined, paddingTop: rand.top }}>
          {mitKopf ? (
            <SchriftFarbeProvider value={textAufFlaeche}>
              <View style={[styles.kopf, kopfTiefer && styles.kopfTiefer]}>
                {onZurueck ? (
                  <Taste
                    accessibilityRole="button"
                    accessibilityLabel={t('allgemein.zurueck')}
                    onPress={onZurueck}
                    hitSlop={abstand.s}
                    style={({ pressed }) => [styles.zurueck, pressed && styles.gedrueckt]}
                    testID="zurueck"
                  >
                    <View style={[styles.kreis, { backgroundColor: band.kante }]}>
                      <Zurueck size={24} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
                    </View>
                  </Taste>
                ) : null}
                {titel ? (
                  <View accessible accessibilityRole="header" style={styles.titel}>
                    <Schrift
                      art="titel"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.6}
                    >
                      {titel}
                    </Schrift>
                  </View>
                ) : (
                  <View style={styles.titel}>{links}</View>
                )}
                {rechts}
              </View>
            </SchriftFarbeProvider>
          ) : null}
        </View>
        <Scrollflaeche
          contentContainerStyle={[
            styles.inhalt,
            mitKopf && { paddingTop: masse.abstand + abstand.s },
            !unten && { paddingBottom: abstand.l + rand.bottom },
            mittig && styles.mittig,
          ]}
        >
          {mitKopf ? (
            <View
              pointerEvents="none"
              style={[styles.bogen, { left: -Math.max(0, (width - INHALT_MAX) / 2) }]}
            >
              <Bandbogen farbe={band.basis} breite={width} tiefe={masse.bogen} />
            </View>
          ) : null}
          {children}
        </Scrollflaeche>
        {unten ? (
          <View style={[styles.unten, { paddingBottom: abstand.m + rand.bottom }]}>{unten}</View>
        ) : null}
      </View>
    </BandFarbeProvider>
  );
}

const styles = StyleSheet.create({
  wurzel: { flex: 1 },
  kopf: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    paddingHorizontal: abstand.m,
    paddingBottom: abstand.xs,
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    width: '100%',
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
  kopfTiefer: { paddingTop: abstand.xl },
  zurueck: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -abstand.xs,
  },
  /** Dunklerer roter Kreis wie die Knöpfe oben auf dem Startbildschirm. */
  kreis: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gedrueckt: { opacity: 0.6 },
  titel: { flex: 1 },
  bogen: { position: 'absolute', top: 0 },
  inhalt: {
    flexGrow: 1,
    padding: abstand.l,
    gap: abstand.l,
    width: '100%',
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
  mittig: { justifyContent: 'center' },
  unten: {
    gap: abstand.s,
    paddingHorizontal: abstand.l,
    paddingTop: abstand.s,
    width: '100%',
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
});
