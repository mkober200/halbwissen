/**
 * Räumt die Lobby-Datenbank auf (DECISIONS.md „Lobby: alte Räume automatisch löschen“):
 * - Räume, deren Host sich seit 24 Stunden nicht mehr gemeldet hat (`meta/herzschlag`), oder
 *   Räume ohne `meta` (abgebrochen) werden ganz gelöscht.
 * - Die Zeitsperre des Kontaktformulars (`kontakt/<uid>/zuletzt`) wird nach einem Tag gelöscht,
 *   wenn unter dieser Kennung keine Nachricht mehr liegt. Nachrichten selbst löscht nur der
 *   Anbieter, nachdem er sie beantwortet hat.
 *
 * Die Funktion läuft mit Admin-Rechten; die Sicherheitsregeln gelten für sie nicht.
 */
import type { Database } from 'firebase-admin/database';

export const RAUM_LOESCHEN_NACH_MS = 24 * 60 * 60 * 1000;
export const ZEITSPERRE_LOESCHEN_NACH_MS = 24 * 60 * 60 * 1000;

export type Bericht = { raeume: string[]; zeitsperren: number };

export async function raeumeAuf(db: Database, jetzt: number): Promise<Bericht> {
  const grenze = jetzt - RAUM_LOESCHEN_NACH_MS;
  // Nur die veralteten Räume laden (Index auf meta/herzschlag in den Regeln). Räume ohne
  // Herzschlag stehen bei orderByChild vorne und sind damit dabei.
  const alt = await db.ref('raeume').orderByChild('meta/herzschlag').endAt(grenze).get();
  const loeschen: Record<string, null> = {};
  const raeume: string[] = [];
  alt.forEach((raum) => {
    const herzschlag = raum.child('meta/herzschlag').val();
    if (typeof herzschlag !== 'number' || herzschlag <= grenze) {
      loeschen[`raeume/${raum.key}`] = null;
      raeume.push(raum.key!);
    }
  });

  // Zeitsperren: nur die flachen Schlüssel unter kontakt/ lesen wäre ideal; die Datenmenge ist
  // aber klein (eine Zahl pro Gerät, das je geschrieben hat, plus offene Nachrichten).
  const sperrGrenze = jetzt - ZEITSPERRE_LOESCHEN_NACH_MS;
  const kontakt = await db.ref('kontakt').get();
  let zeitsperren = 0;
  kontakt.forEach((eintrag) => {
    const zuletzt = eintrag.child('zuletzt').val();
    if (
      !eintrag.child('nachrichten').exists() &&
      (typeof zuletzt !== 'number' || zuletzt <= sperrGrenze)
    ) {
      loeschen[`kontakt/${eintrag.key}`] = null;
      zeitsperren += 1;
    }
  });

  if (Object.keys(loeschen).length > 0) await db.ref().update(loeschen);
  return { raeume, zeitsperren };
}
