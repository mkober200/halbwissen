import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';

const MARKE = 'lobby';

/**
 * In der Lobby bleibt der Bildschirm an (SPEC 20, Phase 3: Keep-Awake): Sperrt sich ein Handy,
 * während sein Spieler auf die anderen wartet, verliert es die Verbindung, und wer 10 Sekunden
 * offline ist, setzt aus (DECISIONS.md „Lobby: Wer offline ist, setzt aus“). Kann ein Gerät das
 * nicht (z. B. mancher Browser), läuft alles wie bisher.
 */
export function useWach(an: boolean): void {
  useEffect(() => {
    if (!an) return;
    const still = () => undefined;
    void activateKeepAwakeAsync(MARKE).catch(still);
    return () => {
      void deactivateKeepAwake(MARKE).catch(still);
    };
  }, [an]);
}
