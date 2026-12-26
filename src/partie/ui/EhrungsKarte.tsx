import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import type { Award, AwardTyp } from '@/engine/awards';
import type { Spieler } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { Schrift, SchriftFarbeProvider } from '@/ui/Schrift';
import { AWARD_SYMBOL } from '@/ui/symbole';
import {
  akzentFlaeche,
  farben,
  type Flaechenfarbe,
  goldFlaeche,
  neutralFlaeche,
  radius,
  saeulenFlaeche,
  textAufFlaeche,
  textAufGold,
} from '@/ui/tokens';
import { formatiereZahl } from '@/ui/zahlen';

/**
 * Jede Rolle hat ihre Farbe (DECISIONS.md „Ergebnis-Bild als Spieltisch, Ehrungen als
 * Spielkarten“): Bluff-Rollen lila, Wissen blau, Skill grün, Soziales rosa, Zocker rot,
 * Pechvogel dunkel, Abräumer gold.
 */
export const ROLLEN_FARBE: Record<AwardTyp, Flaechenfarbe> = {
  luegenbaron: saeulenFlaeche.bluff,
  lexikon: saeulenFlaeche.wissen,
  daumen: saeulenFlaeche.skill,
  zocker: akzentFlaeche,
  pechvogel: neutralFlaeche,
  abraeumer: goldFlaeche,
  menschenkenner: saeulenFlaeche.soziales,
};

/** Leichte Schräglage der Karten wie hingeworfen: abwechselnd nach links und rechts. */
export function kartenNeigung(index: number, anzahl: number, staerke: number): number {
  return (index - (anzahl - 1) / 2) * staerke;
}

/**
 * Eine Ehrung als Spielkarte: farbiger Kopf mit dem Symbol der Rolle, darunter Figur, Name und
 * Rolle. Die Karte ist in beiden Modi weiß wie eine echte Spielkarte. `klein` für das
 * Ergebnis-Bild, sonst mit Erklärung für die Siegerehrung im Spiel.
 */
export function EhrungsKarte({
  award,
  spieler,
  klein,
  ohneErklaerung,
  style,
  testID,
}: {
  award: Award;
  spieler: Spieler | undefined;
  klein?: boolean;
  /** Großer Bildschirm: ohne den erklärenden Satz, damit alle Rollen ins Bild passen. */
  ohneErklaerung?: boolean;
  style?: ViewStyle;
  testID?: string;
}) {
  const { t } = useTranslation();
  const farbe = ROLLEN_FARBE[award.typ];
  const Symbol = AWARD_SYMBOL[award.typ];
  const aufKopf = farbe === goldFlaeche ? textAufGold : textAufFlaeche;
  const name = spieler?.name ?? '?';
  const rolle = t(`ehrungen.${award.typ}.name`);
  return (
    <View
      style={[styles.karte, klein ? styles.karteKlein : styles.karteGross, style]}
      testID={testID}
      accessible
      accessibilityLabel={`${rolle}: ${name}`}
    >
      <View style={[styles.kopf, { backgroundColor: farbe.basis, borderBottomColor: farbe.kante }]}>
        <Symbol size={klein ? 26 : 34} color={aufKopf} weight="fill" />
      </View>
      <SchriftFarbeProvider value={farben.hell.text}>
        <Avatar wahl={spieler?.avatar ?? null} groesse={klein ? 34 : 48} />
        <Schrift
          art="textFett"
          mittig
          numberOfLines={1}
          style={klein ? styles.nameKlein : styles.nameGross}
        >
          {name}
        </Schrift>
        <Schrift
          art={klein ? 'klein' : 'ueberschrift'}
          mittig
          numberOfLines={2}
          style={klein ? styles.rolleKlein : styles.rolleGross}
        >
          {rolle}
        </Schrift>
        {klein || ohneErklaerung ? null : (
          <Schrift art="klein" mittig farbe={farben.hell.textGedaempft} style={styles.text}>
            {t(`ehrungen.${award.typ}.text`, {
              count: award.wert,
              anzahl: formatiereZahl(award.wert),
            })}
          </Schrift>
        )}
      </SchriftFarbeProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  karte: {
    backgroundColor: farben.hell.flaeche,
    borderColor: farben.hell.text,
    alignItems: 'center',
    overflow: 'hidden',
  },
  karteKlein: { width: 60, borderRadius: radius.klein, borderWidth: 1.5, gap: 3, paddingBottom: 6 },
  karteGross: { borderRadius: radius.karte - 4, borderWidth: 2, gap: 4, paddingBottom: 10 },
  kopf: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 3,
    marginBottom: 2,
  },
  nameKlein: { fontSize: 11, lineHeight: 14, paddingHorizontal: 2 },
  nameGross: { paddingHorizontal: 6 },
  rolleKlein: { fontSize: 9, lineHeight: 11, paddingHorizontal: 1 },
  rolleGross: { fontSize: 18, lineHeight: 22, paddingHorizontal: 6 },
  text: { paddingHorizontal: 8 },
});
