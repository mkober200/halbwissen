import { spaltenFuer } from './gemeinsam';

describe('Spieler-Kacheln passen sich der Spielerzahl an', () => {
  it('zeigt wenige Spieler groß untereinander, viele in 2 oder 3 Spalten', () => {
    expect([3, 4, 5, 8, 9, 12].map((n) => spaltenFuer(n, false))).toEqual([1, 1, 2, 2, 3, 3]);
  });

  it('nimmt auf kleinen Handys schon ab 4 Spielern zwei Spalten', () => {
    expect([3, 4, 8, 12].map((n) => spaltenFuer(n, true))).toEqual([1, 2, 2, 3]);
  });
});
