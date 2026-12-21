import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BUEHNE_CHIP } from '@/bildschirme/Buehne';
import { ChipsStapeln, HandyWeitergeben, KarteMitFrage } from '@/bildschirme/EinfuehrungsKarten';
import { ProbierRunde } from '@/bildschirme/ProbierRunde';
import { ProfilEditor, speichereProfil, useProfilEntwurf } from '@/bildschirme/ProfilEditor';
import { zumStart } from '@/bildschirme/zumStart';
import { setzeEinstellung } from '@/einstellungen/store';
import { HalbChip } from '@/ui/HalbChip';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Bandbogen, BandFarbeProvider, INHALT_MAX, useBandMasse } from '@/ui/Kopfband';
import { Schrift } from '@/ui/Schrift';
import { ScrolltProvider } from '@/ui/Scrollflaeche';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  akzentFlaeche,
  harteKante,
  kraeftigerRand,
  saeulenFlaeche,
  textAufFlaeche,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { Taste } from '@/ui/Taste';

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
  const { farben, modus } = useTheme();
  const rand = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const masse = useBandMasse();
  const [schritt, setSchritt] = useState<Schritt>('willkommen');
  const [karte, setKarte] = useState(0);
  const [breite, setBreite] = useState(0);
  const blaettern = useRef<ScrollViewInstance>(null);
  const profil = useProfilEntwurf();
  const nummer = SCHRITTE.indexOf(schritt) + 1;
  // Die Probierrunde ist „Innere Uhr“: Dort trägt das Band die Farbe der Säule Skill.
  const band = schritt === 'probe' ? saeulenFlaeche.skill : akzentFlaeche;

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
    <BandFarbeProvider value={band}>
      <View style={[styles.wurzel, { backgroundColor: farben.hintergrund }]}>
        <View style={{ backgroundColor: band.basis, paddingTop: rand.top }}>
          <View style={styles.kopf}>
            <View style={[styles.pille, { backgroundColor: band.kante }]}>
              <Schrift art="textFett" farbe={textAufFlaeche}>
                {t('einfuehrung.fortschritt', { nummer, gesamt: SCHRITTE.length })}
              </Schrift>
            </View>
            {/* „Überspringen“ überspringt die Erklärung, nicht Name und Avatar (DECISIONS.md). */}
            {schritt !== 'profil' && (
              <Taste
                accessibilityRole="button"
                onPress={() => setSchritt('profil')}
                hitSlop={abstand.s}
                style={({ pressed }) => [styles.ueberspringen, pressed && styles.gedrueckt]}
                testID="einfuehrung-ueberspringen"
              >
                <View style={[styles.pille, { backgroundColor: band.kante }]}>
                  <Schrift art="textFett" farbe={textAufFlaeche}>
                    {t('einfuehrung.ueberspringen')}
                  </Schrift>
                </View>
              </Taste>
            )}
          </View>
          <View style={styles.balken} accessibilityElementsHidden importantForAccessibility="no">
            {SCHRITTE.map((s, i) => (
              <View
                key={s}
                style={[
                  styles.abschnitt,
                  { backgroundColor: i < nummer ? textAufFlaeche : band.kante },
                ]}
              />
            ))}
          </View>
          {schritt === 'probe' && (
            <View style={styles.bandTitel}>
              <Schrift art="klein" farbe={textAufFlaeche}>
                {t('einfuehrung.probe.hinweis')}
              </Schrift>
            </View>
          )}
          {schritt === 'profil' && (
            <View style={styles.bandTitel}>
              <Schrift art="titel" farbe={textAufFlaeche} accessibilityRole="header">
                {t('einfuehrung.profilTitel')}
              </Schrift>
            </View>
          )}
        </View>

        {schritt === 'willkommen' ? (
          <View style={styles.buehne} testID="einfuehrung-willkommen">
            <View style={[styles.mitte, { backgroundColor: band.basis }]}>
              <View
                accessible
                accessibilityRole="image"
                accessibilityLabel={t('logo.beschriftung')}
                style={[styles.chipKante, { backgroundColor: harteKante[modus] }]}
              >
                <View style={[styles.chipRing, { backgroundColor: harteKante[modus] }]}>
                  <View style={[styles.chipHell, { backgroundColor: textAufFlaeche }]}>
                    <HalbChip groesse={BUEHNE_CHIP} />
                  </View>
                </View>
              </View>
              <View style={styles.slogan}>
                <Schrift art="prinzip" mittig farbe={textAufFlaeche}>
                  {t('app.slogan')}
                </Schrift>
              </View>
            </View>
            <Bandbogen farbe={band.basis} breite={width} tiefe={masse.bogen} />
          </View>
        ) : schritt === 'probe' ? null : (
          <Bandbogen farbe={band.basis} breite={width} tiefe={masse.bogen} />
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
              // Im Browser gibt es kein Ende des Schwungs: dort beim Wischen mitzählen.
              onScroll={Platform.OS === 'web' ? gewischt : undefined}
              scrollEventThrottle={100}
            >
              {KARTEN.map(({ text, Bild }, index) => (
                <View key={text} style={[styles.seite, { width: breite }]}>
                  <Karte style={[styles.karte, { borderColor: kraeftigerRand[modus] }]}>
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
                    index === karte && styles.punktAktiv,
                    { backgroundColor: index === karte ? farben.akzent : farben.linien },
                  ]}
                />
              ))}
            </View>
          </View>
        )}

        {schritt === 'probe' && (
          <View style={[styles.probe, { paddingTop: masse.abstand }]} testID="einfuehrung-probe">
            {/* Der Bogen liegt hinter dem Inhalt: Spielkarte und Auflösung setzen das Band fort. */}
            <View
              pointerEvents="none"
              style={[styles.bogen, { left: -Math.max(0, (width - INHALT_MAX) / 2) }]}
            >
              <Bandbogen farbe={band.basis} breite={width} tiefe={masse.bogen} />
            </View>
            <ProbierRunde onFertig={() => setSchritt('profil')} />
          </View>
        )}

        {schritt === 'profil' && (
          <ScrollView
            contentContainerStyle={styles.profil}
            keyboardShouldPersistTaps="handled"
            testID="einfuehrung-profil"
          >
            <ScrolltProvider value>
              <ProfilEditor {...profil} />
            </ScrolltProvider>
          </ScrollView>
        )}

        {schritt === 'probe' ? null : (
          <View style={[styles.unten, { paddingBottom: abstand.m + rand.bottom }]}>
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
      </View>
    </BandFarbeProvider>
  );
}

