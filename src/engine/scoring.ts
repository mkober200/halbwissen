/**
 * Alle Punktwerte an einer Stelle (SPEC 5, CLAUDE.md), damit sie leicht anzupassen sind.
 * Zeiten stehen in `timer.ts`.
 */

/** Startchips (SPEC 5). Die Hausregel 500/1.000/2.000 kommt in Phase 7. */
export const STARTCHIPS = 1000;

/** Wer zu Beginn einer Runde 0 Chips hat, bekommt so viele (SPEC 5). */
export const RETTUNGSRING = 50;

/** Erlaubte Einsätze beim Wetten in Schätz & Wette und Reaktion (SPEC 5). */
export const WETT_STUFEN = [0, 50, 100, 150, 200] as const;

/** Wer während der Partie dazukommt, startet mit dem niedrigsten Chipstand, mindestens so vielen (SPEC 4.6). */
export const NACHRUECKEN_MINDESTENS = 500;

/** Boni der Minispiele (SPEC 6). */
export const BONUS = {
  /** Schätz & Wette: beste Schätzung (6.1). */
  besteSchaetzung: 100,
  /** Wer von uns …?: richtiger Tipp (6.11). */
  richtigerTipp: 100,
  /** Innere Uhr: geringste Abweichung pro Durchgang (6.16). */
  innereUhrBester: 150,
  /** Hand aufs Herz: Anzahl der Ja-Stimmen genau getroffen (DECISIONS.md). */
  handAufsHerzGenau: 150,
  /** Hand aufs Herz: um eins daneben (DECISIONS.md). */
  handAufsHerzUmEins: 50,
  /** Glaubst du mir?: Sprecher pro reingelegtem Spieler (DECISIONS.md). */
  sprecherProReingelegtem: 50,
} as const;

/** Wahr oder Unsinn: Chips pro Sicherheits-Chip, gewonnen oder verloren (SPEC 6.6). */
export const SICHERHEIT_WERT = 50;
/** Wahr oder Unsinn: Sicherheit 0 bis 3, vorausgewählt 1 (SPEC 6.6). */
export const SICHERHEIT_MAX = 3;
export const SICHERHEIT_VORWAHL = 1;

/** Wellenlänge: Punkte nach Abstand zum Ziel, von nah nach fern (SPEC 6.12). */
export const WELLENLAENGE_STUFEN = [
  { bis: 5, chips: 100 },
  { bis: 12, chips: 60 },
  { bis: 20, chips: 30 },
] as const;

/** Wellenlänge: Das Ziel liegt zufällig zwischen 5 und 95 auf der Skala 0–100 (SPEC 6.12). */
export const WELLENLAENGE_ZIEL_MIN = 5;
export const WELLENLAENGE_ZIEL_MAX = 95;

/**
 * Eine richtige Wette „zahlt doppelt“: Einsatz zurück und derselbe Betrag dazu, netto also
 * + Einsatz. Eine falsche Wette kostet den Einsatz (SPEC 5).
 */
export function wettErgebnis(einsatz: number, richtig: boolean): number {
  return richtig ? einsatz : -einsatz;
}

/** Rundenzahl je Länge, das Finale eingeschlossen (SPEC 4.1, 4.2). */
export const RUNDEN = { kurz: 6, normal: 10, lang: 15 } as const;

/** Gewichte der Rundenauswahl (SPEC 4.3). */
export const AUSWAHL_GEWICHT = {
  grund: 1,
  letztePartie: 0.3,
  vorletztePartie: 0.6,
  langsamViele: 0.5,
} as const;

/** Ab so vielen Spielern gelten „langsame“ Spiele im Ein-Handy-Modus als seltener (SPEC 4.3). */
export const LANGSAM_AB_SPIELERN = 9;

/** Spielerzahl (SPEC 3.1). */
export const SPIELER_MIN = 3;
export const SPIELER_MAX = 12;
