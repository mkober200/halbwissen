/** Auswahl der Minispiele einer Partie (SPEC 4.3). Zufall nur über den Seed. */
import { SAEULEN, type Saeule } from './saeulen';
import { AUSWAHL_GEWICHT, LANGSAM_AB_SPIELERN } from './scoring';
import type { Modus, SpielId } from './typen';
import type { Zufall } from './zufall';

export type AuswahlSpiel = {
  id: SpielId;
  saeule: Saeule;
  minSpieler: number;
  langsam: boolean;
  einstieg: boolean;
  /**
   * Geschätzte Dauer in Sekunden für diese Spielerzahl und diesen Modus (`dauerSekunden` in
   * dauer.ts). Ist sie gesetzt, ersetzt sie die alte Regel „langsam ab 9 Spielern“.
   */
  dauer?: number;
};

export type Verlauf = {
  /** Minispiele der letzten Partie dieser Gruppe bzw. dieses Geräts. */
  letzte: readonly SpielId[];
  vorletzte: readonly SpielId[];
};

export type AuswahlEingabe = {
  /** Spiele, die aktiv sind und genug Inhalt haben. */
  spiele: readonly AuswahlSpiel[];
  anzahl: number;
  spielerzahl: number;
  modus: Modus;
  verlauf: Verlauf;
};

/** Höchstens so viele Mischversuche (SPEC 4.3). */
export const MISCHVERSUCHE = 200;

export function gewicht(spiel: AuswahlSpiel, eingabe: AuswahlEingabe): number {
  let g: number = AUSWAHL_GEWICHT.grund;
  if (eingabe.verlauf.letzte.includes(spiel.id)) g *= AUSWAHL_GEWICHT.letztePartie;
  if (eingabe.verlauf.vorletzte.includes(spiel.id)) g *= AUSWAHL_GEWICHT.vorletztePartie;
  if (spiel.dauer !== undefined) g *= dauerGewicht(spiel.dauer);
  else if (
    eingabe.modus === 'einHandy' &&
    eingabe.spielerzahl >= LANGSAM_AB_SPIELERN &&
    spiel.langsam
  )
    g *= AUSWAHL_GEWICHT.langsamViele;
  return g;
}

/** Bis zu dieser Dauer wird ein Spiel normal oft ausgelost (DECISIONS.md „Ein Handy: kürzere Spiele“). */
export const DAUER_ZIEL_SEKUNDEN = 180;
/** So selten wird ein sehr langes Spiel höchstens: nie ganz ausgeschlossen. */
export const DAUER_GEWICHT_MIN = 0.4;

/** Gewicht nach Dauer: bis 3 Minuten 1, darüber kleiner, aber nie unter 0,4. */
export function dauerGewicht(sekunden: number): number {
  if (sekunden <= DAUER_ZIEL_SEKUNDEN) return 1;
  return Math.max(DAUER_GEWICHT_MIN, DAUER_ZIEL_SEKUNDEN / sekunden);
}

/** Fehler einer Reihenfolge: gleiche Säulen direkt hintereinander, kein Einstiegsspiel vorn. */
export function reihenfolgeFehler(spiele: readonly AuswahlSpiel[]): number {
  let fehler = 0;
  for (let i = 1; i < spiele.length; i += 1) {
    if (spiele[i]?.saeule === spiele[i - 1]?.saeule) fehler += 1;
  }
  if (spiele.some((s) => s.einstieg) && !spiele[0]?.einstieg) fehler += 1;
  return fehler;
}

/**
 * Zieht die Minispiele in ihrer Reihenfolge. Gibt es weniger Kandidaten als nötig, ist das
 * Ergebnis kürzer (SPEC 4.3 Punkt 6).
 */
export function waehleSpiele(eingabe: AuswahlEingabe, zufall: Zufall): SpielId[] {
  const passend = eingabe.spiele.filter((s) => s.minSpieler <= eingabe.spielerzahl);
  // Reichen die übrigen Spiele, kommt keines der letzten Partie wieder, z. B. in der Revanche
  // (DECISIONS „Vorschläge aus dem Prüfbericht“, 8). Sonst kommen sie nur seltener.
  const neue = passend.filter((s) => !eingabe.verlauf.letzte.includes(s.id));
  const kandidaten = neue.length >= eingabe.anzahl ? neue : passend;
  const uebrig = [...kandidaten];
  const gezogen: AuswahlSpiel[] = [];

  const ziehe = (aus: AuswahlSpiel[]) => {
    const index = zufall.gewichtet(aus.map((s) => gewicht(s, eingabe)));
    const spiel = aus[index] as AuswahlSpiel;
    gezogen.push(spiel);
    uebrig.splice(uebrig.indexOf(spiel), 1);
  };

  // 1. Pflichtspiel aus jeder Säule mit Kandidaten, Säulen in zufälliger Reihenfolge.
  for (const saeule of zufall.mischen(SAEULEN)) {
    if (gezogen.length >= eingabe.anzahl) break;
    const ausSaeule = uebrig.filter((s) => s.saeule === saeule);
    if (ausSaeule.length > 0) ziehe(ausSaeule);
  }
  // 2. Den Rest gewichtet ohne Zurücklegen.
  while (gezogen.length < eingabe.anzahl && uebrig.length > 0) ziehe(uebrig);

  // 3. Reihenfolge: bis zu 200 Versuche, die beste gilt.
  let beste = gezogen;
  let besteFehler = reihenfolgeFehler(gezogen);
  for (let versuch = 0; versuch < MISCHVERSUCHE && besteFehler > 0; versuch += 1) {
    const kandidat = zufall.mischen(gezogen);
    const f = reihenfolgeFehler(kandidat);
    if (f < besteFehler) {
      beste = kandidat;
      besteFehler = f;
    }
  }
  return beste.map((s) => s.id);
}