const styles = StyleSheet.create({
  wurzel: { flex: 1 },
  kopf: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: abstand.m,
    minHeight: TIPPFLAECHE_MIN + abstand.xs,
    width: '100%',
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
  pille: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: abstand.m - 2,
    borderRadius: 18,
  },
  ueberspringen: {
    minHeight: TIPPFLAECHE_MIN,
    justifyContent: 'center',
  },
  gedrueckt: { opacity: 0.6 },
  balken: {
    flexDirection: 'row',
    gap: abstand.xs + 2,
    paddingHorizontal: abstand.m,
    paddingTop: abstand.xs,
    paddingBottom: abstand.s,
    width: '100%',
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
  abschnitt: { flex: 1, height: 8, borderRadius: 4 },
  bandTitel: {
    paddingHorizontal: abstand.l,
    paddingTop: abstand.xs,
    width: '100%',
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
  bogen: { position: 'absolute', top: 0 },
  buehne: { flex: 1 },
  mitte: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.l,
    padding: abstand.l,
  },
  /** Der Chip wie auf dem Startbildschirm: heller Ring, Tintenring, harte Kante darunter. */
  chipKante: { borderRadius: 999, paddingBottom: 9 },
  chipRing: { borderRadius: 999, padding: 3.5 },
  chipHell: { borderRadius: 999, padding: 5 },
  slogan: { maxWidth: 340 },
  probe: { flex: 1, width: '100%', maxWidth: INHALT_MAX, alignSelf: 'center' },
  karten: {
    flex: 1,
    width: '100%',
    maxWidth: INHALT_MAX,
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
  punktAktiv: { width: 26 },
  profil: {
    padding: abstand.l,
    paddingTop: abstand.s,
    gap: abstand.l,
    width: '100%',
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
  unten: {
    gap: abstand.s,
    paddingHorizontal: abstand.l,
    paddingTop: abstand.s,
    width: '100%',
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
});
