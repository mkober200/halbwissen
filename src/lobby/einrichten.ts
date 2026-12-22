/**
 * Legt beim App-Start fest, worüber die Lobby läuft (DECISIONS.md „Lobby: Firebase statt
 * Supabase“, „Probe-Lobby“):
 * - Mit EXPO_PUBLIC_LOBBY_PROBE=1: die Probe-Lobby mit gespielten Mitspielern, ohne Internet.
 * - Sonst Firebase, wenn die drei Werte in der Umgebung stehen.
 * - Sonst bleibt die Lobby abgeschaltet („Bald“), und das Kontaktformular verweist auf die E-Mail.
 */
import { setzeKontaktBaum } from '../kontakt/kontakt';
import { firebaseBaum, firebaseDienst, firebaseWerte } from '../net/firebase/firebaseApp';
import { ProbeDienst } from './probe';
import { legePartieAn, setzeLobbyDienst } from './store';

export const LOBBY_PROBE = process.env.EXPO_PUBLIC_LOBBY_PROBE === '1';

export function richteLobbyEin(probe = LOBBY_PROBE): void {
  if (probe) {
    setzeLobbyDienst(new ProbeDienst({ anlegen: legePartieAn }), true);
    return;
  }
  const werte = firebaseWerte();
  if (!werte) return;
  try {
    const baum = firebaseBaum(werte);
    setzeLobbyDienst(firebaseDienst(baum));
    // Das Kontaktformular im Impressum nutzt dieselbe Datenbank (DECISIONS.md „Kontaktformular“).
    setzeKontaktBaum(baum);
  } catch (grund) {
    console.warn('Lobby: Firebase ließ sich nicht einrichten.', grund);
  }
}
