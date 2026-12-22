import { router } from 'expo-router';
import { useCallback } from 'react';

import { zeigtWerbung } from '../entitlements';
import { setzeEinstellung, useEinstellungsStore } from '../einstellungen/store';
import { NUR_PROBE } from '../kauf';
import { erstelleAdmobWerbung } from './admob';
import { zeigeEigeneWerbung, zeigeOnlineGrenze } from './ebene';
import { mussOnlineSein, nachPartie } from './grenze';
import { istOnline } from './netz';
import { erstelleProbeWerbung } from './probe';
import type { WerbeDienst } from './typen';

let dienst: WerbeDienst | null = null;

/** Fehlt Googles Teil in der App (z. B. in Tests), gibt es keine Werbung statt eines Absturzes. */
const OHNE_WERBUNG: WerbeDienst = {
  art: 'keine',
  start: () => Promise.resolve(),
  zeige: () => Promise.resolve(false),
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
 * Vollversion), dann geht es weiter. Kommt keine Werbung (meist offline), zeigt die App die eigene
 * Werbung für die Vollversion und zählt die Partie für die Grenze ohne Internet mit
 * (DECISIONS.md „Werbung ohne Internet: eigene Werbung und Grenze“).
 */
export function useNachWerbung(): (weiter: () => void) => void {
  return useCallback((weiter: () => void) => {
    const { vollversion, partienOhneWerbung } = useEinstellungsStore.getState().werte;
    if (!zeigtWerbung({ vollversion })) {
      weiter();
      return;
    }
    richteWerbungEin();
    // Fehlt Googles Teil ganz (Tests, kaputtes Paket), geht es ohne eigene Werbung weiter.
    if (werbeDienst().art === 'keine') {
      weiter();
      return;
    }
    void (async () => {
      const gezeigt = await werbeDienst()
        .zeige()
        .catch(() => false);
      void setzeEinstellung('partienOhneWerbung', nachPartie(partienOhneWerbung, gezeigt));
      const antwort = gezeigt ? 'weiter' : await zeigeEigeneWerbung();
      weiter();
      if (antwort === 'vollversion') router.push('/vollversion');
    })();
  }, []);
}

/**
 * Vor einer neuen Partie am einen Handy: Liefen schon zwei Partien ohne Werbung, muss das Handy
 * einmal kurz online sein. Eine laufende Partie wird nie unterbrochen; mit Vollversion keine Grenze.
 */
export function useMitOnlineGrenze(): (starten: () => void) => void {
  return useCallback((starten: () => void) => {
    const { vollversion, partienOhneWerbung } = useEinstellungsStore.getState().werte;
    if (!mussOnlineSein(partienOhneWerbung, vollversion)) {
      starten();
      return;
    }
    void (async () => {
      const antwort = (await istOnline()) ? 'online' : await zeigeOnlineGrenze();
      if (antwort === 'online') {
        void setzeEinstellung('partienOhneWerbung', 0);
        // Solange Internet da ist, die nächste Werbung schon vorladen.
        richteWerbungEin();
        starten();
      } else if (antwort === 'vollversion') {
        router.push('/vollversion');
      }
    })();
  }, []);
}
