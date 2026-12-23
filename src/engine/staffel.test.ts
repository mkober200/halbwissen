import { anteile, boniProPlatz, platzBonus, teile, werteStaffel } from './staffel';

describe('Chips nach Platz (DECISIONS.md „nach Spielerzahl“)', () => {
  it('3–4 Spieler 100/50 %, 5–7 100/60/30 %, 8–12 100/75/50/20/20 %, ohne Zahl nur Platz 1', () => {
    expect(anteile(3)).toEqual([1, 0.5]);
    expect(anteile(4)).toEqual([1, 0.5]);
    expect(anteile(5)).toEqual([1, 0.6, 0.3]);
    expect(anteile(7)).toEqual([1, 0.6, 0.3]);
    expect(anteile(8)).toEqual([1, 0.75, 0.5, 0.2, 0.2]);
    expect(anteile(12)).toEqual([1, 0.75, 0.5, 0.2, 0.2]);
    expect(anteile()).toEqual([1]);
  });

  it('rechnet die Staffel für alle Siegerboni, auf 5 abgerundet', () => {
    const reihe = (sieger: number, n: number) =>
      [0, 1, 2, 3, 4, 5].map((i) => platzBonus(sieger, i, n));
    expect(reihe(100, 12)).toEqual([100, 75, 50, 20, 20, 0]);
    expect(reihe(150, 8)).toEqual([150, 110, 75, 30, 30, 0]);
    expect(reihe(300, 8)).toEqual([300, 225, 150, 60, 60, 0]);
    expect(reihe(150, 6)).toEqual([150, 90, 45, 0, 0, 0]);
    expect(reihe(300, 5)).toEqual([300, 180, 90, 0, 0, 0]);
    expect(reihe(150, 3)).toEqual([150, 75, 0, 0, 0, 0]);
    expect(reihe(100, 4)).toEqual([100, 50, 0, 0, 0, 0]);
    expect(platzBonus(150, 1)).toBe(0);
  });

  it('größer oder kleiner besser', () => {
    const werte = { a: 3, b: 9, c: 5, d: 1, e: 7 };
    const gross = werteStaffel(werte, { sieger: 100, kleinerBesser: false, spielerzahl: 5 });
    expect(gross.reihe).toEqual(['b', 'e', 'c', 'a', 'd']);
    expect(gross.bonus).toEqual({ b: 100, e: 60, c: 30 });
    const klein = werteStaffel(werte, { sieger: 100, kleinerBesser: true, spielerzahl: 5 });
    expect(klein.bonus).toEqual({ d: 100, a: 60, c: 30 });
    expect(klein.zweite).toEqual(['a']);
  });

  it('Gleichstand legt die belegten Plätze zusammen und teilt, danach kommt der übernächste Platz', () => {
    const w = werteStaffel(
      { a: 5, b: 5, c: 6 },
      { sieger: 100, kleinerBesser: true, spielerzahl: 8 },
    );
    expect(w.erste).toEqual(['a', 'b']);
    expect(w.zweite).toEqual([]);
    expect(w.platz).toEqual({ a: 1, b: 1, c: 3 });
    // (100 + 75) : 2 = 87,5 → 85 je, dann Platz 3.
    expect(w.bonus).toEqual({ a: 85, b: 85, c: 50 });
    // Zwei Zweite: (75 + 50) : 2 = 62,5 → 60.
    expect(
      werteStaffel({ a: 1, b: 2, c: 2 }, { sieger: 100, kleinerBesser: true, spielerzahl: 8 })
        .bonus,
    ).toEqual({ a: 100, b: 60, c: 60 });
    // Das Beispiel aus der Anleitung: zwei Erste bei 8 Spielern (150 + 110) : 2 = 130.
    expect(
      werteStaffel({ a: 9, b: 9, c: 5 }, { sieger: 150, kleinerBesser: false, spielerzahl: 8 })
        .bonus,
    ).toEqual({ a: 130, b: 130, c: 75 });
    // Drei gleichauf an der Grenze (Plätze 4 bis 6 von 5 bezahlten): (30 + 30 + 0) : 3 = 20.
    expect(
      werteStaffel(
        { a: 1, b: 2, c: 3, d: 4, e: 4, f: 4 },
        { sieger: 150, kleinerBesser: true, spielerzahl: 8 },
      ).bonus,
    ).toEqual({ a: 150, b: 110, c: 75, d: 20, e: 20, f: 20 });
    // Nur der Sieger: zwei Gleiche teilen sich den Bonus.
    expect(werteStaffel({ a: 1, b: 1, c: 2 }, { sieger: 150, kleinerBesser: true }).bonus).toEqual({
      a: 75,
      b: 75,
    });
  });

  it('wer falsch liegt, behält seinen Platz, bekommt aber nichts', () => {
    const w = werteStaffel(
      { a: 1, b: 2, c: 3 },
      { sieger: 100, kleinerBesser: true, spielerzahl: 6, ohneBonus: ['b'] },
    );
    expect(w.platz).toEqual({ a: 1, b: 2, c: 3 });
    expect(w.bonus).toEqual({ a: 100, c: 30 });
  });

  it('nur durch „Antwort klauen“ gleichauf: beide den vollen Bonus', () => {
    const w = werteStaffel(
      { dieb: 5, opfer: 5, c: 9 },
      { sieger: 150, kleinerBesser: true, geklaut: { dieb: 'opfer' } },
    );
    expect(w.bonus).toEqual({ dieb: 150, opfer: 150 });
  });

  it('rundet geteilte Boni auf 5 ab', () => {
    expect(teile(100, 3)).toBe(30);
    expect(teile(75, 4)).toBe(15);
    expect(teile(100, 1)).toBe(100);
  });
});

describe('Boni aller Plätze für die Erklärung (Spielkarte, Anleitung)', () => {
  it('nennt genau die Beträge, die auch gewertet werden', () => {
    expect(boniProPlatz(150, 3)).toEqual([150, 75]);
    expect(boniProPlatz(150, 6)).toEqual([150, 90, 45]);
    expect(boniProPlatz(150, 10)).toEqual([150, 110, 75, 30, 30]);
    expect(boniProPlatz(300, 5)).toEqual([300, 180, 90]);
    expect(boniProPlatz(100, 12)).toEqual([100, 75, 50, 20, 20]);
    for (const zahl of [3, 4, 5, 7, 8, 12])
      boniProPlatz(150, zahl).forEach((bonus, index) =>
        expect(bonus).toBe(platzBonus(150, index, zahl)),
      );
  });
});
