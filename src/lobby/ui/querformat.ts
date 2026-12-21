import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';

const MARKE = 'grosser-bildschirm';

/**
 * Großer Bildschirm (DECISIONS.md „Großer Bildschirm: Stufe 1“): Das Gerät dreht ins Querformat
 * und bleibt wach, solange die Ansicht offen ist. Danach gilt wieder das Hochformat der App.
 * Kann ein Gerät das nicht (z. B. im Browser), bleibt die Ansicht trotzdem benutzbar.
 */
export function useQuerformat(): void {
  useEffect(() => {
    const still = () => undefined;
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(still);
    void activateKeepAwakeAsync(MARKE).catch(still);
    return () => {
      void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(still);
      void deactivateKeepAwake(MARKE).catch(still);
    };
  }, []);
}
