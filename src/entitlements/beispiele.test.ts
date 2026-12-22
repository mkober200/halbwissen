import { ZUSATZPAKETE } from './index';
import { beispielFrage } from './beispiele';

describe('Beispielfragen der Vollversion-Vorschau', () => {
  it('hat für jedes Paket außer „Nach Mitternacht“ eine echte Frage aus den Inhalten', () => {
    for (const paket of ZUSATZPAKETE) {
      const frage = beispielFrage(paket);
      if (paket === 'mitternacht') expect(frage).toBeNull();
      else expect([paket, typeof frage === 'string' && frage.length > 10]).toEqual([paket, true]);
    }
  });
});
