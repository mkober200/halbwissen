import { simuliere, spielePartie } from './simulation';

describe('Bot-Simulation (SPEC 20, Phase 2)', () => {
  it('spielt 100 zufällige Partien ohne Hänger und Regelverstoß', () => {
    const ergebnis = simuliere(100);
    expect(ergebnis.fehler).toEqual([]);
    expect(ergebnis.partien).toBe(100);
  });
});

describe('Speichern und Fortsetzen (SPEC 18)', () => {
  it('spielt nach jedem Speichern genau gleich weiter', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const direkt = spielePartie(seed);
      const gespeichert = spielePartie(seed, { ueberJson: true });
      expect(gespeichert.fehler).toEqual([]);
      expect(gespeichert.schritte).toBe(direkt.schritte);
      expect(gespeichert.zustand?.endstand).toEqual(direkt.zustand?.endstand);
      expect(JSON.parse(JSON.stringify(direkt.zustand))).toEqual(gespeichert.zustand);
    }
  });
});
