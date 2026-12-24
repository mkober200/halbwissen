import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { fuehreMigrationenAus } from './migrationen';
import { nacheinander } from './nacheinander';

const DATEINAME = 'halbwissen.db';

let offen: Promise<SQLiteDatabase> | null = null;

/** Die lokale Datenbank, beim ersten Aufruf geöffnet und auf den neuesten Stand migriert. */
export function datenbank(): Promise<SQLiteDatabase> {
  offen ??= (async () => {
    // Einstellungen, Gesehen-Verlauf und Ablage teilen sich diese Verbindung: Transaktionen nur
    // nacheinander, sonst reißt eine die andere mit (`nacheinander`).
    const db = nacheinander(await openDatabaseAsync(DATEINAME));
    await fuehreMigrationenAus(db);
    return db;
  })().catch((fehler: unknown) => {
    // Beim nächsten Aufruf erneut versuchen.
    offen = null;
    throw fehler;
  });
  return offen;
}
