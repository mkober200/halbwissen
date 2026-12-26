import { DICHT_KLEINSTES, DICHT_NAME_KLEINSTES, dichtFaktoren } from './SpielerZeile';

/** Prüfung 26.12.2026 auf 360 × 640: „Maximilian · Wahrheit gef…“ war abgeschnitten. */
describe('dichtFaktoren: Name und Zusatz in der dichten Zeile der Spieler', () => {
  it('lässt die Schrift, wie sie ist, solange nichts gemessen ist oder alles passt', () => {
    expect(dichtFaktoren('Maximilian', 'Wahrheit gefunden', null, 1)).toEqual({
      name: 1,
      zusatz: 1,
    });
    expect(dichtFaktoren('Mia', 'Wahrheit gefunden', 300, 1)).toEqual({ name: 1, zusatz: 1 });
  });

  it('macht zuerst nur den Zusatz etwas kleiner', () => {
    const f = dichtFaktoren('Maximilian', 'Wahrheit gefunden', 210, 1);
    expect(f.name).toBe(1);
    expect(f.zusatz).toBeLessThan(1);
    expect(f.zusatz).toBeGreaterThanOrEqual(DICHT_KLEINSTES);
  });

  it('macht bei sehr wenig Platz auch den Namen etwas kleiner (360 breit, langer Name)', () => {
    // Gemessen: neben „Maximilian“ bleiben auf 360 pt etwa 190 pt für Name und Zusatz.
    const f = dichtFaktoren('Maximilian', 'Wahrheit gefunden', 190, 1);
    expect(f.name).toBe(DICHT_NAME_KLEINSTES);
    expect(f.zusatz).toBeGreaterThanOrEqual(DICHT_KLEINSTES);
    expect(f.zusatz).toBeLessThan(1);
  });

  it('verkleinert nie unter die Grenzen und rechnet die große Schrift mit ein', () => {
    expect(dichtFaktoren('Maximilian', 'Wahrheit gefunden', 120, 1)).toEqual({
      name: DICHT_NAME_KLEINSTES,
      zusatz: DICHT_KLEINSTES,
    });
    expect(dichtFaktoren('Mia', 'Wahrheit gefunden', 170, 1).zusatz).toBe(1);
    expect(dichtFaktoren('Mia', 'Wahrheit gefunden', 170, 1.3).zusatz).toBeLessThan(1);
  });
});
