import { leseAvatar } from '../engine/avatar';
import {
  FluechtigerMitspielerSpeicher,
  ICH,
  letzteRunde,
  type MitspielerDatenbank,
  SqliteMitspielerSpeicher,
} from './mitspieler';

function testDatenbank(): MitspielerDatenbank {
  const tabelle = new Map<
    string,
    { id: string; name: string; avatar: string | null; zuletzt: number }
  >();
  return {
    getAllAsync: <T>() => Promise.resolve([...tabelle.values()] as T[]),
    runAsync: (sql, ...p) => {
      if (sql.startsWith('DELETE')) tabelle.delete(p[0] as string);
      else
        tabelle.set(p[0] as string, {
          id: p[0] as string,
          name: p[1] as string,
          avatar: p[2] as string | null,
          zuletzt: p[3] as number,
        });
      return Promise.resolve();
    },
    withTransactionAsync: (aufgabe) => aufgabe(),
  };
}

const ana = { id: 'a', name: 'Ana', avatar: leseAvatar({ figur: 1, farbe: 2 }) };
const ben = { id: 'b', name: 'Ben', avatar: null };

describe.each([
  ['im Arbeitsspeicher', () => new FluechtigerMitspielerSpeicher()],
  ['in SQLite', () => new SqliteMitspielerSpeicher(testDatenbank())],
])('Zuletzt genutzte Mitspieler %s (SPEC 3.2)', (_name, neu) => {
  it('merkt Mitspieler, neueste zuerst, ohne das eigene Profil', async () => {
    const speicher = neu();
    await speicher.merke([ana, { id: ICH, name: 'Ich', avatar: null }], 100);
    await speicher.merke([ben], 200);
    const liste = await speicher.lade();
    expect(liste.map((m) => m.id)).toEqual(['b', 'a']);
    expect(liste[1]).toEqual({ ...ana, zuletzt: 100 });
    expect(letzteRunde(liste).map((m) => m.id)).toEqual(['b']);
  });

  it('entfernt Mitspieler', async () => {
    const speicher = neu();
    await speicher.merke([ana, ben], 100);
    await speicher.entferne('a');
    expect((await speicher.lade()).map((m) => m.id)).toEqual(['b']);
  });
});
