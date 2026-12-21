import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Im Browser (Web-App) gibt es keine SQLite-Datenbank; die Speicher nutzen dort die Ablage
 * (`./ablage.ts`). Diese Fassung verhindert, dass expo-sqlite samt WebAssembly mitgeladen wird.
 */
export function datenbank(): Promise<SQLiteDatabase> {
  return Promise.reject(new Error('Im Browser gibt es keine SQLite-Datenbank.'));
}
