/**
 * Legt beim App-Start fest, worüber die Lobby läuft. Solange kein Server angebunden ist, bleibt
 * sie abgeschaltet („Bald“). Die Probe-Lobby mit gespielten Mitspielern wird beim Hochladen einer
 * Testversion mit EXPO_PUBLIC_LOBBY_PROBE=1 eingeschaltet (DECISIONS.md „Probe-Lobby“).
 */
import { ProbeDienst } from './probe';
import { legePartieAn, setzeLobbyDienst } from './store';

export const LOBBY_PROBE = process.env.EXPO_PUBLIC_LOBBY_PROBE === '1';

export function richteLobbyEin(probe = LOBBY_PROBE): void {
  if (probe) setzeLobbyDienst(new ProbeDienst({ anlegen: legePartieAn }), true);
}
