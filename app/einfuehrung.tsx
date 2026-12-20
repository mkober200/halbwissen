import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BUEHNE_CHIP } from '@/bildschirme/Buehne';
import { ChipsStapeln, HandyWeitergeben, KarteMitFrage } from '@/bildschirme/EinfuehrungsKarten';
import { ProbierRunde } from '@/bildschirme/ProbierRunde';
import { ProfilEditor, speichereProfil, useProfilEntwurf } from '@/bildschirme/ProfilEditor';
import { zumStart } from '@/bildschirme/zumStart';
import { setzeEinstellung } from '@/einstellungen/store';
import { HalbChip } from '@/ui/HalbChip';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand, TIPPFLAECHE_MIN } from '@/ui/tokens';

/** Schritte der Einführung (SPEC 11): die Probierrunde mit „Innere Uhr“ vor Name und Avatar. */
const SCHRITTE = ['willkommen', 'karten', 'probe', 'profil'] as const;
type Schritt = (typeof SCHRITTE)[number];

const KARTEN = [
  { text: 'einfuehrung.karte1', Bild: ChipsStapeln },
  { text: 'einfuehrung.karte2', Bild: HandyWeitergeben },
  { text: 'einfuehrung.karte3', Bild: KarteMitFrage },
] as const;

export default function Einfuehrung() {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const [schritt, setSchritt] = useState<Schritt>('willkommen');
  const [karte, setKarte] = useState(0);
  const [breite, setBreite] = useState(0);
  const blaettern = useRef<ScrollViewInstance>(null);
  const profil = useProfilEntwurf();
  const nummer = SCHRITTE.indexOf(schritt) + 1;

  const nameFehlt = profil.entwurf.name.trim() === '';

  /** Nur über den letzten Schritt: Name und Avatar sind Pflicht (DECISIONS.md). */
  const beenden = async () => {
    if (nameFehlt) return;
    await speichereProfil(profil.entwurf);
    await setzeEinstellung('einfuehrungGesehen', true);
    zumStart();
  };

  const zeigeKarte = (index: number) => {
    setKarte(index);
    blaettern.current?.scrollTo({ x: index * breite, animated: true });
  };

  const weiter = () => {
    if (schritt === 'willkommen') setSchritt('karten');
    else if (schritt === 'karten') {
      if (karte < KARTEN.length - 1) zeigeKarte(karte + 1);
      else setSchritt('probe');
    } else void beenden();
  };

  const gewischt = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (breite > 0) setKarte(Math.round(e.nativeEvent.contentOffset.x / breite));
  };

  return (
    <SafeAreaView style={[styles.wurzel, { backgroundColor: farben.hintergrund }]}>
      <View style={styles.kopf}>
        <Schrift art="klein" gedaempft>
          {t('einfuehrung.fortschritt', { nummer, gesamt: SCHRITTE.length })}
        </Schrift>
        {/* „Überspringen“ überspringt die Erklärung, nicht Name und Avatar (DECISIONS.md). */}
        {schritt !== 'profil' && (
          <Pressable
            accessibilityRole="button"
            onPress={() => setSchritt('profil')}
            hitSlop={abstand.s}
            style={styles.ueberspringen}
            testID="einfuehrung-ueberspringen"
          >
            <Schrift art="textFett" style={styles.unterstrichen}>
              {t('einfuehrung.ueberspringen')}
            </Schrift>
          </Pressable>
        )}
      </View>

      {schritt === 'willkommen' && (
        <View style={styles.mitte} testID="einfuehrung-willkommen">
          <View accessible accessibilityRole="image" accessibilityLabel={t('logo.beschriftung')}>
            <HalbChip groesse={BUEHNE_CHIP} />
          </View>
          <View style={styles.slogan}>
            <Schrift art="ueberschrift" mittig>
              {t('app.slogan')}
            </Schrift>
          </View>
        </View>
      )}

      {schritt === 'karten' && (
        <View
          style={styles.karten}
          onLayout={(e: LayoutChangeEvent) => setBreite(e.nativeEvent.layout.width)}
          testID="einfuehrung-karten"
        >
          <ScrollView
            ref={blaettern}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={gewischt}
          >
            {KARTEN.map(({ text, Bild }, index) => (
              <View key={text} style={[styles.seite, { width: breite }]}>
                <Karte style={styles.karte}>
                  <Bild aktiv={karte === index} />
                  <Schrift art="prinzip" mittig>
                    {t(text)}
                  </Schrift>
                </Karte>
              </View>
            ))}
          </ScrollView>
          <View
            style={styles.punkte}
            accessible
            accessibilityLabel={`${karte + 1} / ${KARTEN.length}`}
          >
            {KARTEN.map(({ text }, index) => (
              <View
                key={text}
                style={[
                  styles.punkt,
                  { backgroundColor: index === karte ? farben.text : farben.linien },
                ]}
              />
            ))}
          </View>
        </View>
      )}

      {schritt === 'probe' && (
        <View style={styles.probe} testID="einfuehrung-probe">
          <Schrift art="klein" mittig gedaempft>
            {t('einfuehrung.probe.hinweis')}
          </Schrift>
          <ProbierRunde onFertig={() => setSchritt('profil')} />
        </View>
      )}

      {schritt === 'profil' && (
        <ScrollView
          contentContainerStyle={styles.profil}
          keyboardShouldPersistTaps="handled"
          testID="einfuehrung-profil"
        >
          <Schrift art="titel" accessibilityRole="header">
            {t('einfuehrung.profilTitel')}
          </Schrift>
          <ProfilEditor {...profil} />
        </ScrollView>
      )}

      {schritt === 'probe' ? null : (
        <View style={styles.unten}>
          {schritt === 'profil' && nameFehlt && (
            <Schrift art="klein" mittig gedaempft>
              {t('profil.nameNoetig')}
            </Schrift>
          )}
          <Knopf
            titel={schritt === 'profil' ? t('einfuehrung.fertig') : t('einfuehrung.weiter')}
            onPress={weiter}
            deaktiviert={schritt === 'profil' && nameFehlt}
            testID="einfuehrung-weiter"
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wurzel: { flex: 1 },
  kopf: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: abstand.l,
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  ueberspringen: {
    minHeight: TIPPFLAECHE_MIN,
    justifyContent: 'center',
  },
  unterstrichen: { textDecorationLine: 'underline' },
  mitte: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.l,
    padding: abstand.l,
  },
  slogan: { maxWidth: 340 },
  probe: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingTop: abstand.s },
  karten: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    justifyContent: 'center',
  },
  seite: { padding: abstand.l, justifyContent: 'center' },
  karte: {
    padding: abstand.l,
    gap: abstand.l,
    alignItems: 'center',
  },
  punkte: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: abstand.s,
    paddingBottom: abstand.s,
  },
  punkt: { width: 10, height: 10, borderRadius: 5 },
  profil: {
    padding: abstand.l,
    gap: abstand.l,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  unten: {
    gap: abstand.s,
    paddingHorizontal: abstand.l,
    paddingBottom: abstand.m,
    paddingTop: abstand.s,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
});
