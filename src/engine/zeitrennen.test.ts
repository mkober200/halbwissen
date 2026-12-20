import { teile, werteZeitrennen } from './zeitrennen';

describe('Zeitrennen (DECISIONS.md „3 Aufgaben, Gesamtzeit“)', () => {
  it('Plätze 1 bis 5: +100, +75, +50, +20, +20, danach und ohne Treffer nichts', () => {
    const w = werteZeitrennen({
      a: 9000,
      b: 7000,
      c: 12000,
      d: null,
      e: 13000,
      f: 14000,
      g: 15000,
    });
    expect(w.reihe).toEqual(['b', 'a', 'c', 'e', 'f', 'g']);
    expect(w.erste).toEqual(['b']);
    expect(w.platz).toEqual({ b: 1, a: 2, c: 3, e: 4, f: 5, g: 6 });
    expect(w.bonus).toEqual({ b: 100, a: 75, c: 50, e: 20, f: 20 });
  });

  it('teilt bei Gleichstand vorn den Bonus, danach kommt Platz 3', () => {
    const w = werteZeitrennen({ a: 5000, b: 5000, c: 6000 });
    expect(w.erste).toEqual(['a', 'b']);
    expect(w.platz).toEqual({ a: 1, b: 1, c: 3 });
    expect(w.bonus).toEqual({ a: 50, b: 50, c: 50 });
  });

  it('teilt bei Gleichstand auf Platz 2 die 75', () => {
    expect(werteZeitrennen({ a: 1, b: 2, c: 2 }).bonus).toEqual({ a: 100, b: 35, c: 35 });
  });

  it('rundet geteilte Boni auf 5 ab', () => {
    expect(teile(100, 3)).toBe(30);
    expect(teile(75, 4)).toBe(15);
    expect(teile(100, 1)).toBe(100);
  });

  it('gibt ohne Zeiten niemandem etwas', () => {
    expect(werteZeitrennen({ a: null, b: null })).toEqual({
      reihe: [],
      erste: [],
      platz: {},
      bonus: {},
    });
  });
});
