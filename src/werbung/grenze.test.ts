import { mussOnlineSein, nachPartie, OFFLINE_GRENZE } from './grenze';

describe('Grenze ohne Internet', () => {
  it('zählt Partien ohne Werbung und setzt nach einer Werbung zurück', () => {
    expect(nachPartie(0, false)).toBe(1);
    expect(nachPartie(1, false)).toBe(2);
    expect(nachPartie(2, true)).toBe(0);
  });

  it('verlangt nach 2 Partien ohne Werbung einmal Internet', () => {
    expect(OFFLINE_GRENZE).toBe(2);
    expect(mussOnlineSein(0, false)).toBe(false);
    expect(mussOnlineSein(1, false)).toBe(false);
    expect(mussOnlineSein(2, false)).toBe(true);
    expect(mussOnlineSein(5, false)).toBe(true);
  });

  it('gilt nie mit Vollversion', () => {
    expect(mussOnlineSein(9, true)).toBe(false);
  });
});
