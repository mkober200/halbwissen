import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import { durchgaenge, innereUhr, type InnereUhrAktion, MESSUNG_MAX_MS, ZIELZEITEN } from './logic';

const spieler = spielerListe(3);
const start = () => ({
  ...innereUhr.start({ spieler, modus: 'einHandy' }, [], new Zufall(3)),
  zielzeiten: [10, 7],
});
const miss = (s: string, dauerMs: number): InnereUhrAktion => ({
  typ: 'messung',
  spieler: s,
  dauerMs,
});

describe('Innere Uhr (SPEC 6.16)', () => {
  it('gibt der geringsten Abweichung +150, pro Durchgang', () => {
    const { zustand, chips } = spieleRunde(innereUhr, start(), spieler, [
      miss('s1', 10_040),
      miss('s2', 9_900),
      miss('s3', 12_000),
      { typ: 'weiter' },
      miss('s1', 9_000),
      miss('s2', 7_500),
      miss('s3', 6_500),
    ]);
    expect(zustand.ergebnisse[0]).toMatchObject({
      gewinner: ['s1'],
      abweichungen: { s1: 40, s2: 100, s3: 2000 },
    });
    expect(zustand.ergebnisse[1]?.gewinner).toEqual(['s2', 's3']);
    expect(chips).toEqual({ s1: 150, s2: 150, s3: 150 });
  });

  it('wählt die Zielzeit aus 7, 10, 12 oder 15 Sekunden', () => {
    for (let seed = 1; seed < 50; seed += 1) {
      const z = innereUhr.start({ spieler, modus: 'lobby' }, [], new Zufall(seed));
      for (const ziel of z.zielzeiten) expect(ZIELZEITEN).toContain(ziel);
    }
  });

  it('zählt keine Eingabe und Messungen über 60 Sekunden nicht', () => {
    const { zustand, chips } = spieleRunde(innereUhr, start(), spieler, [
      { typ: 'zeitAbgelaufen', spieler: 's1' },
      miss('s2', MESSUNG_MAX_MS + 1),
      miss('s3', 30_000),
    ]);
    expect(zustand.ergebnisse[0]?.abweichungen).toEqual({ s1: null, s2: null, s3: 20_000 });
    expect(chips).toEqual({ s3: 150 });
  });

  it('lehnt negative und ungültige Dauern ab', () => {
    const k = { spieler, chips: {} };
    expect(innereUhr.reduce(start(), miss('s1', -1), k).ok).toBe(false);
    expect(innereUhr.reduce(start(), miss('s1', Number.NaN), k).ok).toBe(false);
  });

  it('spielt 2 Durchgänge, im Ein-Handy-Modus ab 9 Spielern 1', () => {
    expect([3, 8, 9, 12].map((n) => durchgaenge(n, 'einHandy'))).toEqual([2, 2, 1, 1]);
    expect(durchgaenge(12, 'lobby')).toBe(2);
  });
});
