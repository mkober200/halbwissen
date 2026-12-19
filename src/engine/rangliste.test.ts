import { rangliste, stechenNoetig } from './rangliste';
import type { Spieler } from './typen';

const s = (id: string, chips: number): Spieler => ({ id, name: id, avatar: null, chips });

describe('Rangliste und Stechen-Bedarf (DECISIONS.md)', () => {
  it('braucht ein Stechen nur bei Gleichstand auf Platz 1', () => {
    expect(stechenNoetig([s('a', 900), s('b', 900), s('c', 100)])).toEqual(['a', 'b']);
    expect(stechenNoetig([s('a', 900), s('b', 800), s('c', 800)])).toEqual([]);
  });

  it('setzt den Stechen-Sieger auf Platz 1, den anderen auf Platz 2', () => {
    const plaetze = rangliste([s('a', 900), s('b', 900), s('c', 100)], null, 'b');
    expect(plaetze.map((p) => [p.spieler, p.platz])).toEqual([
      ['b', 1],
      ['a', 2],
      ['c', 3],
    ]);
  });

  it('entscheidet Gleichstand auf Platz 2–5 nach den Chips vor dem Finale', () => {
    const plaetze = rangliste(
      [s('a', 1000), s('b', 500), s('c', 500), s('d', 100)],
      { a: 800, b: 300, c: 700, d: 100 },
      null,
    );
    expect(plaetze.map((p) => [p.spieler, p.platz])).toEqual([
      ['a', 1],
      ['c', 2],
      ['b', 3],
      ['d', 4],
    ]);
  });

  it('lässt geteilte Plätze, wenn nichts entscheidet', () => {
    const plaetze = rangliste([s('a', 1000), s('b', 500), s('c', 500)], { a: 1, b: 2, c: 2 }, null);
    expect(plaetze.map((p) => p.platz)).toEqual([1, 2, 2]);
    // Ohne Stechen-Sieger bleibt Platz 1 geteilt.
    expect(rangliste([s('a', 5), s('b', 5)], { a: 9, b: 1 }, null).map((p) => p.platz)).toEqual([
      1, 1,
    ]);
  });

  it('teilt ab Platz 6 bei Gleichstand', () => {
    const liste = [70, 60, 50, 40, 30, 20, 20].map((c, i) => s(`p${i}`, c));
    const vorFinale = { p5: 99, p6: 1 };
    expect(rangliste(liste, vorFinale, null).map((p) => p.platz)).toEqual([1, 2, 3, 4, 5, 6, 6]);
  });
});
