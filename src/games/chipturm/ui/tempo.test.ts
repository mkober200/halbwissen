import { gleite, tempo } from './ChipturmRunde';

describe('Chipturm: Tempo des Chips (DECISIONS.md „Chipturm ohne Timer, immer schneller“)', () => {
  it('startet 30 % langsamer als früher (90) und wird mit jedem Chip schneller, ohne Grenze', () => {
    expect(tempo(0)).toBeCloseTo(63);
    for (let h = 1; h <= 60; h += 1) expect(tempo(h)).toBeGreaterThan(tempo(h - 1));
    // Ab etwa 30 Chips quert der Chip das Spielfeld in unter einer halben Sekunde.
    expect(tempo(30)).toBeGreaterThan(400);
  });
});

describe('Chipturm: der gleitende Chip bleibt auf dem Tisch (Hänger 25.12.2026)', () => {
  it('dreht an den Wänden um, auch bei riesigem Weg', () => {
    expect(gleite(0, 1, 10, 50)).toEqual({ x: 10, richtung: 1 });
    expect(gleite(45, 1, 10, 50)).toEqual({ x: 45, richtung: -1 });
    let lage = { x: 0, richtung: 1 as 1 | -1 };
    // Früher schaukelte sich die Lage bei großem Weg bis ins Unendliche auf.
    for (let i = 0; i < 2000; i += 1) {
      lage = gleite(lage.x, lage.richtung, tempo(60) * 0.05, 3);
      expect(Math.abs(lage.x)).toBeLessThanOrEqual(3);
      expect(Number.isFinite(lage.x)).toBe(true);
    }
  });

  it('kommt mit einem Turm so breit wie der Tisch und kaputten Werten zurecht', () => {
    expect(gleite(5, 1, 10, 0)).toEqual({ x: 0, richtung: 1 });
    expect(gleite(Number.NaN, -1, 10, 20)).toEqual({ x: 0, richtung: -1 });
  });
});
