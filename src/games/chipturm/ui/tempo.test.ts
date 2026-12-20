import { tempo } from './ChipturmRunde';

describe('Chipturm: Tempo des Chips (DECISIONS.md „Chipturm ohne Timer, immer schneller“)', () => {
  it('startet 30 % langsamer als früher (90) und wird mit jedem Chip schneller, ohne Grenze', () => {
    expect(tempo(0)).toBeCloseTo(63);
    for (let h = 1; h <= 60; h += 1) expect(tempo(h)).toBeGreaterThan(tempo(h - 1));
    // Ab etwa 30 Chips quert der Chip das Spielfeld in unter einer halben Sekunde.
    expect(tempo(30)).toBeGreaterThan(400);
  });
});
