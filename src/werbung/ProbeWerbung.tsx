import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Karte } from '../ui/Karte';
import { Knopf } from '../ui/Knopf';
import { Schrift } from '../ui/Schrift';
import { useTheme } from '../ui/theme';
import { abstand } from '../ui/tokens';
import { useProbeWerbung } from './probe';

/**
 * Probe-Werbung in der Testversion (Expo Go): steht über allem an der Stelle, an der in der
 * echten App die Werbung von Google kommt. Einmal in der obersten Ebene (app/_layout.tsx).
 */
export function ProbeWerbung() {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const { offen, schliessen } = useProbeWerbung();
  if (!offen) return null;
  return (
    <View style={[styles.ebene, { backgroundColor: farben.hintergrund }]} testID="probe-werbung">
      <SafeAreaView style={styles.mitte}>
        <Karte style={styles.karte}>
          <Schrift art="titel" mittig accessibilityRole="header">
            {t('werbung.probeTitel')}
          </Schrift>
          <Schrift mittig>{t('werbung.probeText')}</Schrift>
        </Karte>
        <Knopf titel={t('werbung.schliessen')} onPress={schliessen} testID="probe-werbung-zu" />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  ebene: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  mitte: { flex: 1, justifyContent: 'center', padding: abstand.l, gap: abstand.l },
  karte: { padding: abstand.l, gap: abstand.m },
});
