import { abstand, farben, markenChip, schriftgroesse, TIPPFLAECHE_MIN } from './tokens';

describe('Design-Tokens (SPEC 16.2)', () => {
  it('hat alle Farben im hellen Schema exakt nach Spec', () => {
    expect(farben.hell).toEqual({
      hintergrund: '#F5F0E6',
      flaeche: '#FFFDF8',
      text: '#1B1A1F',
      textGedaempft: '#6B6670',
      linien: '#E3DCCD',
      akzent: '#E5533C',
      chips: '#E3B23C',
      richtig: '#2F9E5B',
      falsch: '#D64545',
      saeule: { wissen: '#2E6BD9', bluff: '#7B4CC7', soziales: '#E0607E', skill: '#1D9A6C' },
    });
  });

  it('hat alle Farben im Schema „Abend“ exakt nach Spec', () => {
    expect(farben.dunkel).toEqual({
      hintergrund: '#141318',
      flaeche: '#1F1D24',
      text: '#F5F0E6',
      textGedaempft: '#A39FAA',
      linien: '#2E2B34',
      akzent: '#E5533C',
      chips: '#E3B23C',
      richtig: '#3DB36C',
      falsch: '#E06060',
      saeule: { wissen: '#4A82E6', bluff: '#9268D6', soziales: '#E8798F', skill: '#2DB383' },
    });
  });

  it('nimmt für den rot-schwarzen Logo-Chip nur Farben aus der Palette', () => {
    expect(markenChip).toEqual({ rot: '#E5533C', schwarz: '#1B1A1F', weiss: '#FFFDF8' });
  });

  it('hält Abstände im 4/8-Raster (SPEC 16.6)', () => {
    for (const wert of Object.values(abstand)) {
      expect(wert % 4).toBe(0);
    }
  });

  it('hält Mindestgrößen für Schrift und Tippflächen ein (SPEC 16.3, 16.6)', () => {
    expect(schriftgroesse.text).toBeGreaterThanOrEqual(17);
    expect(Math.min(...Object.values(schriftgroesse))).toBeGreaterThanOrEqual(15);
    expect(schriftgroesse.prinzip).toBeGreaterThanOrEqual(24);
    expect(schriftgroesse.prinzip).toBeLessThanOrEqual(28);
    expect(TIPPFLAECHE_MIN).toBeGreaterThanOrEqual(48);
  });
});
