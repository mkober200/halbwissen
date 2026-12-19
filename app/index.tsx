import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SAEULEN } from '@/engine/saeulen';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  radius,
  schatten,
  schriftfamilie,
  schriftgroesse,
  zeilenhoehe,
} from '@/ui/tokens';

export default function Startbildschirm() {
  const { t } = useTranslation();
  const { farben } = useTheme();

  return (
    <SafeAreaView style={[styles.wurzel, { backgroundColor: farben.hintergrund }]}>
      <ScrollView contentContainerStyle={styles.inhalt}>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.logo, { color: farben.text }]}
        >
          {t('app.name')}
        </Text>
        <Text style={[styles.slogan, { color: farben.textGedaempft }]}>{t('app.slogan')}</Text>

        <View
          style={[
            styles.karte,
            schatten.karte,
            { backgroundColor: farben.flaeche, borderColor: farben.linien },
          ]}
        >
          <Text accessibilityRole="header" style={[styles.kartentitel, { color: farben.text }]}>
            {t('start.saeulenTitel')}
          </Text>
          {SAEULEN.map((saeule) => (
            <View key={saeule} style={styles.saeulenZeile} testID={`saeule-${saeule}`}>
              <View style={[styles.saeulenMarke, { backgroundColor: farben.saeule[saeule] }]} />
              <Text style={[styles.saeulenName, { color: farben.text }]}>
                {t(`saeule.${saeule}`)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.chipZeile}>
          <View style={[styles.chip, { backgroundColor: farben.chips }]}>
            <View style={[styles.chipRing, { borderColor: farben.flaeche }]} />
          </View>
          <Text style={[styles.chipText, { color: farben.text }]}>{t('start.chips')}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const CHIP = 32;

const styles = StyleSheet.create({
  wurzel: {
    flex: 1,
  },
  inhalt: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: abstand.l,
    gap: abstand.l,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  logo: {
    fontFamily: schriftfamilie.titelExtra,
    fontSize: schriftgroesse.logo,
    lineHeight: schriftgroesse.logo * zeilenhoehe.titel,
    letterSpacing: 0.5,
  },
  slogan: {
    fontFamily: schriftfamilie.text,
    fontSize: schriftgroesse.text,
    lineHeight: schriftgroesse.text * zeilenhoehe.text,
    marginTop: -abstand.s,
  },
  karte: {
    borderWidth: 1,
    borderRadius: radius.karte,
    padding: abstand.l,
    gap: abstand.s,
  },
  kartentitel: {
    fontFamily: schriftfamilie.titel,
    fontSize: schriftgroesse.ueberschrift,
    lineHeight: schriftgroesse.ueberschrift * zeilenhoehe.titel,
    marginBottom: abstand.s,
  },
  saeulenZeile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    minHeight: 40,
  },
  saeulenMarke: {
    width: abstand.l,
    height: abstand.l,
    borderRadius: radius.klein,
  },
  saeulenName: {
    fontFamily: schriftfamilie.textFett,
    fontSize: schriftgroesse.text,
    lineHeight: schriftgroesse.text * zeilenhoehe.text,
  },
  chipZeile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
  },
  chip: {
    width: CHIP,
    height: CHIP,
    borderRadius: CHIP / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipRing: {
    width: CHIP - abstand.m,
    height: CHIP - abstand.m,
    borderRadius: (CHIP - abstand.m) / 2,
    borderWidth: 2,
  },
  chipText: {
    flex: 1,
    fontFamily: schriftfamilie.text,
    fontSize: schriftgroesse.text,
    lineHeight: schriftgroesse.text * zeilenhoehe.text,
  },
});
