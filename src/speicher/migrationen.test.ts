import { fuehreMigrationenAus, type Migration, type MigrierbareDatenbank } from './migrationen';

/** Eine Datenbank, die nur mitschreibt, was ausgeführt wird. */
function testDatenbank(startVersion = 0) {
  const ausgefuehrt: string[] = [];
  let version = startVersion;
  const db: MigrierbareDatenbank = {
    getFirstAsync: <T>() => Promise.resolve({ user_version: version } as T),
    execAsync: (sql: string) => {
      ausgefuehrt.push(sql);
      const treffer = /PRAGMA user_version = (\d+)/.exec(sql);
      if (treffer) version = Number(treffer[1]);
      return Promise.resolve();
    },
    withTransactionAsync: (aufgabe) => aufgabe(),
  };
  return { db, ausgefuehrt, version: () => version };
}

const MIGRATIONEN: Migration[] = [
  { version: 2, sql: 'CREATE TABLE b (x);' },
  { version: 1, sql: 'CREATE TABLE a (x);' },
];

describe('Migrationen der lokalen Datenbank', () => {
  it('führt auf einer neuen Datenbank alle Migrationen der Reihe nach aus', async () => {
    const { db, ausgefuehrt, version } = testDatenbank();
    await expect(fuehreMigrationenAus(db, MIGRATIONEN)).resolves.toBe(2);
    expect(ausgefuehrt).toEqual([
      'CREATE TABLE a (x);',
      'PRAGMA user_version = 1',
      'CREATE TABLE b (x);',
      'PRAGMA user_version = 2',
    ]);
    expect(version()).toBe(2);
  });

  it('führt nur Migrationen aus, die neuer als der gespeicherte Stand sind', async () => {
    const { db, ausgefuehrt } = testDatenbank(1);
    await fuehreMigrationenAus(db, MIGRATIONEN);
    expect(ausgefuehrt).toEqual(['CREATE TABLE b (x);', 'PRAGMA user_version = 2']);
  });

  it('tut nichts, wenn die Datenbank schon aktuell ist', async () => {
    const { db, ausgefuehrt } = testDatenbank(2);
    await expect(fuehreMigrationenAus(db, MIGRATIONEN)).resolves.toBe(2);
    expect(ausgefuehrt).toEqual([]);
  });
});
