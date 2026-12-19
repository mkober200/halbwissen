import { reglerSchritt, wertAusPosition } from './EinsatzRegler';

describe('Einsatz-Regler im Finale', () => {
  it('rechnet die Position auf der Spur in einen Einsatz von 0 bis zum Chipstand um', () => {
    expect(wertAusPosition(0, 300, 1200)).toBe(0);
    expect(wertAusPosition(300, 300, 1200)).toBe(1200);
    expect(wertAusPosition(150, 300, 1200)).toBe(600);
    expect(wertAusPosition(-20, 300, 1200)).toBe(0);
    expect(wertAusPosition(500, 300, 1200)).toBe(1200);
  });

  it('rundet ab 1.000 Chips auf Zehner, darunter auf ganze Chips', () => {
    expect(reglerSchritt(1000)).toBe(10);
    expect(reglerSchritt(999)).toBe(1);
    expect(wertAusPosition(101, 300, 1200) % 10).toBe(0);
    expect(wertAusPosition(1, 300, 37)).toBe(0);
    expect(wertAusPosition(299, 300, 37)).toBe(37);
  });

  it('gibt ohne Chips oder ohne Breite 0 zurück', () => {
    expect(wertAusPosition(100, 0, 500)).toBe(0);
    expect(wertAusPosition(100, 300, 0)).toBe(0);
  });
});
