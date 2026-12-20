import { platzBonus, teile, werteStaffel } from './staffel';

describe('Chips nach Platz (DECISIONS.md „100/75/50/20/20 %“)', () => {
  it('rechnet die Staffel für alle Siegerboni, auf 5 gerundet', () => {
    expect([0, 1, 2, 3, 4, 5].map((i) => platzBonus(100, i))).toEqual([100, 75, 50, 20, 20, 0]);
    expect([0, 1, 2, 3, 4].map((i) => platzBonus(150, i))).toEqual([150, 115, 75, 30, 30]);
    expect([0, 1, 2, 3, 4].map((i) => platzBonus(300, i))).toEqual([300, 225, 150, 60, 60]);
  });

  it('größer oder kleiner besser', () => {
    const gross = werteStaffel({ a: 3, b: 9, c: 5 }, { sieger: 100, kleinerBesser: false });
    expect(gross.reihe).toEqual(['b', 'c', 'a']);
    expect(gross.bonus).toEqual({ b: 100, c: 75, a: 50 });
    const klein = werteStaffel({ a: 3, b: 9, c: 5 }, { sieger: 100, kleinerBesser: true });
    expect(klein.bonus).toEqual({ a: 100, c: 75, b: 50 });
    expect(klein.zweite).toEqual(['c']);
  });

  it('Gleichstand teilt den Bonus des Platzes, danach kommt der übernächste Platz', () => {
    const w = werteStaffel({ a: 5, b: 5, c: 6 }, { sieger: 100, kleinerBesser: true });
    expect(w.erste).toEqual(['a', 'b']);
    expect(w.zweite).toEqual([]);
    expect(w.platz).toEqual({ a: 1, b: 1, c: 3 });
    expect(w.bonus).toEqual({ a: 50, b: 50, c: 50 });
    expect(werteStaffel({ a: 1, b: 2, c: 2 }, { sieger: 100, kleinerBesser: true }).bonus).toEqual({
      a: 100,
      b: 35,
      c: 35,
    });
  });

  it('nur durch „Antwort klauen“ gleichauf: beide den vollen Bonus', () => {
    const w = werteStaffel(
      { dieb: 5, opfer: 5, c: 9 },
      { sieger: 150, kleinerBesser: true, geklaut: { dieb: 'opfer' } },
    );
    expect(w.bonus).toEqual({ dieb: 150, opfer: 150, c: 75 });
  });

  it('rundet geteilte Boni auf 5 ab', () => {
    expect(teile(100, 3)).toBe(30);
    expect(teile(75, 4)).toBe(15);
    expect(teile(100, 1)).toBe(100);
  });
});
