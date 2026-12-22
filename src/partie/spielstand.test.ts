import { ladeGebuendeltePools } from '../content/gebuendelt';
import { inhaltsQuelle } from '../content/ziehen';
import { neuePartie, type PartieZustand } from '../engine/partie';
import {
  pruefeSpielstand,
  SPIELSTAND_FORMAT,
  type Spielstand,
  type SpielstandDatenbank,
  SqliteSpielstandSpeicher,
} from './spielstand';

const spieler = ['Ana', 'Ben', 'Cem'].map((name, i) => ({ id: `s${i}`, name, avatar: null }));

function partie(): PartieZustand {
  const r = neuePartie({
    modus: 'einHandy',
    laenge: 'normal',
    spieler,
    seed: 5,
    inhalte: inhaltsQuelle(ladeGebuendeltePools(), {}, { schwierigkeit: 2, ab18: false }),
  });
  if (!r.ok) throw new Error(r.grund);
  return r.wert;
}

function stand(aenderung: Partial<PartieZustand> = {}, appStand: string | null = null): Spielstand {
  return {
    format: SPIELSTAND_FORMAT,
    appStand,
    zeit: 1,
    einrichtung: { spieler, laenge: 'normal' },
    zustand: { ...partie(), ...aenderung },
  };
}

/** Kleine Datenbank im Arbeitsspeicher, die die zwei benutzten Befehle versteht. */
class FakeDb implements SpielstandDatenbank {
  zeilen = new Map<string, string>();
  getFirstAsync<T>(_sql: string, schluessel?: string | number | null): Promise<T | null> {
    const wert = this.zeilen.get(String(schluessel));
    return Promise.resolve(wert === undefined ? null : ({ wert } as T));
  }
  runAsync(sql: string, ...p: (string | number | null)[]): Promise<unknown> {
    if (sql.startsWith('DELETE')) this.zeilen.delete(String(p[0]));
    else this.zeilen.set(String(p[0]), String(p[1]));
    return Promise.resolve();
  }
}

describe('Spielstand prüfen', () => {
  it('nimmt einen frischen Stand an', () => {
    const s = stand();
    expect(pruefeSpielstand(JSON.parse(JSON.stringify(s)), null)).not.toBeNull();
  });

  it('verwirft Unbrauchbares', () => {
    expect(pruefeSpielstand(null, null)).toBeNull();
    expect(pruefeSpielstand('kaputt', null)).toBeNull();
    expect(pruefeSpielstand({ ...stand(), format: SPIELSTAND_FORMAT + 1 }, null)).toBeNull();
    expect(pruefeSpielstand(stand({ phase: 'endstand' }), null)).toBeNull();
    expect(pruefeSpielstand(stand({ modus: 'lobby' }), null)).toBeNull();
    expect(pruefeSpielstand(stand({ rundeIndex: 99 }), null)).toBeNull();
    const fremd = stand();
    fremd.zustand.plan[0] = { ...fremd.zustand.plan[0]!, id: 'gibtEsNicht' as never };
    expect(pruefeSpielstand(fremd, null)).toBeNull();
  });

  it('setzt nur mit derselben App-Version fort, wenn beide bekannt sind', () => {
    expect(pruefeSpielstand(stand({}, 'a'), 'a')).not.toBeNull();
    expect(pruefeSpielstand(stand({}, 'a'), 'b')).toBeNull();
    expect(pruefeSpielstand(stand({}, null), 'b')).not.toBeNull();
    expect(pruefeSpielstand(stand({}, 'a'), null)).not.toBeNull();
  });
});

describe('Spielstand in SQLite', () => {
  it('speichert, lädt und löscht die Partie', async () => {
    const db = new FakeDb();
    const speicher = new SqliteSpielstandSpeicher(db, null);
    expect(await speicher.lade()).toBeNull();
    const s = stand();
    await speicher.speichere(s);
    expect(await speicher.lade()).toEqual(JSON.parse(JSON.stringify(s)));
    await speicher.loesche();
    expect(await speicher.lade()).toBeNull();
  });

  it('übersteht kaputtes JSON', async () => {
    const db = new FakeDb();
    db.zeilen.set('laufendePartie', '{kaputt');
    db.zeilen.set('verlauf', '[]');
    const speicher = new SqliteSpielstandSpeicher(db, null);
    expect(await speicher.lade()).toBeNull();
    expect(await speicher.ladeVerlauf()).toBeNull();
  });

  it('merkt sich den Verlauf getrennt von der Partie und lässt Unbekanntes weg', async () => {
    const db = new FakeDb();
    const speicher = new SqliteSpielstandSpeicher(db, null);
    await speicher.speichereVerlauf({ letzte: ['chipturm', 'innereUhr'], vorletzte: [] });
    await speicher.loesche();
    expect(await speicher.ladeVerlauf()).toEqual({
      letzte: ['chipturm', 'innereUhr'],
      vorletzte: [],
    });
    db.zeilen.set('verlauf', JSON.stringify({ letzte: ['weg', 'chipturm'], vorletzte: [] }));
    expect((await speicher.ladeVerlauf())?.letzte).toEqual(['chipturm']);
  });
});
