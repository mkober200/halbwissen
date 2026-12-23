import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

import { setzeEinstellung, useEinstellung } from '../einstellungen/store';
import { erstelleProbeDienst } from './probe';
import { erstelleStoreDienst } from './store';
import type { KaufDienst } from './typen';

export type { KaufDienst, KaufErgebnis } from './typen';
export { kaufeMitFrist, stelleWiederHerMitFrist } from './sicher';

/**
 * Ohne eigene App gibt es keinen Store: in Expo Go (Testversion per QR-Code) und im Browser.
 * Dort laufen Probe-Kauf und Probe-Werbung (DECISIONS.md „Werbung und Vollversion zum Start“).
 * Das Bündel der Testversion (EXPO_PUBLIC_EXPO_GO=1) enthält gar keinen Store; es nutzt den
 * Probe-Kauf auch dann, wenn Expo Go sich nicht als solches meldet. Auf dem Kanal der echten
 * Store-App („production“) nie, damit dort nichts ohne Bezahlung freigeschaltet wird.
 */
export const NUR_PROBE =
  Platform.OS === 'web' ||
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
  (process.env.EXPO_PUBLIC_EXPO_GO === '1' && Updates.channel !== 'production');

/** Preis, den der Probe-Kauf anzeigt. Im Store legt Lars den echten Preis fest. */
export const PROBE_PREIS = '4,99 €';

const probe = NUR_PROBE ? erstelleProbeDienst(PROBE_PREIS) : null;
let dienst: KaufDienst | null = null;

/** Fehlt der Store-Teil in der App (z. B. in Tests), schlägt jeder Kauf fehl, statt abzustürzen. */
const OHNE_STORE: KaufDienst = {
  art: 'keiner',
  start: () => Promise.resolve(),
  preis: () => Promise.resolve(null),
  kaufe: () => Promise.resolve('fehler'),
  wiederherstellen: () => Promise.resolve(null),
};

export function kaufDienst(): KaufDienst {
  if (dienst) return dienst;
  try {
    dienst = probe ?? erstelleStoreDienst();
  } catch (fehler) {
    console.warn('Store nicht verfügbar.', fehler);
    dienst = OHNE_STORE;
  }
  return dienst;
}

/** Nimmt den Probe-Kauf zurück. Gibt es nur in der Testversion. */
export const nimmProbeKaufZurueck = probe ? () => probe.nimmZurueck() : null;

let eingerichtet = false;

/** So lange wartet der Start höchstens auf den Store, bevor die Werbung eingerichtet wird. */
const ABGLEICH_HOECHSTENS_MS = 5000;

/**
 * Beim Start, nach dem Laden der Einstellungen: Abgleich mit dem Store. Fertig, wenn der Store
 * geantwortet hat (oder nach höchstens fünf Sekunden), damit die Werbung erst danach startet.
 */
export function richteKaufEin(): Promise<void> {
  if (eingerichtet) return Promise.resolve();
  eingerichtet = true;
  const abgleich = kaufDienst()
    .start((hat) => void setzeEinstellung('vollversion', hat))
    .catch((fehler: unknown) => console.warn('Store nicht erreichbar.', fehler));
  return Promise.race([
    abgleich,
    new Promise<void>((fertig) => setTimeout(fertig, ABGLEICH_HOECHSTENS_MS)),
  ]);
}

/** Hat dieses Gerät die Vollversion? */
export function useVollversion(): boolean {
  return useEinstellung('vollversion');
}
