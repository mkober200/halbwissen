import { vergebeAwards } from './awards';
import type { Platz } from './rangliste';

const platz = (spieler: string, p: number, chips: number): Platz => ({ spieler, platz: p, chips });
const endstand = [platz('a', 1, 1500), platz('b', 2, 1200), platz('c', 3, 900), platz('d', 4, 700)];

describe('Ehrungen (DECISIONS.md „Nur noch 5 Awards“)', () => {
  it('vergibt die fünf Awards in fester Reihenfolge, jeder höchstens einen', () => {
    const awards = vergebeAwards(
      {
        a: { reingelegt: 3, treffer: 9, einsatzSumme: 900 },
        b: { reingelegt: 1, richtigWissen: 2, treffer: 4, groessterVerlust: 300 },
        c: { skillSiege: 2, einsatzSumme: 500 },
        d: { einsatzSumme: 400, groessterVerlust: 250 },
      },
      endstand,
    );
    expect(awards).toEqual([
      { typ: 'luegenbaron', spieler: 'a', wert: 3 },
      { typ: 'lexikon', spieler: 'b', wert: 6 },
      { typ: 'daumen', spieler: 'c', wert: 2 },
      { typ: 'zocker', spieler: 'd', wert: 400 },
    ]);
  });

  it('lässt Awards ohne Wert über 0 weg', () => {
    expect(vergebeAwards({}, endstand)).toEqual([]);
    expect(vergebeAwards({ c: { groessterVerlust: 50 } }, endstand)).toEqual([
      { typ: 'pechvogel', spieler: 'c', wert: 50 },
    ]);
  });

  it('bei Gleichstand gewinnt der höhere Chipstand', () => {
    const awards = vergebeAwards({ c: { einsatzSumme: 300 }, b: { einsatzSumme: 300 } }, endstand);
    expect(awards).toEqual([{ typ: 'zocker', spieler: 'b', wert: 300 }]);
  });
});
