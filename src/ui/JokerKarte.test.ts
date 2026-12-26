import { nameGroesse } from './JokerKarte';
import { schriftgroesse } from './tokens';

describe('JokerKarte: Größe des Namens', () => {
  it('bleibt auf breiten Karten bei der normalen Größe', () => {
    expect(nameGroesse(170)).toBe(schriftgroesse.minimum + 2);
    expect(nameGroesse(140)).toBe(schriftgroesse.minimum + 2);
  });

  it('wird auf schmalen Karten kleiner, damit „Doppelter“ in eine Zeile passt', () => {
    const breite = 104;
    const schrift = nameGroesse(breite);
    expect(schrift).toBeLessThan(schriftgroesse.minimum + 2);
    // 9 Zeichen mal mittlere Zeichenbreite passen in die Karte ohne Rand und Rahmen.
    expect(9 * 0.66 * schrift).toBeLessThanOrEqual(breite - 28);
  });

  it('macht „Taschendieb“ so klein, dass das ganze Wort in eine Zeile passt', () => {
    for (const breite of [104, 120, 140, 156]) {
      const schrift = nameGroesse(breite, 'Taschendieb');
      expect(11 * 0.66 * schrift).toBeLessThanOrEqual(breite - 28);
      expect(schrift).toBeLessThanOrEqual(nameGroesse(breite, 'Veto'));
    }
    expect(nameGroesse(104, 'Zeit halbieren')).toBe(nameGroesse(104));
  });
});
