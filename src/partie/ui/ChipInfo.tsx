/**
 * „Wie kommen meine Chips zustande?“ (DECISIONS.md „Info-Knopf in der Auflösung“ und „Info-Knopf:
 * Chips nach Posten“): Jede Zeile einer Auflösung trägt ein kleines Ausrufezeichen. Ein Tipp
 * darauf zeigt, was der Spieler in dieser Runde gemacht und gesetzt hat, die einzelnen Posten
 * (Platz, Wette, Joker …) und wie viele Chips ihm die Runde gebracht hat.
 */
import type { TFunction } from 'i18next';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, StyleSheet, View } from 'react-native';

import { jokerZusatz } from '@/engine/joker';
import { type Posten, postenSumme } from '@/engine/posten';
import type { Avatar as AvatarTyp, SpielerId } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { Taste } from '@/ui/Taste';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  goldFlaeche,
  kante,
  kraeftigerRand,
  radius,
  textAufFlaeche,
  textAufGold,
} from '@/ui/tokens';
import { ChipDelta } from './gemeinsam';

/** Die einzelnen Angaben einer Zeile: „1.405 Tassen · 160 auf Mia“ wird zu zwei Zeilen. */
export function chipInfoTeile(zusatz: string | undefined): string[] {
  return (zusatz ?? '')
    .split(' · ')
    .map((teil) => teil.trim())
    .filter((teil) => teil.length > 0);
}

/** Der Text eines Postens, z. B. „Wette auf Mia verloren“ oder „Platz 2“. */
export function postenText(
  t: TFunction,
  p: Posten,
  namen: Readonly<Record<SpielerId, string>> = {},
): string {
  const name = p.ziel !== undefined ? namen[p.ziel] : undefined;
  let text: string;
  if (p.art === 'wetteGewonnen' || p.art === 'wetteVerloren' || p.art === 'wetteZurueck') {
    text = name
      ? t(`partie.chipInfo.posten.${p.art}`, { name })
      : t(`partie.chipInfo.posten.${p.art}Ohne`);
  } else if (p.art === 'finale') {
    text = t(
      p.betrag >= 0
        ? 'partie.chipInfo.posten.finaleGewonnen'
        : 'partie.chipInfo.posten.finaleVerloren',
    );
  } else if (p.art === 'platz' || p.art === 'hoechstens' || p.art === 'nachHinweis') {
    text = t(`partie.chipInfo.posten.${p.art}`, { anzahl: p.anzahl ?? 1 });
  } else {
    text = t(`partie.chipInfo.posten.${p.art}`, { count: p.anzahl ?? 1 });
  }
  return p.mal && p.mal > 1 ? t('partie.chipInfo.mal', { text, mal: p.mal }) : text;
}

/**
 * Die Posten, die das Fenster zeigt: nur, wenn sie genau die Chips der Zeile ergeben (sonst
 * passt etwas nicht zusammen, dann lieber nur die Summe). Mit „Doppelter Einsatz“ kommt jeder
 * Gewinn ein zweites Mal dazu; Verluste zählen einfach, wie in der Engine (`jokerZusatz`).
 */
export function sichtbarePosten(
  posten: readonly Posten[] | undefined,
  roh: number,
  doppelt: boolean,
): { posten: readonly Posten[]; doppelt: number } | null {
  if (!posten || posten.length === 0 || postenSumme(posten) !== roh) return null;
  return { posten, doppelt: doppelt ? jokerZusatz(roh, posten) : 0 };
}

/**
 * Das kleine Ausrufezeichen neben dem Ergebnis: zeigt, dass ein Tipp auf die Zeile mehr verrät.
 * Kräftig gefüllt (Tinte im hellen, Papier im dunklen Design), damit man es auch klein sieht.
 * Immer schwarz-weiß, auch auf der goldenen Siegerzeile (Lars 26.12.2026).
 */
export function ChipInfoMarke({
  gross = false,
  aufGold = false,
}: {
  gross?: boolean;
  /** Auf der goldenen Siegerzeile: Tinte mit weißem Zeichen, in beiden Designs. */
  aufGold?: boolean;
}) {
  const { farben } = useTheme();
  const Zeichen = symbol.ausrufezeichen;
  const mass = gross ? 22 : 18;
  const flaeche = aufGold ? textAufGold : farben.text;
  const rand = aufGold ? goldFlaeche.basis : farben.flaeche;
  const zeichen = aufGold ? textAufFlaeche : farben.flaeche;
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
      <Zeichen size={mass - 7} color={zeichen} weight="bold" />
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
  /** Woraus sich die Chips zusammensetzen (siehe `sichtbarePosten`), null = nur die Summe. */
  posten?: { posten: readonly Posten[]; doppelt: number } | null;
  /** Namen aller Spieler, für „Wette auf Mia“. */
  namen?: Readonly<Record<SpielerId, string>>;
  onSchliessen: () => void;
};

/** Das Fenster mit den Angaben eines Spielers zu dieser Runde. */
export function ChipInfoFenster({
  sichtbar,
  name,
  avatar,
  zusatz,
  chips,
  posten,
  namen,
  onSchliessen,
}: Props) {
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
            {posten ? (
              <View style={styles.teile} testID="chip-info-posten">
                <Schrift art="etikett" gedaempft>
                  {t('partie.chipInfo.zusammen')}
                </Schrift>
                {posten.posten.map((p, i) => (
                  <View key={i} style={styles.posten}>
                    <Schrift style={styles.flex}>{postenText(t, p, namen)}</Schrift>
                    <ChipDelta betrag={p.betrag} />
                  </View>
                ))}
                {posten.doppelt > 0 ? (
                  <View style={styles.posten}>
                    <Schrift style={styles.flex}>{t('partie.chipInfo.doppelt')}</Schrift>
                    <ChipDelta betrag={posten.doppelt} />
                  </View>
                ) : null}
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
  posten: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  summe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    paddingTop: abstand.m,
    borderTopWidth: 1.5,
  },
});
