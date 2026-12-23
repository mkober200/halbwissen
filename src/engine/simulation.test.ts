import { simuliere, spielePartie } from './simulation';
import { vergebeAwards } from './awards';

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

describe('Ehrungen in echten Partien', () => {
  it('merkt sich pro Spieler den größten Verlust einer Runde und vergibt Awards', () => {
    let mitVerlust = 0;
    let mitAwards = 0;
    let mitFuenf = 0;
    // Jede vierte Partie der Simulation hat nur ein Spiel (eigene Rundenzahl); die zählen hier
    // nicht, sonst fehlen Rollen. So bleiben es 20 gemischte Partien.
    const seeds = Array.from({ length: 27 }, (_, i) => i + 1).filter((s) => s % 4 !== 0);
    for (const seed of seeds.slice(0, 20)) {
      const { zustand } = spielePartie(seed);
      if (!zustand?.endstand) continue;
      const werte = Object.values(zustand.statistik);
      if (werte.some((w) => (w.groessterVerlust ?? 0) > 0)) mitVerlust += 1;
      const awards = vergebeAwards(zustand.statistik, zustand.endstand);
      if (awards.length > 0) mitAwards += 1;
      // Höchstens fünf Rollen, jede höchstens einmal.
      expect(awards.length).toBeLessThanOrEqual(5);
      expect(new Set(awards.map((a) => a.typ)).size).toBe(awards.length);
      if (awards.length === 5) mitFuenf += 1;
    }
    expect(mitVerlust).toBeGreaterThan(10);
    expect(mitAwards).toBeGreaterThan(10);
    // Meist kommen fünf Rollen zusammen (Zufalls-Bots: je nach Würfeln 15–17 von 20).
    expect(mitFuenf).toBeGreaterThanOrEqual(15);
  });
});
