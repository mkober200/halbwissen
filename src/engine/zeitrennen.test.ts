import { werteZeitrennen } from './zeitrennen';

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

  it('gibt ohne Zeiten niemandem etwas', () => {
    expect(werteZeitrennen({ a: null, b: null }).bonus).toEqual({});
  });
});
