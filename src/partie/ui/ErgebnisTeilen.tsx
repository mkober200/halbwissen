import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

import type { Award } from '@/engine/awards';
import type { Spieler } from '@/engine/typen';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand } from '@/ui/tokens';
import { type BildPlatz, type BildRef, ErgebnisBild } from './ErgebnisBild';

/** Teilen gibt es nur auf dem Handy; die Web-Fassung hat kein Teilen-Fenster für Bilder. */
export const TEILEN_MOEGLICH = Platform.OS !== 'web';

/**
 * Nimmt das Bild auf und öffnet das Teilen-Fenster des Handys (DECISIONS.md „Ergebnis-Bild zum
 * Teilen“). Das Bild entsteht nur auf dem Gerät und geht nur dorthin, wo man es selbst hinschickt.
 */
export async function teileBild(bild: BildRef, dialogTitel: string): Promise<void> {
  const uri = await captureRef(bild, { format: 'png', quality: 1, result: 'tmpfile' });
  await Sharing.shareAsync(uri, {
    mimeType: 'image/png',
    UTI: 'public.png',
    dialogTitle: dialogTitel,
  });
}

/**
 * Knopf „Ergebnis teilen“ unter der Siegerehrung. Er öffnet eine Vorschau mit dem Bild, damit
 * alle sehen, was verschickt wird; erst „Teilen“ öffnet das Teilen-Fenster.
 */
export function ErgebnisTeilen({
  plaetze,
  awards,
  spieler,
}: {
  plaetze: readonly BildPlatz[];
  awards: readonly Award[];
  spieler: readonly Spieler[];
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const rand = useSafeAreaInsets();
  const [offen, setOffen] = useState(false);
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState(false);
  const [datum] = useState(() => new Date());
  const bild = useRef<BildRef>(null);

  if (!TEILEN_MOEGLICH) return null;

  const teilen = async () => {
    if (!bild.current || laeuft) return;
    setLaeuft(true);
    setFehler(false);
    try {
      await teileBild(bild.current, t('ergebnisBild.teilenTitel'));
    } catch {
      setFehler(true);
    } finally {
      setLaeuft(false);
    }
  };

  return (
    <>
      <Knopf
        art="zweit"
        titel={t('ergebnisBild.knopf')}
        symbol={symbol.teilen}
        kompakt
        onPress={() => {
          setFehler(false);
          setOffen(true);
        }}
        testID="ergebnis-teilen"
      />
      <Modal
        visible={offen}
        animationType="slide"
        onRequestClose={() => setOffen(false)}
        statusBarTranslucent
      >
        <View
          style={[
            styles.fenster,
            {
              backgroundColor: farben.hintergrund,
              paddingTop: rand.top,
              paddingBottom: rand.bottom,
            },
          ]}
          testID="ergebnis-vorschau"
        >
          <ScrollView contentContainerStyle={styles.inhalt}>
            <View style={[styles.rahmen, { borderColor: farben.linien }]}>
              <ErgebnisBild
                ref={bild}
                plaetze={plaetze}
                awards={awards}
                spieler={spieler}
                datum={datum}
              />
            </View>
          </ScrollView>
          <View style={styles.knoepfe}>
            {fehler ? (
              <Schrift mittig testID="ergebnis-fehler">
                {t('ergebnisBild.fehler')}
              </Schrift>
            ) : null}
            <Knopf
              titel={t('ergebnisBild.teilen')}
              symbol={symbol.teilen}
              onPress={() => void teilen()}
              testID="ergebnis-teilen-los"
            />
            <Knopf
              art="zweit"
              titel={t('ergebnisBild.schliessen')}
              onPress={() => setOffen(false)}
              testID="ergebnis-schliessen"
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fenster: { flex: 1 },
  inhalt: { padding: abstand.m },
  rahmen: { borderWidth: 1, alignSelf: 'center', width: '100%', maxWidth: 422 },
  knoepfe: { gap: abstand.s, paddingHorizontal: abstand.m, paddingTop: abstand.s },
});
