import { werteZeitrennen } from './zeitrennen';

describe('Zeitrennen (DECISIONS.md „3 Aufgaben, Gesamtzeit“)', () => {
  it('8 Spieler: Plätze 1 bis 5 +150, +115, +75, +30, +30, danach und ohne Treffer nichts', () => {
    const w = werteZeitrennen({
      a: 9000,
      b: 7000,
      c: 12000,
      d: null,
      e: 13000,
      f: 14000,
      g: 15000,
      h: 16000,
    });
    expect(w.reihe).toEqual(['b', 'a', 'c', 'e', 'f', 'g', 'h']);
    expect(w.erste).toEqual(['b']);
    expect(w.platz).toEqual({ b: 1, a: 2, c: 3, e: 4, f: 5, g: 6, h: 7 });
    expect(w.bonus).toEqual({ b: 150, a: 115, c: 75, e: 30, f: 30 });
  });

  it('3 Spieler: +150, +75; wer eine Aufgabe nicht geschafft hat, bekommt nichts', () => {
    expect(werteZeitrennen({ a: 9000, b: 7000, c: 12000 }).bonus).toEqual({ b: 150, a: 75 });
    expect(werteZeitrennen({ a: 9000, b: 7000, c: 12000 }, ['a']).bonus).toEqual({ b: 150 });
  });

  it('gibt ohne Zeiten niemandem etwas', () => {
    expect(werteZeitrennen({ a: null, b: null }).bonus).toEqual({});
  });
});
