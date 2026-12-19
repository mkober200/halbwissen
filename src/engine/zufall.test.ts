import { Zufall } from './zufall';

describe('Zufall mit Seed (SPEC 18.3)', () => {
  it('liefert bei gleichem Seed dieselbe Folge', () => {
    const a = new Zufall(42);
    const b = new Zufall(42);
    expect(Array.from({ length: 20 }, () => a.zahl())).toEqual(
      Array.from({ length: 20 }, () => b.zahl()),
    );
  });

  it('setzt mit dem gespeicherten Stand genau dort fort', () => {
    const a = new Zufall(7);
    a.zahl();
    const fortsetzung = new Zufall(a.seed);
    expect(fortsetzung.zahl()).toBe(a.zahl());
  });

  it('bleibt in den Grenzen', () => {
    const z = new Zufall(1);
    for (let i = 0; i < 1000; i += 1) {
      const wert = z.ganz(5);
      expect(wert).toBeGreaterThanOrEqual(0);
      expect(wert).toBeLessThan(5);
    }
  });

  it('mischt ohne etwas zu verlieren', () => {
    const z = new Zufall(3);
    expect(z.mischen([1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('zieht Gewicht 0 nie', () => {
    const z = new Zufall(9);
    for (let i = 0; i < 500; i += 1) expect(z.gewichtet([0, 1, 0, 2])).not.toBe(0);
  });
});
