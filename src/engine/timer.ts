/** Standard-Timer in Millisekunden (SPEC 4.8, Tempo-Faktor 1,0; die Hausregel kommt in Phase 7). */
export const TIMER_MS = {
  zahlEingeben: 30_000,
  /** 30 s statt 20 s (SPEC 4.8), Wunsch des Nutzers (DECISIONS.md). */
  wetten: 30_000,
  abstimmen: 20_000,
  finaleEinsatz: 20_000,
  finaleAntwort: 20_000,
  /** Glaubst du mir?: Der Sprecher legt fest, was er sagt (DECISIONS.md). */
  sprecher: 20_000,
  /** Fachgebiet: eine Frage mit 4 Antworten (DECISIONS.md). */
  fachfrage: 15_000,
  /** Kennst du mich?: Die Person im Mittelpunkt wählt ihre Antwort (DECISIONS.md). */
  mittelpunkt: 20_000,
  /** Ja/Nein-Entscheidung, z. B. Höher oder tiefer (SPEC 4.8). */
  jaNein: 10_000,
  /** Wundertüte: den eigenen Hinweis ansehen (DECISIONS.md). */
  hinweis: 10_000,
  /** Wundertüte: so lange bis zum ersten Gebot, sonst bleibt die Tüte zu (DECISIONS.md). */
  ersteGebot: 20_000,
  /** Wundertüte: Countdown nach jedem Gebot, „Zum Ersten, zum Zweiten, zum Dritten“ (DECISIONS.md). */
  zuschlag: 6_000,
} as const;

/** Der Zwischenstand geht nach so vielen Millisekunden von selbst weiter (SPEC 4.4). */
export const ZWISCHENSTAND_MS = 5_000;
