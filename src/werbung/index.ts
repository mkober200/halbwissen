import { useCallback } from 'react';

import { zeigtWerbung } from '../entitlements';
import { useEinstellungsStore } from '../einstellungen/store';
import { NUR_PROBE } from '../kauf';
import { erstelleAdmobWerbung } from './admob';
import { erstelleProbeWerbung } from './probe';
import type { WerbeDienst } from './typen';

let dienst: WerbeDienst | null = null;

/** Fehlt Googles Teil in der App (z. B. in Tests), gibt es keine Werbung statt eines Absturzes. */
const OHNE_WERBUNG: WerbeDienst = {
  art: 'keine',
  start: () => Promise.resolve(),
  zeige: () => Promise.resolve(),
  datenschutzAuswahlNoetig: () => false,
  zeigeDatenschutzAuswahl: () => Promise.resolve(),
};

export function werbeDienst(): WerbeDienst {
  if (dienst) return dienst;
  try {
    dienst = NUR_PROBE ? erstelleProbeWerbung() : erstelleAdmobWerbung();
  } catch (fehler) {
    console.warn('Werbung nicht verfügbar.', fehler);
    dienst = OHNE_WERBUNG;
  }
  return dienst;
}

let eingerichtet = false;

/** Beim Start: Einwilligung holen und die erste Werbung vorladen, nicht mit Vollversion. */
export function richteWerbungEin(): void {
  if (eingerichtet) return;
  if (!zeigtWerbung({ vollversion: useEinstellungsStore.getState().werte.vollversion })) return;
  eingerichtet = true;
  void werbeDienst()
    .start()
    .catch((fehler: unknown) => console.warn('Werbung nicht bereit.', fehler));
}

/**
 * Für „Revanche“ und „Zum Start“ nach der Siegerehrung: Erst kommt die Werbung (ohne
 * Vollversion), dann geht es weiter. Fehlt die Werbung, geht es sofort weiter.
 */
export function useNachWerbung(): (weiter: () => void) => void {
  return useCallback((weiter: () => void) => {
    const vollversion = useEinstellungsStore.getState().werte.vollversion;
    if (!zeigtWerbung({ vollversion })) {
      weiter();
      return;
    }
    richteWerbungEin();
    void werbeDienst()
      .zeige()
      .catch(() => undefined)
      .finally(weiter);
  }, []);
}
