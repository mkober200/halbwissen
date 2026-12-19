import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { fuehreMigrationenAus } from './migrationen';

const DATEINAME = 'halbwissen.db';

let offen: Promise<SQLiteDatabase> | null = null;

/** Die lokale Datenbank, beim ersten Aufruf geöffnet und auf den neuesten Stand migriert. */
export function datenbank(): Promise<SQLiteDatabase> {
  offen ??= (async () => {
    const db = await openDatabaseAsync(DATEINAME);
    await fuehreMigrationenAus(db);
    return db;
  })().catch((fehler: unknown) => {
    // Beim nächsten Aufruf erneut versuchen.
    offen = null;
    throw fehler;
  });
  return offen;
}
