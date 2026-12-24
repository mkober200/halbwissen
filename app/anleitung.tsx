import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { SAEULEN } from '@/engine/saeulen';
import { ErklaerKnopf } from '@/erklaerung/ErklaerKnopf';
import { spieleMitVideo } from '@/erklaerung/videos';
import { KARTEN } from '@/games/karten';
import { plaetzeText, STAFFEL_SIEGER, type StaffelSpiel } from '@/partie/staffelText';
import { Auswahl } from '@/ui/Auswahl';
import { Bildschirm } from '@/ui/Bildschirm';
import { Karte } from '@/ui/Karte';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, saeulenSymbol } from '@/ui/symbole';
import { abstand, saeulenFlaeche, textAufFlaeche } from '@/ui/tokens';

/** Abschnitte mit ihren Absätzen; die Texte stehen in de.json unter „anleitung“. */
const ABSCHNITTE = [
  { id: 'worum', absaetze: ['anleitung.worum.p1', 'anleitung.worum.p2'] },
  { id: 'saeulen', absaetze: [] },
  {
    id: 'modi',
    absaetze: ['anleitung.modi.p1', 'anleitung.modi.p2', 'anleitung.modi.p3', 'anleitung.modi.p4'],
  },
  {
    id: 'ablauf',
    absaetze: [
      'anleitung.ablauf.p1',
      'anleitung.ablauf.p2',
      'anleitung.ablauf.p3',
      'anleitung.ablauf.p4',
      'anleitung.ablauf.p5',
      'anleitung.ablauf.p6',
      'anleitung.ablauf.p7',
      'anleitung.ablauf.p8',
      'anleitung.ablauf.p9',
      'anleitung.ablauf.p10',
    ],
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
  { id: 'plaetze', absaetze: ['anleitung.plaetze.p1'] },
  {
    id: 'joker',
    absaetze: [
      'anleitung.joker.p1',
      'anleitung.joker.p2',
      'anleitung.joker.p3',
      'anleitung.joker.p4',
      'anleitung.joker.p5',
      'anleitung.joker.p6',
    ],
  },
  {
    id: 'chaos',
    absaetze: [
      'anleitung.chaos.p1',
      'anleitung.chaos.p2',
      'anleitung.chaos.p3',
      'anleitung.chaos.p4',
      'anleitung.chaos.p5',
      'anleitung.chaos.p6',
      'anleitung.chaos.p7',
    ],
  },
  { id: 'finale', absaetze: ['anleitung.finale.p1', 'anleitung.finale.p2'] },
  {
    id: 'ende',
    absaetze: ['anleitung.ende.p1', 'anleitung.ende.p2', 'anleitung.ende.p3', 'anleitung.ende.p4'],
  },
  {
    id: 'zeitrennen',
    absaetze: [
      'anleitung.zeitrennen.p1',
      'anleitung.zeitrennen.p2',
      'anleitung.zeitrennen.p3',
      'anleitung.zeitrennen.p4',
      'anleitung.zeitrennen.p5',
      'anleitung.zeitrennen.p6',
    ],
  },
  {
    id: 'sonderregeln',
    absaetze: [
      'anleitung.sonderregeln.p1',
      'anleitung.sonderregeln.p2',
      'anleitung.sonderregeln.p3',
      'anleitung.sonderregeln.p4',
      'anleitung.sonderregeln.p5',
      'anleitung.sonderregeln.p6',
      'anleitung.sonderregeln.p7',
      'anleitung.sonderregeln.p8',
      'anleitung.sonderregeln.p9',
      'anleitung.sonderregeln.p10',
      'anleitung.sonderregeln.p11',
      'anleitung.sonderregeln.p12',
      'anleitung.sonderregeln.p13',
      'anleitung.sonderregeln.p14',
      'anleitung.sonderregeln.p15',
      'anleitung.sonderregeln.p16',
    ],
  },
  {
    id: 'lobby',
    absaetze: [
      'anleitung.lobby.p1',
      'anleitung.lobby.p2',
      'anleitung.lobby.p3',
      'anleitung.lobby.p4',
      'anleitung.lobby.p5',
      'anleitung.lobby.p6',
      'anleitung.lobby.p7',
      'anleitung.lobby.p8',
      'anleitung.lobby.p9',
      'anleitung.lobby.p10',
      'anleitung.lobby.p11',
      'anleitung.lobby.p12',
      'anleitung.lobby.p13',
      'anleitung.lobby.p14',
    ],
  },
  { id: 'erklaerungen', absaetze: ['anleitung.erklaerungen.p1'] },
] as const;

/** Die drei Stufen der Chips nach Platz mit je einer Spielerzahl, die für die Stufe steht. */
const GRUPPEN = { klein: 4, mittel: 6, gross: 10 } as const;
type Gruppe = keyof typeof GRUPPEN;

/** Spiele mit Chips nach Platz, gleiche Boni stehen zusammen in einer Zeile. */
const PLATZ_SPIELE = Object.keys(STAFFEL_SIEGER) as StaffelSpiel[];
const BONI = [...new Set(PLATZ_SPIELE.map((id) => STAFFEL_SIEGER[id]))].sort((a, b) => b - a);

/**
 * Anleitung: das Prinzip des ganzen Spiels zum Nachlesen, erreichbar oben auf dem
 * Startbildschirm (DECISIONS.md). Zusammengefasst aus SPEC 1, 3 bis 5, 7 bis 9.
 */
export default function Anleitung() {
  const { t } = useTranslation();
  const [gruppe, setGruppe] = useState<Gruppe>('mittel');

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
          {id === 'plaetze' && (
            <>
              <Schrift art="textFett">{t('anleitung.plaetze.wahl')}</Schrift>
              <Auswahl<Gruppe>
                beschriftung={t('anleitung.plaetze.wahl')}
                wert={gruppe}
                onWahl={setGruppe}
                optionen={(Object.keys(GRUPPEN) as Gruppe[]).map((g) => ({
                  wert: g,
                  titel: t(`staffel.gruppe.${g}`),
                }))}
                testID="anleitung-spielerzahl"
              />
              {BONI.map((bonus) => (
                <View key={bonus} style={styles.platzZeile} testID={`anleitung-plaetze-${bonus}`}>
                  <Schrift gedaempft>
                    {PLATZ_SPIELE.filter((spiel) => STAFFEL_SIEGER[spiel] === bonus)
                      .map((spiel) => t(KARTEN[spiel].name))
                      .join(', ')}
                  </Schrift>
                  <Schrift art="textFett">{plaetzeText(t, bonus, GRUPPEN[gruppe])}</Schrift>
                </View>
              ))}
              <Schrift>{t('anleitung.plaetze.p2')}</Schrift>
            </>
          )}
          {id === 'erklaerungen' &&
            spieleMitVideo().map((spiel) => (
              <ErklaerKnopf
                key={spiel}
                id={spiel}
                name={t(KARTEN[spiel].name)}
                titel={t(KARTEN[spiel].name)}
                art="zweit"
                style={styles.erklaerung}
              />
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
  erklaerung: { alignSelf: 'stretch' },
  platzZeile: { gap: 2 },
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
