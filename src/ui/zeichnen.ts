/**
 * Gibt der Oberfläche kurz Zeit, z. B. einen Drehkreis zu zeigen, bevor eine längere Rechnung
 * den JavaScript-Faden blockiert. In Tests ohne Wartezeit (jest.setup.js).
 */
export function gibZeitZumZeichnen(): Promise<void> {
  return new Promise((weiter) => setTimeout(weiter, 50));
}

/**
 * So lange nimmt ein neuer „Weiter“-Knopf keinen Tipp an: Wer schnell mehrmals tippt, springt
 * sonst über den nächsten Bildschirm (z. B. den Zwischenstand) hinweg. In Tests 0.
 */
export const WEITER_SPERRE_MS = 600;

/**
 * So lange bleibt ein Ergebnis (z. B. „Treffer!“ bei Knapp daneben) stehen, bevor das Handy an
 * den Nächsten weitergeht. In Tests 0 (dann ohne Zwischenbild).
 */
export const ERGEBNIS_ZEIGEN_MS = 1_500;
