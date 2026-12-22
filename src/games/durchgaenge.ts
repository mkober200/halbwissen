/**
 * Wie viele Durchgänge ein Auftritt hat, für die Spielkarte (Wunsch des Nutzers 22.12.2026:
 * „bei allen Spielen die Anzahl der Durchgänge, die gespielt werden“). Nur für Spiele, deren
 * Kartentext die Zahl nicht schon nennt; Spiele mit einem einzigen Durchgang stehen nicht hier.
 */
import type { RundenId } from '../engine/partie';
import { FUENF_HINWEISE, ICH_TRAU, REAKTION, WUNDERTUETE } from '../engine/scoring';
import type { Modus } from '../engine/typen';
import { fragenAnzahl as einerMeinungFragen } from './einerMeinung/logic';
import { begriffeAnzahl } from './erfundeneWahrheit/logic';
import { aufgabenAnzahl } from './exot/logic';
import { sprecherAnzahl } from './glaubstDuMir/logic';
import { personenAnzahl } from './kennstDuMich/logic';
import { fragenAnzahl as werVonUnsFragen } from './werVonUns/logic';

/** Wie die Durchgänge eines Spiels heißen (Texte unter `spielkarte.durchgaenge.<art>`). */
export type DurchgangArt =
  | 'fragen'
  | 'sprecher'
  | 'durchgaenge'
  | 'tueten'
  | 'duelle'
  | 'aufgaben'
  | 'begriffe'
  | 'raetsel'
  | 'themen';

type Zaehler = { art: DurchgangArt; anzahl: (spielerzahl: number, modus: Modus) => number };

const ZAEHLER: Partial<Record<RundenId, Zaehler>> = {
  werVonUns: { art: 'fragen', anzahl: werVonUnsFragen },
  // Hand aufs Herz zählt wie „Wer von uns …?“.
  handAufsHerz: { art: 'fragen', anzahl: werVonUnsFragen },
  einerMeinung: { art: 'fragen', anzahl: einerMeinungFragen },
  glaubstDuMir: { art: 'sprecher', anzahl: (_n, modus) => sprecherAnzahl(modus) },
  kennstDuMich: { art: 'durchgaenge', anzahl: personenAnzahl },
  wundertuete: { art: 'tueten', anzahl: () => WUNDERTUETE.tueten },
  reaktion: { art: 'duelle', anzahl: () => REAKTION.duelleMax },
  exot: { art: 'aufgaben', anzahl: aufgabenAnzahl },
  erfundeneWahrheit: { art: 'begriffe', anzahl: begriffeAnzahl },
  fuenfHinweise: { art: 'raetsel', anzahl: () => FUENF_HINWEISE.raetsel },
  ichTrauMirDasZu: { art: 'themen', anzahl: () => ICH_TRAU.themen },
};

/** Die Durchgänge dieses Spiels bei so vielen Spielern; null, wenn die Karte nichts dazu sagt. */
export function durchgaengeFuer(
  id: RundenId,
  spielerzahl: number,
  modus: Modus,
): { art: DurchgangArt; anzahl: number } | null {
  const zaehler = ZAEHLER[id];
  return zaehler ? { art: zaehler.art, anzahl: zaehler.anzahl(spielerzahl, modus) } : null;
}
