import { Zufall } from '../engine/zufall';
import {
  bereinigeCode,
  CODE_LAENGE,
  CODE_ZEICHEN,
  einladungsLink,
  istCode,
  leseCode,
  neuerCode,
} from './code';

describe('Raum-Code (SPEC 3.3)', () => {
  it('nutzt genau die Zeichen aus der SPEC, ohne verwechselbare', () => {
    expect(CODE_ZEICHEN).toBe('ABCDEFGHJKMNPQRSTUVWXYZ23456789');
    for (const verwechselbar of ['O', '0', 'I', '1', 'L']) {
      expect(CODE_ZEICHEN).not.toContain(verwechselbar);
    }
    expect(new Set(CODE_ZEICHEN).size).toBe(CODE_ZEICHEN.length);
  });

  it('erzeugt Codes mit 4 erlaubten Zeichen', () => {
    const zufall = new Zufall(7);
    for (let i = 0; i < 500; i += 1) {
      const code = neuerCode(() => zufall.zahl());
      expect(code).toHaveLength(CODE_LAENGE);
      expect(istCode(code)).toBe(true);
    }
  });

  it('erzeugt mit dem größten Zufallswert kein Zeichen außerhalb der Liste', () => {
    expect(neuerCode(() => 0.999999)).toBe('9999');
    expect(neuerCode(() => 0)).toBe('AAAA');
  });

  it('räumt die Eingabe beim Tippen auf', () => {
    expect(bereinigeCode('ab2k')).toBe('AB2K');
    expect(bereinigeCode(' a-b 2 k ')).toBe('AB2K');
    // O, 0, I, 1 und L gibt es nicht: Sie fallen weg.
    expect(bereinigeCode('o0i1l')).toBe('');
    expect(bereinigeCode('abcdefg')).toBe('ABCD');
    expect(bereinigeCode('halbwissen://join/XY23')).toBe('XY23');
  });

  it('liest Codes aus Eingabe und Einladungslink', () => {
    expect(leseCode('xy23')).toBe('XY23');
    expect(leseCode(' XY 23 ')).toBe('XY23');
    expect(leseCode('halbwissen://join/XY23')).toBe('XY23');
    expect(leseCode('HALBWISSEN://join/xy23/')).toBe('XY23');
    expect(leseCode('halbwissen://join/XY23?von=qr')).toBe('XY23');
    expect(leseCode(einladungsLink('ABCD'))).toBe('ABCD');
  });

  it('lehnt Ungültiges ab', () => {
    expect(leseCode('')).toBeNull();
    expect(leseCode('ABC')).toBeNull();
    expect(leseCode('ABCDE')).toBeNull();
    expect(leseCode('AB0K')).toBeNull();
    expect(leseCode('https://example.com/ABCD')).toBeNull();
  });
});
