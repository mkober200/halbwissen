import {
  FluechtigerGesehenSpeicher,
  type GesehenDatenbank,
  SqliteGesehenSpeicher,
} from './gesehen';

/** Bildet die Tabelle `gesehen` im Arbeitsspeicher nach. */
function testDatenbank(): GesehenDatenbank {
  const tabelle = new Map<string, number>();
  return {
    getAllAsync: <T>() => Promise.resolve([...tabelle].map(([id, zeit]) => ({ id, zeit })) as T[]),
    runAsync: (_sql, id, zeit) => {
      tabelle.set(id as string, zeit as number);
      return Promise.resolve();
    },
    withTransactionAsync: (aufgabe) => aufgabe(),
  };
}

describe.each([
  ['im Arbeitsspeicher', () => new FluechtigerGesehenSpeicher()],
  ['in SQLite', () => new SqliteGesehenSpeicher(testDatenbank())],
])('Gesehen-Verlauf %s (SPEC 17.7)', (_name, neu) => {
  it('merkt gesehene Einträge mit dem letzten Zeitpunkt', async () => {
    const speicher = neu();
    await speicher.merke(['sw-000001', 'sw-000002'], 100);
    await speicher.merke(['sw-000001'], 200);
    expect(await speicher.lade()).toEqual({ 'sw-000001': 200, 'sw-000002': 100 });
  });

  it('ist am Anfang leer', async () => {
    expect(await neu().lade()).toEqual({});
  });
});
