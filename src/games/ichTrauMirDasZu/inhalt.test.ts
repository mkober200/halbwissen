import a from '../../../content/ichTrauMirDasZu/paket-001.json';
import b from '../../../content/ichTrauMirDasZu/paket-002.json';
import type { Thema } from './inhalt';
import { findeAntwort } from './logic';

/**
 * Die App erkennt Antworten großzügig (Tippfehler, Nachname). Dabei darf keine Antwort der Liste
 * als eine andere erkannt werden, sonst zählte sie nie („Kalzium“ ist nicht „Kalium“).
 */
describe('Ich trau mir das zu: jede Antwort wird als sie selbst erkannt', () => {
  it.each([...(a as Thema[]), ...(b as Thema[])].map((t) => [t.id, t] as const))('%s', (_, t) => {
    const falsch: string[] = [];
    t.antworten.forEach((x, i) => {
      for (const text of [x.antwort, ...x.aliase]) {
        const j = findeAntwort(text, t);
        if (j !== i) falsch.push(`${text} → ${t.antworten[j]?.antwort ?? 'nichts'}`);
      }
    });
    expect(falsch).toEqual([]);
  });
});
