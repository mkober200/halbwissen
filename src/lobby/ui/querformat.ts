import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';

const MARKE = 'grosser-bildschirm';

/**
 * Die App läuft im Hochformat. In app.json steht `orientation: "default"`, damit die eigenständige
 * iPhone-App für den großen Bildschirm überhaupt ins Querformat drehen darf (DECISIONS.md
 * „Eigenständige App: Einstellungen für die Stores“). Darum sperrt die App beim Start selbst
 * aufs Hochformat. Kann ein Gerät das nicht (Browser), passiert nichts.
 */
export function sperreHochformat(): void {
  void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(
    () => undefined,
  );
}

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
      sperreHochformat();
      void deactivateKeepAwake(MARKE).catch(still);
    };
  }, []);
}
