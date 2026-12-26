/** Wer in der Lobby was schicken darf (SPEC 4.6, 18.4). */
import type { PartieAktion } from './partie';
import { darfSenden } from './sicht';

const runde = (aktion: unknown): PartieAktion => ({ typ: 'runde', aktion }) as PartieAktion;
const stechen = (aktion: unknown): PartieAktion => ({ typ: 'stechen', aktion }) as PartieAktion;

describe('darfSenden', () => {
  it('lässt Eingaben nur für sich selbst zu', () => {
    expect(darfSenden(runde({ typ: 'antwort', spieler: 's2' }), 's2', 's1')).toBe(true);
    expect(darfSenden(runde({ typ: 'antwort', spieler: 's2' }), 's3', 's1')).toBe(false);
    expect(darfSenden(runde({ typ: 'antwort', spieler: 's2' }), 's1', 's1')).toBe(false);
  });

  it('lässt den Ablauf nur die Spielleitung steuern', () => {
    expect(darfSenden(runde({ typ: 'weiter' }), 's1', 's1')).toBe(true);
    expect(darfSenden(runde({ typ: 'weiter' }), 's2', 's1')).toBe(false);
    expect(darfSenden({ typ: 'weiter' }, 's2', 's1')).toBe(false);
    expect(darfSenden({ typ: 'pause' }, 's2', 's1')).toBe(false);
  });

  it('lässt im Finale jeden das nächste Ergebnis aufdecken (Lobby-Test 25.12., A19)', () => {
    expect(darfSenden(runde({ typ: 'aufdecken', bis: 1 }), 's2', 's1')).toBe(true);
    expect(darfSenden(runde({ typ: 'aufdecken', bis: 1 }), 's1', 's1')).toBe(true);
    // Nur im Spiel selbst, nicht im Stechen.
    expect(darfSenden(stechen({ typ: 'aufdecken' }), 's2', 's1')).toBe(false);
  });

  it('weist Unsinn von anderen Handys ab', () => {
    expect(darfSenden(runde(null), 's2', 's1')).toBe(false);
    expect(darfSenden(runde('aufdecken'), 's2', 's1')).toBe(false);
  });
});
