/**
 * Spielkarten (SPEC 10.1): Die Texte stehen exakt wie in SPEC 6 und 7 in `src/i18n/de.json`
 * unter `spiele.<id>`. Hier stehen nur die Schlüssel, damit die Typprüfung sie kennt.
 */
import type { TFunction } from 'i18next';

import type { RundenId } from '../engine/partie';

type Schluessel = 'name' | 'prinzip' | 'schritt1' | 'schritt2' | 'schritt3' | 'chips';

export type KartenSchluessel = Record<Schluessel, `spiele.${RundenId}.${Schluessel}`>;

function schluesselFuer<Id extends RundenId>(id: Id) {
  return {
    name: `spiele.${id}.name`,
    prinzip: `spiele.${id}.prinzip`,
    schritt1: `spiele.${id}.schritt1`,
    schritt2: `spiele.${id}.schritt2`,
    schritt3: `spiele.${id}.schritt3`,
    chips: `spiele.${id}.chips`,
  } as const satisfies KartenSchluessel;
}

export const KARTEN = {
  schaetzWette: schluesselFuer('schaetzWette'),
  werVonUns: schluesselFuer('werVonUns'),
  innereUhr: schluesselFuer('innereUhr'),
  glaubstDuMir: schluesselFuer('glaubstDuMir'),
  handAufsHerz: schluesselFuer('handAufsHerz'),
  fachgebiet: schluesselFuer('fachgebiet'),
  kennstDuMich: schluesselFuer('kennstDuMich'),
  hoeherOderTiefer: schluesselFuer('hoeherOderTiefer'),
  wundertuete: schluesselFuer('wundertuete'),
  chipturm: schluesselFuer('chipturm'),
  reaktion: schluesselFuer('reaktion'),
  merkDirDas: schluesselFuer('merkDirDas'),
  buchstabensalat: schluesselFuer('buchstabensalat'),
  ruhigeHand: schluesselFuer('ruhigeHand'),
  zeitstrahl: schluesselFuer('zeitstrahl'),
  summen: schluesselFuer('summen'),
  umrisseFlaggen: schluesselFuer('umrisseFlaggen'),
  topZehn: schluesselFuer('topZehn'),
  knappDaneben: schluesselFuer('knappDaneben'),
  exot: schluesselFuer('exot'),
  erfundeneWahrheit: schluesselFuer('erfundeneWahrheit'),
  einerMeinung: schluesselFuer('einerMeinung'),
  fuenfHinweise: schluesselFuer('fuenfHinweise'),
  ichTrauMirDasZu: schluesselFuer('ichTrauMirDasZu'),
  halbeHalbe: schluesselFuer('halbeHalbe'),
  derTopf: schluesselFuer('derTopf'),
  geraeuschemacher: schluesselFuer('geraeuschemacher'),
  finale: schluesselFuer('finale'),
} as const satisfies Record<RundenId, KartenSchluessel>;

/**
 * Der Satz oben auf der Karte. Läuft ein Spiel am einen Handy anders, steht dafür ein eigener
 * unter `spiele.<id>.einHandy.prinzip` (DECISIONS.md „Einzelne Spiele nach der Nachtrunde“:
 * Umrisse & Flaggen zeigt dort nur Flaggen). Ohne Modus (z. B. Hausregeln) gilt der allgemeine.
 */
export function prinzipText(
  t: TFunction,
  vorhanden: (schluessel: string) => boolean,
  id: RundenId,
  lobby: boolean,
): string {
  const eigener = `spiele.${id}.einHandy.prinzip`;
  return !lobby && vorhanden(eigener)
    ? t(eigener as typeof KARTEN.finale.prinzip)
    : t(KARTEN[id].prinzip);
}
