/** Standard-Timer in Millisekunden (SPEC 4.8, Tempo-Faktor 1,0; die Hausregel kommt in Phase 7). */
export const TIMER_MS = {
  zahlEingeben: 30_000,
  /** 30 s statt 20 s (SPEC 4.8), Wunsch des Nutzers (DECISIONS.md). */
  wetten: 30_000,
  abstimmen: 20_000,
  finaleEinsatz: 20_000,
  finaleAntwort: 20_000,
  /** Wahr oder Unsinn im Ein-Handy-Modus: eine Behauptung (Lobby 10 s, SPEC 6.6; DECISIONS.md). */
  behauptung: 15_000,
  /** Glaubst du mir?: Der Sprecher legt fest, was er sagt (DECISIONS.md). */
  sprecher: 20_000,
  /** Wellenlänge: Zeiger einstellen (SPEC 6.12). */
  zeiger: 20_000,
} as const;

/** Der Zwischenstand geht nach so vielen Millisekunden von selbst weiter (SPEC 4.4). */
export const ZWISCHENSTAND_MS = 5_000;
