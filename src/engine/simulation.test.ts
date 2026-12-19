import { simuliere } from './simulation';

describe('Bot-Simulation (SPEC 20, Phase 2)', () => {
  it('spielt 100 zufällige Partien ohne Hänger und Regelverstoß', () => {
    const ergebnis = simuliere(100);
    expect(ergebnis.fehler).toEqual([]);
    expect(ergebnis.partien).toBe(100);
  });
});
