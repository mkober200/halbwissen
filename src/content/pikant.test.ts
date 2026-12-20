import { ladeGebuendeltePools } from './gebuendelt';
import { frageText, istPikant } from './pikant';

describe('Pikante Fragen', () => {
  it('stellt nur pikanten Fragen die Markierung voran', () => {
    expect(frageText({ frage: 'Hast du schon mal …?', tags: ['frech', 'pikant'] }, '🌶️')).toBe(
      '🌶️ Hast du schon mal …?',
    );
    expect(frageText({ frage: 'Hast du schon mal …?', tags: ['frech'] }, '🌶️')).toBe(
      'Hast du schon mal …?',
    );
  });

  it('gibt es nur ab 18 und nur bei Wer von uns …? und Hand aufs Herz', () => {
    const pools = ladeGebuendeltePools() as unknown as Record<
      string,
      readonly { tags: string[]; altersstufe: string }[]
    >;
    for (const [spiel, pool] of Object.entries(pools)) {
      const pikant = pool.filter((e) => istPikant(e));
      if (spiel === 'werVonUns' || spiel === 'handAufsHerz') {
        expect(pikant.length).toBeGreaterThan(20);
        expect(pikant.every((e) => e.altersstufe === 'erwachsen')).toBe(true);
        // Nicht alles: höchstens die Hälfte der 18+-Fragen ist pikant.
        const erwachsen = pool.filter((e) => e.altersstufe === 'erwachsen').length;
        expect(pikant.length * 2).toBeLessThanOrEqual(erwachsen);
      } else {
        expect(pikant).toHaveLength(0);
      }
    }
  });
});
