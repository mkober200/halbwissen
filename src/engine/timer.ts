/** Standard-Timer in Millisekunden (SPEC 4.8, Tempo-Faktor 1,0; die Hausregel „Tempo“ rechnet `mitTempo`). */
export const TIMER_MS = {
  zahlEingeben: 30_000,
  /** 30 s statt 20 s (SPEC 4.8), Wunsch des Nutzers (DECISIONS.md). */
  wetten: 30_000,
  /** 30 s statt 20 s (DECISIONS.md „Mehr Zeit nach der Testrunde“). */
  abstimmen: 30_000,
  /** Finale: 30 s statt 20 s (DECISIONS.md „Timer: genug Zeit und Eingetipptes zählt“). */
  finaleEinsatz: 30_000,
  /** Eine der drei Finale-Fragen, so lange wie eine Fachgebiet-Frage (DECISIONS.md „Finale: Einsatz, Schwierigkeit, drei Fragen“). */
  finaleAntwort: 25_000,
  /** Glaubst du mir?: Der Sprecher liest Lösung und Erklärung und legt fest, was er sagt (30 s). */
  sprecher: 30_000,
  /** Fachgebiet: eine Frage mit 4 Antworten (DECISIONS.md). */
  /** 25 s statt 15 s (DECISIONS.md „Mehr Zeit nach der Testrunde“). */
  fachfrage: 25_000,
  /** Kennst du mich?: Die Person im Mittelpunkt wählt ihre Antwort (DECISIONS.md). */
  mittelpunkt: 30_000,
  /** Ja/Nein-Entscheidung, z. B. Höher oder tiefer (SPEC 4.8). */
  /** 15 s statt 10 s (DECISIONS.md „Mehr Zeit nach der Testrunde“). */
  jaNein: 15_000,
  /** Wundertüte: so lange bis zum ersten Gebot, sonst bleibt die Tüte zu (DECISIONS.md). */
  ersteGebot: 20_000,
  /** Am einen Handy kürzer: Einer hält das Handy und tippt (Wahl des Nutzers 23.12.2026). */
  ersteGebotEinHandy: 15_000,
  /** Wundertüte: Countdown nach jedem Gebot, „Zum Ersten, zum Zweiten, zum Dritten“ (DECISIONS.md). */
  zuschlag: 6_000,
  /** Wundertüte: So lange steht „Verkauft!“ nach dem Zuschlag (Wunsch des Nutzers 23.12.2026). */
  verkauft: 1_500,
} as const;

/** Der Zwischenstand geht nach so vielen Millisekunden von selbst weiter (SPEC 4.4). */
export const ZWISCHENSTAND_MS = 5_000;

/**
 * In der Lobby länger: Jeder schaut auf sein eigenes Handy und sucht sich erst (Lars 24.12.2026,
 * DECISIONS.md „Entscheidungen nach dem Lobby-Test“).
 */
export const ZWISCHENSTAND_LOBBY_MS = 7_000;

/** Ankündigung der Chaos-Runde: So lange nach dem Start erscheint der Text der Regel. */
export const CHAOS_TEXT_MS = 3_300;
/**
 * Lobby: So lange bleibt die Regel stehen, nachdem sie erschienen ist; dann geht es auf jedem
 * Handy von selbst weiter (DECISIONS.md „Funde aus dem Nachtest von 10a“). Genug, um auch die
 * längste Regel in Ruhe zu lesen.
 */
export const CHAOS_LESEN_MS = 8_000;
/**
 * Lobby, ein Spiel am Stück: Die Ankündigung läuft vor dem Zwischenstand. So viel länger wartet
 * die Spielleitung dort, sonst ginge es mitten in der Ankündigung weiter (DECISIONS.md „Lobby:
 * Spiel hält an, wenn die Spielleitung hängt“).
 */
export const CHAOS_ANKUENDIGUNG_LOBBY_MS = CHAOS_TEXT_MS + CHAOS_LESEN_MS;

/**
 * Ablauf eines Diebstahls im Zwischenstand (DECISIONS.md „Taschendieb: Szene im Zwischenstand“):
 * Die Figur des Diebs schleicht zur Zeile des Ziels, die Chips fliegen von dort zu ihr, sie geht
 * mit der Beute zurück, kurze Pause. Gibt es nichts zu holen, schüttelt sie den Kopf.
 */
export const DIEB_PHASEN_MS = { hin: 900, nehmen: 800, zurueck: 800, pause: 400 } as const;

const PHASE_SUMME =
  DIEB_PHASEN_MS.hin + DIEB_PHASEN_MS.nehmen + DIEB_PHASEN_MS.zurueck + DIEB_PHASEN_MS.pause;

/** So lange dauert die ganze Szene; danach läuft die Uhr des Zwischenstands. */
export function diebSzeneMs(anzahl: number): number {
  return anzahl * PHASE_SUMME;
}

/** Hausregel „Tempo“ (SPEC 4.8, 15.2): schnell, normal, gemütlich. */
export const TEMPI = { schnell: 0.75, normal: 1, gemuetlich: 1.5 } as const;
export type TempoName = keyof typeof TEMPI;
export type Tempo = (typeof TEMPI)[TempoName];

/**
 * Ein Timer mit Tempo-Faktor, auf ganze Sekunden gerundet (DECISIONS.md „Hausregeln: Tempo,
 * Startchips und Wortfilter“). Ohne Faktor oder mit 1 bleibt er genau, wie er ist.
 */
export function mitTempo(ms: number, tempo: number | undefined): number {
  if (!tempo || tempo === 1) return ms;
  return Math.max(1000, Math.round((ms * tempo) / 1000) * 1000);
}
