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
  /** i18n-Bereich: `einHandy` oder `lobby`. */
  bereich: 'einHandy' | 'lobby';
  testID?: string;
};

/**
 * Hinweis unter der Länge (SPEC 4.3 Punkt 6, DECISIONS.md „Hausregeln: mit wenigen Spielen
 * spielen“): Wie viele Spiele die Partie wirklich hat und welche ausgewählten Spiele bei dieser
 * Spielerzahl nicht gehen. Nichts, wenn die Partie so lang ist wie die Länge sagt.
 */
export function SpieleHinweis({ aktiv, spielerzahl, laenge, bereich, testID }: Props) {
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
  if (spiele >= runden - 1) return null;
  // Eigene Rundenzahl: Die Spiele wiederholen sich reihum, es wird also nicht kürzer.
  if (typeof laenge === 'number' && moeglich > 0) return null;
  const satz =
    spiele === 1 ? t(`${bereich}.kuerzerEins`) : t(`${bereich}.kuerzer`, { anzahl: spiele });
  return (
    <Schrift gedaempft testID={testID}>
      {fehlen.length > 0 ? `${satz} ${t(`${bereich}.zuWenige`, { namen, anzahl: ab })}` : satz}
    </Schrift>
  );
}
