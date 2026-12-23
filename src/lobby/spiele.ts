/**
 * Welche Minispiele in der Lobby schon gespielt werden können: die mit einer Einzel-Ansicht für
 * das eigene Handy (DECISIONS.md „Lobby“). Alle anderen lost die Lobby nicht aus (SPEC 4.3).
 * Das Finale gehört immer dazu.
 */
import type { SpielId } from '../engine/typen';

export const LOBBY_SPIELE: readonly SpielId[] = [
  'schaetzWette',
  'werVonUns',
  'innereUhr',
  'fachgebiet',
  'glaubstDuMir',
  'handAufsHerz',
  'kennstDuMich',
  'hoeherOderTiefer',
  'zeitstrahl',
  'summen',
  'geraeuschemacher',
  'wundertuete',
  'chipturm',
  'reaktion',
  'merkDirDas',
  'buchstabensalat',
  'ruhigeHand',
  'umrisseFlaggen',
  'topZehn',
  'knappDaneben',
  'exot',
  'erfundeneWahrheit',
  'einerMeinung',
  'fuenfHinweise',
  'ichTrauMirDasZu',
  'halbeHalbe',
  'derTopf',
];
