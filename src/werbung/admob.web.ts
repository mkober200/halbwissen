import type { WerbeDienst } from './typen';

/**
 * Im Browser gibt es keine Werbung von AdMob; Googles Paket lässt sich dort nicht einmal bündeln.
 * Die Web-Fassung nutzt ohnehin die Probe-Werbung (`NUR_PROBE`), diese Datei hält nur den Export.
 */
export function erstelleAdmobWerbung(): WerbeDienst {
  throw new Error('AdMob gibt es im Browser nicht.');
}
