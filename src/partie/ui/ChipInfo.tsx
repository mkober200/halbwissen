/**
 * „Wie kommen meine Chips zustande?“ (DECISIONS.md „Info-Knopf in der Auflösung“): Jede Zeile
 * einer Auflösung trägt ein kleines Ausrufezeichen. Ein Tipp darauf zeigt, was der Spieler in
 * dieser Runde gemacht und gesetzt hat und wie viele Chips ihm die Runde gebracht hat.
 */
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, StyleSheet, View } from 'react-native';

import type { Avatar as AvatarTyp } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { Taste } from '@/ui/Taste';
import { useTheme } from '@/ui/theme';
import { abstand, goldFlaeche, kante, kraeftigerRand, radius, textAufGold } from '@/ui/tokens';

/** Die einzelnen Angaben einer Zeile: „1.405 Tassen · 160 auf Mia“ wird zu zwei Zeilen. */
export function chipInfoTeile(zusatz: string | undefined): string[] {
  return (zusatz ?? '')
    .split(' · ')
    .map((teil) => teil.trim())
    .filter((teil) => teil.length > 0);
}

/**
 * Das kleine Ausrufezeichen an der Figur: zeigt, dass ein Tipp auf die Zeile mehr verrät.
 * Kräftig gefüllt (Tinte im hellen, Papier im dunklen Design), damit man es auch klein sieht.
 */
export function ChipInfoMarke({
  gross = false,
  aufGold = false,
}: {
  gross?: boolean;
  /** Auf der goldenen Siegerzeile: Tinte mit goldenem Zeichen, in beiden Designs. */
  aufGold?: boolean;
}) {
  const { farben } = useTheme();
  const Zeichen = symbol.ausrufezeichen;
  const mass = gross ? 18 : 16;
  const flaeche = aufGold ? textAufGold : farben.text;
  const rand = aufGold ? goldFlaeche.basis : farben.flaeche;
  return (
    <View
      pointerEvents="none"
      testID="chip-info-marke"
      style={[
        styles.marke,
        {
          width: mass,
          height: mass,
          borderRadius: mass / 2,
          backgroundColor: flaeche,
          borderColor: rand,
        },
      ]}
    >
      <Zeichen size={mass - 7} color={rand} weight="bold" />
    </View>
  );
}

type Props = {
  sichtbar: boolean;
  name: string;
  avatar: AvatarTyp;
  /** Der ganze kleine Text der Zeile, ungekürzt. */
  zusatz?: string;
  /** Die Chip-Pille der Zeile (`ChipDelta`). */
  chips: ReactNode;
  onSchliessen: () => void;
};

/** Das Fenster mit den Angaben eines Spielers zu dieser Runde. */
export function ChipInfoFenster({ sichtbar, name, avatar, zusatz, chips, onSchliessen }: Props) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const teile = chipInfoTeile(zusatz);
  return (
    <Modal
      transparent
      visible={sichtbar}
      animationType="fade"
      onRequestClose={onSchliessen}
      statusBarTranslucent
    >
      {/* Tipp neben die Karte schließt; sofort={false}, damit ein Wischen nichts auslöst. */}
      <Taste
        sofort={false}
        accessible={false}
        onPress={onSchliessen}
        style={styles.abdunkeln}
        testID="chip-info-hintergrund"
      >
        <Taste sofort={false} accessible={false} onPress={() => undefined} style={styles.huelle}>
          <Karte style={[styles.karte, { borderColor: kraeftigerRand[modus] }]} testID="chip-info">
            <View style={styles.kopf}>
              <Avatar wahl={avatar} groesse={44} />
              <View style={styles.flex}>
                <Schrift art="ueberschrift" accessibilityRole="header" numberOfLines={2}>
                  {name}
                </Schrift>
                <Schrift art="klein" gedaempft>
                  {t('partie.chipInfo.runde')}
                </Schrift>
              </View>
            </View>
            {teile.length > 0 ? (
              <View style={styles.teile}>
                {teile.map((teil, i) => (
                  <View key={i} style={styles.teil}>
                    <View style={[styles.punkt, { backgroundColor: farben.text }]} />
                    <Schrift style={styles.flex}>{teil}</Schrift>
                  </View>
                ))}
              </View>
            ) : null}
            <View style={[styles.summe, { borderTopColor: farben.linien }]}>
              <Schrift art="textFett" style={styles.flex}>
                {t('partie.chipInfo.chips')}
              </Schrift>
              {chips}
            </View>
            <Knopf titel={t('partie.chipInfo.zu')} onPress={onSchliessen} testID="chip-info-zu" />
          </Karte>
        </Taste>
      </Taste>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  marke: {
    position: 'absolute',
    right: -5,
    bottom: -3,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  abdunkeln: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: abstand.l,
    backgroundColor: 'rgba(20, 19, 24, 0.6)',
  },
  huelle: { alignSelf: 'stretch', maxWidth: 440, width: '100%', marginHorizontal: 'auto' },
  karte: {
    gap: abstand.m,
    padding: abstand.l,
    borderWidth: 2.5,
    borderBottomWidth: kante.knopf,
    borderRadius: radius.gross,
  },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  teile: { gap: abstand.s },
  teil: { flexDirection: 'row', alignItems: 'flex-start', gap: abstand.s },
  punkt: { width: 6, height: 6, borderRadius: 3, marginTop: 10 },
  summe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    paddingTop: abstand.m,
    borderTopWidth: 1.5,
  },
});
