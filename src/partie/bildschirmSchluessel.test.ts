import type { PartieZustand } from '@/engine/partie';

import { bildschirmSchluessel } from './bildschirmSchluessel';

function zustand(teil: Record<string, unknown>): PartieZustand {
  return { phase: 'spiel', rundeIndex: 2, runde: null, ...teil } as unknown as PartieZustand;
}

describe('bildschirmSchluessel', () => {
  it('ändert sich mit Phase, Runde, Spiel, Schritt und dem, der dran ist', () => {
    const basis = zustand({
      runde: { id: 'topZehn', zustand: { schritt: 'nennen', am: 'a' } },
    });
    const andere = [
      zustand({ phase: 'zwischenstand' }),
      zustand({ rundeIndex: 3, runde: { id: 'topZehn', zustand: { schritt: 'nennen', am: 'a' } } }),
      zustand({ runde: { id: 'exot', zustand: { schritt: 'nennen', am: 'a' } } }),
      zustand({ runde: { id: 'topZehn', zustand: { schritt: 'aufloesung', am: 'a' } } }),
      zustand({ runde: { id: 'topZehn', zustand: { schritt: 'nennen', am: 'b' } } }),
    ];
    const schluessel = new Set([basis, ...andere].map(bildschirmSchluessel));
    expect(schluessel.size).toBe(andere.length + 1);
  });

  it('bleibt gleich, solange nur Eingaben im selben Schritt dazukommen', () => {
    const vorher = zustand({
      runde: { id: 'wundertuete', zustand: { schritt: 'versteigerung', gebot: 50 } },
    });
    const nachher = zustand({
      runde: { id: 'wundertuete', zustand: { schritt: 'versteigerung', gebot: 100 } },
    });
    expect(bildschirmSchluessel(nachher)).toBe(bildschirmSchluessel(vorher));
  });

  it('kommt ohne laufende Runde aus', () => {
    expect(bildschirmSchluessel(zustand({ phase: 'endstand' }))).toBe('endstand|2|||');
  });
});
