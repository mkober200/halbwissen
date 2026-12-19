import { kontrast, leuchtdichte } from './kontrast';

describe('Kontrast nach WCAG', () => {
  it('kennt die Eckwerte', () => {
    expect(leuchtdichte('#000000')).toBe(0);
    expect(leuchtdichte('#FFFFFF')).toBeCloseTo(1, 10);
    expect(kontrast('#000000', '#FFFFFF')).toBeCloseTo(21, 10);
    expect(kontrast('#777777', '#777777')).toBe(1);
  });

  it('ist unabhängig von der Reihenfolge', () => {
    expect(kontrast('#1B1A1F', '#F5F0E6')).toBe(kontrast('#F5F0E6', '#1B1A1F'));
  });

  it('stimmt mit bekannten Werten überein', () => {
    // #767676 auf Weiß ist der bekannte Grenzfall knapp über 4,5 : 1.
    expect(kontrast('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
    expect(kontrast('#777777', '#FFFFFF')).toBeLessThan(4.5);
  });

  it('lehnt ungültige Farben ab', () => {
    expect(() => leuchtdichte('rot')).toThrow();
  });
});
