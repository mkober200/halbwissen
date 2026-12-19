import { spaltenFuer } from './gemeinsam';

describe('Spieler-Kacheln passen sich der Spielerzahl an', () => {
  it('zeigt bis 3 Spieler groß untereinander, ab 4 in 2 und ab 9 in 3 Spalten', () => {
    expect([3, 4, 5, 8, 9, 12].map((n) => spaltenFuer(n, false))).toEqual([1, 2, 2, 2, 3, 3]);
  });

  it('nimmt auf kleinen Handys ab 10 Spielern vier Spalten', () => {
    expect([3, 4, 9, 10, 12].map((n) => spaltenFuer(n, true))).toEqual([1, 2, 3, 4, 4]);
  });
});
