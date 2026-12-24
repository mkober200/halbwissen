import { nacheinander } from './nacheinander';
import { SqliteNachbau } from './sqliteNachbau';
import { SqliteSpeicher } from '../einstellungen/speicher';

describe('Transaktionen nacheinander (Nachtest 10c)', () => {
  it('verliert ohne Warteschlange beide gleichzeitigen Speicherungen, wie expo-sqlite', async () => {
    const db = new SqliteNachbau();
    const speicher = new SqliteSpeicher(db);
    const ergebnisse = await Promise.allSettled([
      speicher.speichere({ letzterRaum: 'NEUU' }),
      speicher.speichere({ letzterRaumZeit: 123 }),
    ]);
    expect(ergebnisse.map((e) => e.status)).toEqual(['rejected', 'rejected']);
    expect(db.zeilen.size).toBe(0);
  });

  it('speichert gleichzeitige Transaktionen nacheinander und behält beide', async () => {
    const db = nacheinander(new SqliteNachbau());
    const speicher = new SqliteSpeicher(db);
    await Promise.all([
      speicher.speichere({ letzterRaum: 'NEUU' }),
      speicher.speichere({ letzterRaumZeit: 123 }),
      speicher.speichere({ name: 'Mia' }),
    ]);
    expect(await speicher.lade()).toEqual({
      letzterRaum: 'NEUU',
      letzterRaumZeit: 123,
      name: 'Mia',
    });
  });

  it('lässt die nächste Transaktion laufen, auch wenn eine scheitert', async () => {
    const db = nacheinander(new SqliteNachbau());
    const schief = db.withTransactionAsync(() => Promise.reject(new Error('kaputt')));
    const gut = new SqliteSpeicher(db).speichere({ letzterRaum: 'NEUU' });
    await expect(schief).rejects.toThrow('kaputt');
    await gut;
    expect(db.zeilen.get('letzterRaum')).toBe('"NEUU"');
  });
});
