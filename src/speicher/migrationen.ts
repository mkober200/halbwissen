/**
 * Schema der lokalen Datenbank als nummerierte Migrationen (SPEC 18.1: expo-sqlite).
 * Der erreichte Stand steht in `PRAGMA user_version`. Neue Tabellen kommen nur als
 * neue Migration mit der nächsten Nummer dazu, alte Migrationen bleiben unverändert.
 */

export type Migration = { version: number; sql: string };

/** Was die Migrationen von der Datenbank brauchen. Erfüllt von `SQLiteDatabase` aus expo-sqlite. */
export type MigrierbareDatenbank = {
  getFirstAsync<T>(sql: string): Promise<T | null>;
  execAsync(sql: string): Promise<void>;
  withTransactionAsync(aufgabe: () => Promise<void>): Promise<void>;
};

export const MIGRATIONEN: readonly Migration[] = [
  {
    version: 1,
    sql: 'CREATE TABLE IF NOT EXISTS einstellungen (schluessel TEXT PRIMARY KEY NOT NULL, wert TEXT NOT NULL);',
  },
  {
    // Gesehen-Verlauf (SPEC 17.7): Eintrags-ID und wann er zuletzt angezeigt wurde.
    version: 2,
    sql: 'CREATE TABLE IF NOT EXISTS gesehen (id TEXT PRIMARY KEY NOT NULL, zeit INTEGER NOT NULL);',
  },
  {
    // Zuletzt genutzte Mitspieler im Ein-Handy-Modus (SPEC 3.2). Avatar als JSON.
    version: 3,
    sql: 'CREATE TABLE IF NOT EXISTS mitspieler (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, avatar TEXT, zuletzt INTEGER NOT NULL);',
  },
  {
    // Laufende Partie für „Partie fortsetzen?“ und Verlauf der letzten Partien, je als JSON.
    version: 4,
    sql: 'CREATE TABLE IF NOT EXISTS ablage (schluessel TEXT PRIMARY KEY NOT NULL, wert TEXT NOT NULL);',
  },
  {
    // Wie oft jedes Profil (Spielername) ein Spiel gespielt hat, für das Banner (SPEC 10.2).
    version: 5,
    sql: 'CREATE TABLE IF NOT EXISTS gespielt (profil TEXT NOT NULL, spiel TEXT NOT NULL, anzahl INTEGER NOT NULL, PRIMARY KEY (profil, spiel));',
  },
];

/** Führt alle Migrationen aus, die neuer sind als der gespeicherte Stand. Gibt den neuen Stand zurück. */
export async function fuehreMigrationenAus(
  db: MigrierbareDatenbank,
  migrationen: readonly Migration[] = MIGRATIONEN,
): Promise<number> {
  const zeile = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let stand = zeile?.user_version ?? 0;
  const sortiert = [...migrationen].sort((a, b) => a.version - b.version);
  for (const migration of sortiert) {
    if (migration.version <= stand) continue;
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration.sql);
      await db.execAsync(`PRAGMA user_version = ${migration.version}`);
    });
    stand = migration.version;
  }
  return stand;
}
