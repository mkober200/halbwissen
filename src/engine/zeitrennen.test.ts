import { werteZeitrennen } from './zeitrennen';

describe('Zeitrennen (DECISIONS.md „3 Aufgaben, Gesamtzeit“)', () => {
  it('8 Spieler: Plätze 1 bis 5 +150, +110, +75, +30, +30, danach und ohne Treffer nichts', () => {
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
    expect(w.bonus).toEqual({ b: 150, a: 110, c: 75, e: 30, f: 30 });
  });

  it('3 Spieler: +150, +75; wer eine Aufgabe weniger hat, rutscht hinter alle mit allen', () => {
    expect(werteZeitrennen({ a: 9000, b: 7000, c: 12000 }).bonus).toEqual({ b: 150, a: 75 });
    expect(werteZeitrennen({ a: 9000, b: 7000, c: 12000 }, ['a'], { a: 2 }).bonus).toEqual({
      b: 150,
      c: 75,
    });
  });

  it('gibt ohne Zeiten niemandem etwas', () => {
    expect(werteZeitrennen({ a: null, b: null }).bonus).toEqual({});
  });

  it('wer eine Aufgabe nicht geschafft hat, kommt hinter alle, die alles geschafft haben', () => {
    // a ist insgesamt am schnellsten, hat aber eine Aufgabe verpasst.
    const w = werteZeitrennen({ a: 17000, b: 24000, c: 27000, d: 30000, e: 31000 }, ['a'], {
      a: 2,
    });
    expect(w.reihe).toEqual(['b', 'c', 'd', 'e', 'a']);
    expect(w.erste).toEqual(['b']);
    expect(w.platz).toEqual({ b: 1, c: 2, d: 3, e: 4, a: 5 });
    expect(w.bonus).toEqual({ b: 150, c: 90, d: 45 });
  });

  it('auch wer nicht alles schafft, bekommt die Chips seines Platzes (Lars 24.12.2026)', () => {
    // b ist langsamer, hat aber 2 Aufgaben geschafft, a nur eine.
    const w = werteZeitrennen({ a: 17000, b: 24000, c: null }, ['a', 'b'], { a: 1, b: 2 });
    expect(w.erste).toEqual(['b']);
    expect(w.platz).toEqual({ b: 1, a: 2 });
    expect(w.bonus).toEqual({ b: 150, a: 75 });
    // Gleich viele geschafft: der Schnellere.
    const gleich = werteZeitrennen({ a: 17000, b: 24000, c: 9000 }, ['a', 'b', 'c'], {
      a: 2,
      b: 2,
      c: 1,
    });
    expect(gleich.erste).toEqual(['a']);
    expect(gleich.reihe).toEqual(['a', 'b', 'c']);
    expect(gleich.bonus).toEqual({ a: 150, b: 75 });
  });

  it('8 Spieler: erst alle mit 3, dann mit 2, dann mit 1 Aufgabe, jeweils nach Zeit', () => {
    const w = werteZeitrennen(
      { a: 50000, b: 30000, c: 20000, d: 10000, e: 25000, f: 90000, g: 60000, h: 15000 },
      ['b', 'c', 'd', 'e', 'f', 'g', 'h'],
      { b: 2, c: 2, d: 1, e: 1, f: 2, g: 0, h: 0 },
    );
    expect(w.reihe).toEqual(['a', 'c', 'b', 'f', 'd', 'e', 'h', 'g']);
    expect(w.bonus).toEqual({ a: 150, c: 110, b: 75, f: 30, d: 30 });
    expect(w.erste).toEqual(['a']);
  });

  it('wer keine Aufgabe schafft, bekommt nichts und ist nie Erster', () => {
    const w = werteZeitrennen({ a: 90000, b: 80000, c: 85000 }, ['a', 'b', 'c'], {
      a: 0,
      b: 0,
      c: 1,
    });
    expect(w.reihe).toEqual(['c', 'b', 'a']);
    expect(w.bonus).toEqual({ c: 150 });
    const keiner = werteZeitrennen({ a: 90000, b: 80000 }, ['a', 'b'], { a: 0, b: 0 });
    expect(keiner.erste).toEqual([]);
    expect(keiner.bonus).toEqual({});
  });

  it('wer alles schafft, bleibt vorn, auch vor dem mit mehr Tempo', () => {
    const w = werteZeitrennen({ a: 40000, b: 9000 }, ['b'], { a: 3, b: 2 });
    expect(w.erste).toEqual(['a']);
    expect(w.bonus).toEqual({ a: 150, b: 75 });
  });
});
