import { formatiereSekunden, formatiereWert, mitEinheit, ohneTausenderpunkte } from './zahlen';

describe('Zahlen für die Anzeige', () => {
  it('setzt Tausenderpunkte, außer bei Jahreszahlen', () => {
    expect(formatiereWert(1234567, 'Meter')).toBe('1.234.567');
    expect(formatiereWert(1989, 'Jahr')).toBe('1989');
    expect(formatiereWert(1500)).toBe('1.500');
    expect(ohneTausenderpunkte('Jahr')).toBe(true);
    expect(ohneTausenderpunkte(undefined)).toBe(false);
  });

  it('zeigt Abweichungen als Sekunden mit zwei Nachkommastellen (SPEC 6.16)', () => {
    expect(formatiereSekunden(40)).toBe('0,04');
    expect(formatiereSekunden(1234)).toBe('1,23');
    expect(formatiereSekunden(0)).toBe('0,00');
    expect(formatiereSekunden(10_005)).toBe('10,01');
  });
});

describe('Zahl mit Einheit', () => {
  it('hängt die Einheit an, nur Jahreszahlen stehen allein', () => {
    expect(mitEinheit(1200, 'Meter')).toBe('1.200 Meter');
    expect(mitEinheit(1993, 'Jahr')).toBe('1993');
    // Bei genau 1 die Einzahl: „1 Jahr“, „1 Kilokalorie“; unbekannte Einheiten bleiben.
    expect(mitEinheit(1, 'Jahre')).toBe('1 Jahr');
    expect(mitEinheit(1, 'Kilokalorien')).toBe('1 Kilokalorie');
    expect(mitEinheit(2, 'Jahre')).toBe('2 Jahre');
    expect(mitEinheit(1, 'Meter')).toBe('1 Meter');
    expect(mitEinheit(42)).toBe('42');
  });
});

describe('Kommazahlen', () => {
  it('zeigt höchstens zwei Nachkommastellen mit Komma', () => {
    expect(formatiereWert(2.02, 'km²')).toBe('2,02');
    expect(formatiereWert(46.6, 'km²')).toBe('46,6');
    expect(formatiereWert(1234.5, 'm')).toBe('1.234,5');
    expect(formatiereWert(1950, 'Jahr')).toBe('1950');
  });
});
