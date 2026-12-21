/**
 * Chips nach Platz als Text, passend zur Spielerzahl (DECISIONS.md „Chips nach Platz: passend
 * zur Spielerzahl erklärt“). Die Spielkarte, die Bereit-Bildschirme und die Anleitung zeigen
 * damit genau die Beträge, die `werteStaffel` am Ende vergibt.
 */
import type { TFunction } from 'i18next';

import type { RundenId } from '../engine/partie';
import { BONUS, EMOJI_RAETSEL, RUHIGE_HAND, ZEITRENNEN } from '../engine/scoring';
import { boniProPlatz } from '../engine/staffel';
import { KARTEN } from '../games/karten';

/** Spiele mit Chips nach Platz und ihr Bonus für Platz 1. */
export const STAFFEL_SIEGER = {
  innereUhr: BONUS.innereUhrBester,
  hoeherOderTiefer: BONUS.hoeherTieferLetzter,
  chipturm: BONUS.chipturmHoechster,
  ruhigeHand: RUHIGE_HAND.besterBonus,
  merkDirDas: ZEITRENNEN.sieger,
  buchstabensalat: ZEITRENNEN.sieger,
} as const satisfies Partial<Record<RundenId, number>>;

export type StaffelSpiel = keyof typeof STAFFEL_SIEGER;

export function istStaffelSpiel(id: RundenId): id is StaffelSpiel {
  return id in STAFFEL_SIEGER;
}

/** „1. +150, 2. +90, 3. +45“; gleiche Beträge hintereinander werden zu „4. und 5. je +30“. */
export function plaetzeText(t: TFunction, sieger: number, spielerzahl: number): string {
  const boni = boniProPlatz(sieger, spielerzahl);
  const teile: string[] = [];
  let i = 0;
  while (i < boni.length) {
    let ende = i;
    while (ende + 1 < boni.length && boni[ende + 1] === boni[i]) ende += 1;
    const chips = boni[i];
    if (ende === i) teile.push(t('staffel.platz', { platz: i + 1, chips }));
    else
      teile.push(
        t(ende === i + 1 ? 'staffel.zwei' : 'staffel.mehrere', {
          von: i + 1,
          bis: ende + 1,
          chips,
        }),
      );
    i = ende + 1;
  }
  return teile.join(', ');
}

/**
 * Der Satz über die Plätze: mit Spielerzahl genau („Bei 5 Spielern: 1. +150, 2. +90, 3. +45.“),
 * ohne sie allgemein („Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze.“).
 */
export function staffelSatz(t: TFunction, sieger: number, spielerzahl?: number): string {
  return spielerzahl === undefined
    ? t('staffel.offen', { chips: sieger })
    : t('staffel.genau', {
        anzahl: spielerzahl,
        plaetze: plaetzeText(t, sieger, spielerzahl),
      });
}

/**
 * Der Chips-Text der Spielkarte. In Spielen mit Chips nach Platz ersetzt die genaue Aufstellung
 * den allgemeinen Satz, sobald die Spielerzahl feststeht; alles andere bleibt Wort für Wort.
 */
export function kartenChips(t: TFunction, id: RundenId, spielerzahl?: number): string {
  const text = t(KARTEN[id].chips);
  if (spielerzahl === undefined || !istStaffelSpiel(id)) return text;
  const sieger = STAFFEL_SIEGER[id];
  return text.replace(staffelSatz(t, sieger), staffelSatz(t, sieger, spielerzahl));
}

/** Lobby: Spiele, die nur dort Chips nach Platz vergeben, und ihr Bonus für Platz 1. */
const LOBBY_STAFFEL_SIEGER: Partial<Record<RundenId, number>> = {
  emojiRaetsel: EMOJI_RAETSEL.treffer,
};

/**
 * Der Chips-Text der Spielkarte in der Lobby, wo er dort anders lautet (`spiele.<id>.lobby.chips`).
 * `{{staffel}}` wird zum Satz über die Plätze.
 */
export function lobbyKartenChips(t: TFunction, id: RundenId, spielerzahl?: number): string {
  const sieger = LOBBY_STAFFEL_SIEGER[id];
  return t(`spiele.${id}.lobby.chips` as 'spiele.emojiRaetsel.lobby.chips', {
    staffel: sieger === undefined ? '' : staffelSatz(t, sieger, spielerzahl),
  });
}
