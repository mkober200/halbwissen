import type { KaufDienst } from './typen';

/** So lange „lädt“ der Probe-Kauf, damit man sieht, dass etwas passiert. */
export const PROBE_KAUF_MS = 600;

/**
 * Probe-Kauf für Expo Go und den Browser: kostet nichts und schaltet die Vollversion nur auf
 * diesem Gerät frei. Zurücknehmen geht über `nimmZurueck` (Knopf nur in der Testversion).
 */
export function erstelleProbeDienst(preis: string): KaufDienst & { nimmZurueck(): void } {
  let melde: (hat: boolean) => void = () => undefined;
  let gekauft = false;
  return {
    art: 'probe',
    start(onBesitz) {
      melde = onBesitz;
      return Promise.resolve();
    },
    preis: () => Promise.resolve(preis),
    kaufe: () =>
      new Promise((fertig) => {
        setTimeout(() => {
          gekauft = true;
          melde(true);
          fertig('gekauft');
        }, PROBE_KAUF_MS);
      }),
    // Der Probe-Kauf merkt sich nichts außerhalb der Einstellungen; die bleiben, wie sie sind.
    wiederherstellen: () => Promise.resolve(gekauft ? true : null),
    nimmZurueck() {
      gekauft = false;
      melde(false);
    },
  };
}
