import { isValidElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Stimmung } from '@/engine/avatar';
import type { Avatar as AvatarTyp } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { Schrift, SchriftFarbeProvider } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { useSchriftFaktor } from '@/ui/zugang';
import { ChipDelta } from './gemeinsam';
import { kurzerZusatz, useZweiSpalten } from './zweiSpalten';
import {
  abstand,
  goldFlaeche,
  harteKante,
  kante,
  radius,
  schriftgroesse,
  textAufGold,
} from '@/ui/tokens';
import { useFenster } from '@/ui/fenster';

type Props = {
  name: string;
  avatar: AvatarTyp;
  /** Kleiner Text unter dem Namen. */
  zusatz?: string;
  /** Links vor dem Avatar, z. B. der Platz. */
  vorne?: ReactNode;
  /** Rechts, z. B. Chips oder ein Knopf. */
  hinten?: ReactNode;
  /** Sieger-Zeile: Chip-Gold mit Tintenrand. */
  hervorgehoben?: boolean;
  /**
   * Gesicht der Figur. Nur mit Grund anders als normal: `froh`, wenn der Spieler hier Chips
   * gewinnt, `traurig`, wenn er welche verliert (DECISIONS.md „Menschliche Figuren“).
   * Ohne Angabe richtet es sich nach der Chip-Veränderung, die rechts in der Zeile steht.
   */
  stimmung?: Stimmung;
  testID?: string;
};

/** Gesicht zu einer Chip-Veränderung: gewonnen froh, verloren traurig, sonst normal. */
export function stimmungFuer(delta: number | undefined): Stimmung {
  if (!delta) return 'normal';
  return delta > 0 ? 'froh' : 'traurig';
}

/**
 * Eine Zeile mit Avatar und Name, für Spielerlisten, Auflösungen und Ranglisten: Fläche mit
 * harter Unterkante, die Sieger-Zeile in Chip-Gold (DECISIONS.md „Spielbildschirme im neuen Design“).
 */
export function SpielerZeile({
  name,
  avatar,
  zusatz,
  vorne,
  hinten,
  hervorgehoben,
  stimmung,
  testID,
}: Props) {
  const { farben, modus } = useTheme();
  // Auf normal hohen Handys kompakter, damit Auflösungen ohne Scrollen passen. Die Zeile ist
  // keine Tippfläche, die 48-pt-Regel gilt hier nicht.
  const eng = useFenster().height < 900;
  // In zwei Spalten hat die Zeile nur die halbe Breite: kleinere Figur und Schrift, kurzer Zusatz.
  const schmal = useZweiSpalten();
  const faktor = useSchriftFaktor();
  // Steht rechts ein Gewinn oder Verlust, zeigt die Figur ihn auch im Gesicht.
  const ausDelta =
    isValidElement<{ betrag: number }>(hinten) && hinten.type === ChipDelta
      ? stimmungFuer(hinten.props.betrag)
      : 'normal';
  const zeile = (
    <View
      testID={testID}
      style={[
        styles.zeile,
        hervorgehoben
          ? { backgroundColor: goldFlaeche.basis, borderColor: harteKante[modus] }
          : { backgroundColor: farben.flaeche, borderColor: farben.linien },
        eng && styles.eng,
        schmal && styles.schmal,
      ]}
    >
      {vorne}
      <Avatar wahl={avatar} groesse={schmal ? 28 : eng ? 34 : 44} stimmung={stimmung ?? ausDelta} />
      {schmal ? (
        // Halbe Breite: Name und Chips in einer Zeile, der kurze Zusatz darunter über die ganze Breite.
        <View style={styles.name}>
          <View style={styles.schmalKopf}>
            <Schrift
              art="textFett"
              numberOfLines={1}
              style={[
                styles.name,
                {
                  fontSize: schriftgroesse.minimum * faktor,
                  lineHeight: (schriftgroesse.minimum + 4) * faktor,
                },
              ]}
            >
              {name}
            </Schrift>
            {hinten}
          </View>
          {zusatz ? (
            <Schrift art="klein" gedaempft numberOfLines={1}>
              {kurzerZusatz(zusatz)}
            </Schrift>
          ) : null}
        </View>
      ) : (
        <>
          <View style={styles.name}>
            <Schrift art="textFett" numberOfLines={1}>
              {name}
            </Schrift>
            {zusatz ? (
              <Schrift art="klein" gedaempft numberOfLines={2}>
                {zusatz}
              </Schrift>
            ) : null}
          </View>
          {hinten}
        </>
      )}
    </View>
  );
  // Auf Gold ist alle Schrift Tinte, auch im dunklen Design.
  return hervorgehoben ? (
    <SchriftFarbeProvider value={textAufGold}>{zeile}</SchriftFarbeProvider>
  ) : (
    zeile
  );
}

const styles = StyleSheet.create({
  zeile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    minHeight: 56,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
    borderWidth: 2,
    borderBottomWidth: 2 + kante.kachel,
    borderRadius: radius.kachel,
  },
  eng: {
    minHeight: 0,
    paddingVertical: 2,
    borderBottomWidth: 5,
    paddingHorizontal: abstand.s + 2,
    gap: abstand.s,
  },
  // Feste Mindesthöhe: Zeilen mit und ohne Zusatz bleiben in beiden Spalten auf einer Linie.
  schmal: {
    minHeight: 54,
    paddingVertical: 3,
    paddingHorizontal: 6,
    gap: 6,
    borderBottomWidth: 5,
  },
  schmalKopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.xs },
  name: { flex: 1 },
});
