import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ZUSATZPAKETE } from '../entitlements';
import { Karte } from '../ui/Karte';
import { Knopf } from '../ui/Knopf';
import { Schrift } from '../ui/Schrift';
import { useTheme } from '../ui/theme';
import { abstand } from '../ui/tokens';
import { useWerbeEbene } from './ebene';
import { istOnline } from './netz';

/**
 * Liegt über allem, wenn nach der Partie keine Werbung kam (DECISIONS.md „Werbung ohne Internet:
 * eigene Werbung und Grenze“): die eigene Werbung für die Vollversion oder „Kurz online gehen“.
 * Einmal in der obersten Ebene (app/_layout.tsx).
 */
export function WerbeEbene() {
  const { eigene, grenze } = useWerbeEbene();
  if (grenze) return <OnlineGrenze antworte={grenze} />;
  if (eigene) return <EigeneWerbung antworte={eigene} />;
  return null;
}

function EigeneWerbung({ antworte }: { antworte: (a: 'weiter' | 'vollversion') => void }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  return (
    <View style={[styles.ebene, { backgroundColor: farben.hintergrund }]} testID="eigene-werbung">
      <SafeAreaView style={styles.mitte}>
        <Karte style={styles.karte}>
          <Schrift art="titel" mittig accessibilityRole="header">
            {t('werbung.eigeneTitel')}
          </Schrift>
          <Schrift mittig>{t('werbung.eigeneText', { anzahl: ZUSATZPAKETE.length })}</Schrift>
        </Karte>
        <Knopf
          titel={t('werbung.schliessen')}
          onPress={() => antworte('weiter')}
          testID="eigene-werbung-weiter"
        />
        <Knopf
          art="text"
          titel={t('werbung.zurVollversion')}
          onPress={() => antworte('vollversion')}
          testID="eigene-werbung-vollversion"
        />
      </SafeAreaView>
    </View>
  );
}

function OnlineGrenze({
  antworte,
}: {
  antworte: (a: 'online' | 'zurueck' | 'vollversion') => void;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const [prueft, setPrueft] = useState(false);
  const [immerNoch, setImmerNoch] = useState(false);
  const pruefe = async () => {
    setPrueft(true);
    const online = await istOnline();
    setPrueft(false);
    if (online) antworte('online');
    else setImmerNoch(true);
  };
  return (
    <View style={[styles.ebene, { backgroundColor: farben.hintergrund }]} testID="online-grenze">
      <SafeAreaView style={styles.mitte}>
        <Karte style={styles.karte}>
          <Schrift art="titel" mittig accessibilityRole="header">
            {t('werbung.grenzeTitel')}
          </Schrift>
          <Schrift mittig>{t('werbung.grenzeText')}</Schrift>
          {immerNoch ? (
            <Schrift art="textFett" mittig testID="online-grenze-offline">
              {t('werbung.grenzeImmerNoch')}
            </Schrift>
          ) : null}
        </Karte>
        <Knopf
          titel={t('werbung.grenzePruefen')}
          deaktiviert={prueft}
          onPress={() => void pruefe()}
          testID="online-grenze-pruefen"
        />
        <Knopf
          art="zweit"
          titel={t('werbung.zurVollversion')}
          onPress={() => antworte('vollversion')}
          testID="online-grenze-vollversion"
        />
        <Knopf
          art="text"
          titel={t('werbung.grenzeZurueck')}
          onPress={() => antworte('zurueck')}
          testID="online-grenze-zurueck"
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  ebene: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  mitte: { flex: 1, justifyContent: 'center', padding: abstand.l, gap: abstand.l },
  karte: { padding: abstand.l, gap: abstand.m },
});
