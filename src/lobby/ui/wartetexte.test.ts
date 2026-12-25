/** Lobby: Wartetexte nennen den echten Schritt (DECISIONS.md). */
import '@/i18n';

import { LOBBY_RUNDEN } from './runden';

describe('Lobby: Wartetexte nennen den echten Schritt', () => {
  it('heißt es im Wett-Schritt „wettet“, danach das eigentliche Tun', () => {
    const mitWettSchritt = [
      'glaubstDuMir',
      'hoeherOderTiefer',
      'zeitstrahl',
      'chipturm',
      'reaktion',
      'merkDirDas',
      'buchstabensalat',
      'ruhigeHand',
      'ichTrauMirDasZu',
    ] as const;
    for (const id of mitWettSchritt) {
      const taetigkeit = LOBBY_RUNDEN[id]!.taetigkeit!;
      expect([id, taetigkeit({ schritt: 'wetten' })]).toEqual([id, 'wettet']);
    }
    expect(LOBBY_RUNDEN.chipturm!.taetigkeit!({ schritt: 'bauen' })).toBe('baut');
    expect(LOBBY_RUNDEN.reaktion!.taetigkeit!({ schritt: 'duell' })).toBe('spielt');
  });

  it('heißt es beim Wählen „wählt“', () => {
    expect(LOBBY_RUNDEN.summen!.taetigkeit!({ schritt: 'waehlen' })).toBe('waehlt');
    expect(LOBBY_RUNDEN.halbeHalbe!.taetigkeit!({ schritt: 'waehlen' })).toBe('waehlt');
    expect(LOBBY_RUNDEN.kennstDuMich!.taetigkeit!({ schritt: 'tippen' })).toBe('tippt');
  });
});
