/**
 * Gibt der Oberfläche kurz Zeit, z. B. einen Drehkreis zu zeigen, bevor eine längere Rechnung
 * den JavaScript-Faden blockiert. In Tests ohne Wartezeit (jest.setup.js).
 */
export function gibZeitZumZeichnen(): Promise<void> {
  return new Promise((weiter) => setTimeout(weiter, 50));
}
