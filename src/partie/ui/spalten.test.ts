import { spaltenFuer } from './gemeinsam';

describe('Spieler-Kacheln passen sich der Spielerzahl an', () => {
  it('zeigt bis 3 Spieler groß untereinander, ab 4 in 2 und ab 9 in 3 Spalten', () => {
    expect([3, 4, 5, 8, 9, 12].map((n) => spaltenFuer(n, false))).toEqual([1, 2, 2, 2, 3, 3]);
  });

  it('nimmt auf kleinen Handys ab 10 Spielern vier Spalten', () => {
    expect([3, 4, 9, 10, 12].map((n) => spaltenFuer(n, true))).toEqual([1, 2, 3, 4, 4]);
  });

  // DECISIONS.md „Kein Scrollen: Bildschirme passen sich an“
  it('sehr knapp gesetzt stehen 5 und 6 Spieler zu dritt, 7 und 8 zu viert nebeneinander', () => {
    expect([4, 5, 6, 7, 8, 9].map((n) => spaltenFuer(n, true, true))).toEqual([2, 3, 3, 4, 4, 3]);
    expect([4, 5, 8, 12].map((n) => spaltenFuer(n, false, true))).toEqual([2, 3, 4, 3]);
    // Nie mehr als zwei Reihen bis acht Spieler.
    for (let n = 2; n <= 8; n += 1)
      expect(Math.ceil(n / spaltenFuer(n, true, true))).toBeLessThanOrEqual(2);
  });

  // DECISIONS.md „Schätz & Wette: Knöpfe auf dem kleinsten Handy im Bild“
  it('sehr knapp gesetzt stehen zwei oder drei Spieler in einer Zeile nebeneinander', () => {
    expect([2, 3].map((n) => spaltenFuer(n, true, true))).toEqual([2, 3]);
    expect([2, 3].map((n) => spaltenFuer(n, false, true))).toEqual([2, 3]);
    // Solange der Bildschirm passt, bleibt es bei den großen Kacheln untereinander.
    expect([2, 3].map((n) => spaltenFuer(n, true, false))).toEqual([1, 1]);
    expect(spaltenFuer(1, true, true)).toBe(1);
  });
});
