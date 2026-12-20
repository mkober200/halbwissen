import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { SAEULEN } from '@/engine/saeulen';
import { Bildschirm } from '@/ui/Bildschirm';
import { Karte } from '@/ui/Karte';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, saeulenSymbol } from '@/ui/symbole';
import { abstand, saeulenFlaeche, textAufFlaeche } from '@/ui/tokens';

/** Abschnitte mit ihren Absätzen; die Texte stehen in de.json unter „anleitung“. */
const ABSCHNITTE = [
  { id: 'worum', absaetze: ['anleitung.worum.p1', 'anleitung.worum.p2'] },
  { id: 'saeulen', absaetze: [] },
  { id: 'modi', absaetze: ['anleitung.modi.p1', 'anleitung.modi.p2', 'anleitung.modi.p3'] },
  {
    id: 'ablauf',
    absaetze: ['anleitung.ablauf.p1', 'anleitung.ablauf.p2', 'anleitung.ablauf.p3'],
  },
  {
    id: 'chips',
    absaetze: [
      'anleitung.chips.p1',
      'anleitung.chips.p2',
      'anleitung.chips.p3',
      'anleitung.chips.p4',
      'anleitung.chips.p5',
    ],
  },
  { id: 'joker', absaetze: ['anleitung.joker.p1', 'anleitung.joker.p2'] },
  {
    id: 'zeitrennen',
    absaetze: [
      'anleitung.zeitrennen.p1',
      'anleitung.zeitrennen.p2',
      'anleitung.zeitrennen.p3',
      'anleitung.zeitrennen.p4',
    ],
  },
  { id: 'finale', absaetze: ['anleitung.finale.p1', 'anleitung.finale.p2'] },
  { id: 'ende', absaetze: ['anleitung.ende.p1', 'anleitung.ende.p2'] },
] as const;

/**
 * Anleitung: das Prinzip des ganzen Spiels zum Nachlesen, erreichbar oben auf dem
 * Startbildschirm (DECISIONS.md). Zusammengefasst aus SPEC 1, 3 bis 5, 7 bis 9.
 */
export default function Anleitung() {
  const { t } = useTranslation();

  return (
    <Bildschirm titel={t('anleitung.titel')} onZurueck={() => router.back()} testID="anleitung">
      {ABSCHNITTE.map(({ id, absaetze }) => (
        <Karte key={id} style={styles.abschnitt}>
          <Schrift art="ueberschrift" accessibilityRole="header">
            {t(`anleitung.${id}.titel`)}
          </Schrift>
          {absaetze.map((schluessel) => (
            <Schrift key={schluessel}>{t(schluessel)}</Schrift>
          ))}
          {id === 'saeulen' &&
            SAEULEN.map((saeule) => {
              const Symbol = saeulenSymbol[saeule];
              return (
                <View key={saeule} style={styles.saeule}>
                  <View
                    style={[
                      styles.feld,
                      {
                        backgroundColor: saeulenFlaeche[saeule].basis,
                        borderBottomColor: saeulenFlaeche[saeule].kante,
                      },
                    ]}
                  >
                    <Symbol size={24} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
                  </View>
                  <View style={styles.saeuleText}>
                    <Schrift art="textFett">{t(`anleitung.saeulen.${saeule}`)}</Schrift>
                    <Schrift gedaempft>{t(`anleitung.saeulen.${saeule}Spiele`)}</Schrift>
                  </View>
                </View>
              );
            })}
        </Karte>
      ))}
    </Bildschirm>
  );
}

const styles = StyleSheet.create({
  abschnitt: { gap: abstand.s },
  saeule: { flexDirection: 'row', gap: abstand.m, alignItems: 'flex-start' },
  /** Farbfeld der Säule mit dunklerer Unterkante, wie die Kopfbänder im Spiel. */
  feld: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saeuleText: { flex: 1, gap: abstand.xs },
});
