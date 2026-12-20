/**
 * Alle Punktwerte an einer Stelle (SPEC 5, CLAUDE.md), damit sie leicht anzupassen sind.
 * Zeiten stehen in `timer.ts`.
 */

/** Startchips (SPEC 5). Die Hausregel 500/1.000/2.000 kommt in Phase 7. */
export const STARTCHIPS = 1000;

/** Wer zu Beginn einer Runde 0 Chips hat, bekommt so viele (SPEC 5). */
export const RETTUNGSRING = 50;

/**
 * Einsatz beim Wetten: 0 bis 300 Chips, höchstens der eigene Chipstand, mit einem Regler
 * (DECISIONS.md „Chips im Gleichgewicht“). 300 ist so viel, wie der Beste eines Spiels an Bonus
 * holen kann: Wetten und Können zählen ungefähr gleich viel.
 */
export const WETT_MAX = 300;
/** Schrittweite des Wett-Reglers. Nur die Bedienung rastet so ein, die Engine prüft sie nicht. */
export const WETT_SCHRITT = 10;
/** So viel steht drin, sobald man ein Ziel antippt. */
export const WETT_VORWAHL = 50;

/** Ein gültiger Einsatz: ganze Zahl von 0 bis 500, nicht mehr als der Chipstand. */
export function pruefeEinsatz(einsatz: number, chips: number): string | null {
  if (!Number.isInteger(einsatz) || einsatz < 0 || einsatz > WETT_MAX) return 'einsatz-ungueltig';
  if (einsatz > chips) return 'zu-wenig-chips';
  return null;
}

/** Wer während der Partie dazukommt, startet mit dem niedrigsten Chipstand, mindestens so vielen (SPEC 4.6). */
export const NACHRUECKEN_MINDESTENS = 500;

/** Boni der Minispiele (SPEC 6). */
export const BONUS = {
  /** Schätz & Wette: beste Schätzung (6.1; DECISIONS.md „Chips im Gleichgewicht“: 150 statt 100). */
  besteSchaetzung: 150,
  /** Wer von uns …?: richtiger Tipp (6.11; DECISIONS.md „Chips im Gleichgewicht“: 50 statt 100). */
  richtigerTipp: 50,
  /** Innere Uhr: geringste Abweichung pro Durchgang (6.16). */
  innereUhrBester: 150,
  /** Hand aufs Herz: Anzahl der Ja-Stimmen genau getroffen (DECISIONS.md: 100 statt 150). */
  handAufsHerzGenau: 100,
  /** Hand aufs Herz: um eins daneben (DECISIONS.md). */
  handAufsHerzUmEins: 50,
  /** Glaubst du mir?: Sprecher pro reingelegtem Spieler (DECISIONS.md: 100 statt 50). */
  sprecherProReingelegtem: 100,
  /** Fachgebiet: pro richtiger Antwort (DECISIONS.md). */
  fachgebietRichtig: 50,
  /** Fachgebiet: die meisten Treffer, bei Gleichstand der Schnellste (DECISIONS.md). */
  fachgebietBester: 100,
  /** Kennst du mich?: für die Person im Mittelpunkt, pro Spieler, der richtig tippt (DECISIONS.md). */
  erkanntProTreffer: 50,
} as const;

/**
 * Höchstbonus für den Sprecher in „Glaubst du mir?“ und die Person in „Kennst du mich?“: In großen
 * Runden spricht nicht jeder, darum soll ein einzelner Auftritt nicht mehr bringen als der Beste
 * eines anderen Spiels (DECISIONS.md „Chips im Gleichgewicht“).
 */
export const BONUS_PRO_AUFTRITT_MAX = 300;

/** Eine Wette für den Wettpott: wer, wie viel, und ob sie aufgeht. */
export type PottEintrag = { spieler: string; einsatz: number; richtig: boolean };

/**
 * Wettpott (DECISIONS.md „Chips im Gleichgewicht“): Alle Einsätze kommen in einen Pott.
 * - Falsch getippt: Einsatz weg.
 * - Richtig getippt: Einsatz zurück, dazu ein Anteil an den Einsätzen der Falschen, im Verhältnis
 *   zum eigenen Einsatz. Wer 300 gesetzt hat, bekommt sechsmal so viel wie wer 50 gesetzt hat.
 * - Liegt niemand richtig, bekommt jeder seinen Einsatz zurück.
 * Die Bank zahlt nichts dazu: Wetten verschieben Chips, sie erzeugen keine.
 * Ganze Chips: Abgerundet wird pro Spieler, der Rest geht einzeln an die größten Bruchteile
 * (bei Gleichstand an den höheren Einsatz, dann nach Reihenfolge der Eingabe).
 */
export function wettpott(eintraege: readonly PottEintrag[]): Record<string, number> {
  const aktiv = eintraege.filter((e) => e.einsatz > 0);
  const richtige = aktiv.filter((e) => e.richtig);
  if (richtige.length === 0) return {};
  const verloren = aktiv.filter((e) => !e.richtig).reduce((summe, e) => summe + e.einsatz, 0);
  const gewonnen = richtige.reduce((summe, e) => summe + e.einsatz, 0);
  const chips: Record<string, number> = {};
  for (const e of aktiv) if (!e.richtig) chips[e.spieler] = -e.einsatz;
  const anteile = richtige.map((e, reihe) => {
    const genau = (verloren * e.einsatz) / gewonnen;
    return { e, reihe, ganz: Math.floor(genau), rest: genau - Math.floor(genau) };
  });
  let uebrig = verloren - anteile.reduce((summe, a) => summe + a.ganz, 0);
  const nachRest = [...anteile].sort(
    (a, b) => b.rest - a.rest || b.e.einsatz - a.e.einsatz || a.reihe - b.reihe,
  );
  for (const a of nachRest) {
    if (uebrig <= 0) break;
    a.ganz += 1;
    uebrig -= 1;
  }
  // Wer richtig lag, aber nichts aus dem Pott bekommt, steht ohne Änderung da.
  for (const a of anteile) if (a.ganz > 0) chips[a.e.spieler] = a.ganz;
  return chips;
}

/**
 * Sonderlagen des Wettpotts, die die Auflösung in einem Satz erklärt: Alle Wetten lagen richtig
 * (kein Pott zu verteilen) oder keine (alle bekommen ihren Einsatz zurück). Sonst null.
 */
export function pottLage(
  eintraege: readonly PottEintrag[],
): 'keinVerlierer' | 'keinGewinner' | null {
  const aktiv = eintraege.filter((e) => e.einsatz > 0);
  if (aktiv.length === 0) return null;
  if (aktiv.every((e) => e.richtig)) return 'keinVerlierer';
  if (aktiv.every((e) => !e.richtig)) return 'keinGewinner';
  return null;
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
