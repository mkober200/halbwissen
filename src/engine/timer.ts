/** Standard-Timer in Millisekunden (SPEC 4.8, Tempo-Faktor 1,0; die Hausregel kommt in Phase 7). */
export const TIMER_MS = {
  zahlEingeben: 30_000,
  /** 30 s statt 20 s (SPEC 4.8), Wunsch des Nutzers (DECISIONS.md). */
  wetten: 30_000,
  abstimmen: 20_000,
  finaleEinsatz: 20_000,
  finaleAntwort: 20_000,
} as const;

/** Der Zwischenstand geht nach so vielen Millisekunden von selbst weiter (SPEC 4.4). */
export const ZWISCHENSTAND_MS = 5_000;
