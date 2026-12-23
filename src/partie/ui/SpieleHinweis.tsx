import { useTranslation } from 'react-i18next';

import { RUNDEN } from '@/engine/scoring';
import type { Laenge, SpielId } from '@/engine/typen';
import { MINISPIELE } from '@/games';
import { Schrift } from '@/ui/Schrift';

import { moeglicheSpiele, zuWenigSpieler } from '../hausregeln';

type Props = {
  /** Die Spiele, die nach den Hausregeln an sind. */
  aktiv: readonly SpielId[];
  spielerzahl: number;
  /** Länge oder eigene Rundenzahl mit Finale (Hausregel der Vollversion). */
  laenge: Laenge | number;
  /** Eigene Rundenzahl: mit Finale am Ende (sonst ist jede Runde ein Spiel). */
  finale?: boolean;
  /** i18n-Bereich: `einHandy` oder `lobby`. */
  bereich: 'einHandy' | 'lobby';
  testID?: string;
};

/**
 * Hinweis unter der Länge (SPEC 4.3 Punkt 6, DECISIONS.md „Hausregeln: mit wenigen Spielen
 * spielen“): Wie viele Spiele die Partie wirklich hat und welche ausgewählten Spiele bei dieser
 * Spielerzahl nicht gehen. Nichts, wenn die Partie so lang ist wie die Länge sagt.
 */
export function SpieleHinweis({
  aktiv,
  spielerzahl,
  laenge,
  finale = true,
  bereich,
  testID,
}: Props) {
  const { t } = useTranslation();
  const moeglich = moeglicheSpiele(aktiv, spielerzahl);
  const runden = typeof laenge === 'number' ? laenge : RUNDEN[laenge];
  const spiele = Math.min(moeglich, runden - 1);
  const fehlen = zuWenigSpieler(aktiv, spielerzahl);
  const namen = fehlen.map((id) => t(`spiele.${id}.name`)).join(', ');
  const ab = Math.max(0, ...fehlen.map((id) => MINISPIELE[id].minSpieler));
  if (moeglich === 0) {
    return (
      <Schrift art="textFett" testID={testID}>
        {t(`${bereich}.keinSpiel`, { spieler: spielerzahl, namen, anzahl: ab })}
      </Schrift>
    );
  }
  // Eigene Rundenzahl: Die Spiele wiederholen sich reihum, es wird also nicht kürzer. Fallen
  // Spiele wegen der Spielerzahl weg, sagt ein kurzer Satz welche und ob sich darum Spiele
  // wiederholen (Lars 23.12.2026, DECISIONS.md „Eigene Rundenzahl: Hinweis, wenn Spiele wegfallen“).
  if (typeof laenge === 'number') {
    if (fehlen.length === 0) return null;
    const spielRunden = finale ? laenge - 1 : laenge;
    const weg = t(`${bereich}.wegfall`, {
      count: fehlen.length,
      spieler: spielerzahl,
      namen,
      anzahl: ab,
    });
    const uebrig = aktiv.filter((id) => !fehlen.includes(id));
    const danach =
      moeglich >= spielRunden
        ? ''
        : moeglich === 1
          ? ` ${t(
              MINISPIELE[uebrig[0]!].amStueck
                ? `${bereich}.wiederholtAmStueck`
                : `${bereich}.wiederholtEins`,
              { name: t(`spiele.${uebrig[0]}.name`) },
            )}`
          : ` ${t(`${bereich}.wiederholt`, { anzahl: moeglich })}`;
    return (
      <Schrift art="textFett" testID={testID}>
        {weg + danach}
      </Schrift>
    );
  }
  if (spiele >= runden - 1) return null;
  const satz =
    spiele === 1 ? t(`${bereich}.kuerzerEins`) : t(`${bereich}.kuerzer`, { anzahl: spiele });
  return (
    <Schrift gedaempft testID={testID}>
      {fehlen.length > 0 ? `${satz} ${t(`${bereich}.zuWenige`, { namen, anzahl: ab })}` : satz}
    </Schrift>
  );
}
