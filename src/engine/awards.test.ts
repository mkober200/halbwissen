import { vergebeAwards } from './awards';
import type { Platz } from './rangliste';

const platz = (spieler: string, p: number, chips: number): Platz => ({ spieler, platz: p, chips });
const endstand = [platz('a', 1, 1500), platz('b', 2, 1200), platz('c', 3, 900), platz('d', 4, 700)];

describe('Ehrungen (DECISIONS.md „Rollen mit dem Podium, etwa fünf“)', () => {
  it('vergibt die Rollen in fester Reihenfolge, erst jeder höchstens eine', () => {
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
      // Der Zocker geht immer an den höchsten Einsatz und zählt bei der Verteilung nicht mit.
      { typ: 'zocker', spieler: 'a', wert: 900 },
      { typ: 'pechvogel', spieler: 'd', wert: 250 },
    ]);
  });

  it('gibt den Zocker dem höchsten Einsatz, auch wenn er schon zwei Rollen hat', () => {
    const zwei = [platz('a', 1, 1500), platz('b', 2, 1200), platz('c', 3, 900)];
    const awards = vergebeAwards(
      {
        a: { reingelegt: 3, treffer: 9, skillSiege: 4, einsatzSumme: 900, groessterVerlust: 50 },
        b: { reingelegt: 1, einsatzSumme: 300 },
        c: { treffer: 1, einsatzSumme: 200 },
      },
      zwei,
    );
    expect(awards.find((a) => a.typ === 'zocker')).toEqual({
      typ: 'zocker',
      spieler: 'a',
      wert: 900,
    });
  });

  it('nimmt Abräumer und Menschenkenner, wenn sonst weniger als fünf Rollen da wären', () => {
    const fuenf = [...endstand, platz('e', 5, 600), platz('f', 6, 500)];
    const awards = vergebeAwards(
      {
        a: { treffer: 5, groessterGewinn: 900 },
        b: { einsatzSumme: 600, richtigerTipp: 1 },
        c: { groessterVerlust: 400, richtigerTipp: 4 },
        d: { groessterGewinn: 300 },
        e: { richtigerTipp: 2 },
      },
      fuenf,
    );
    // Lügenbaron und Daumen fehlen (Spiele kamen nicht vor): Abräumer und Menschenkenner rücken nach.
    // Den Abräumer bekommt a mit dem größten Gewinn, obwohl a schon Lexikon ist.
    expect(awards).toEqual([
      { typ: 'lexikon', spieler: 'a', wert: 5 },
      { typ: 'zocker', spieler: 'b', wert: 600 },
      { typ: 'pechvogel', spieler: 'c', wert: 400 },
      { typ: 'abraeumer', spieler: 'a', wert: 900 },
      { typ: 'menschenkenner', spieler: 'e', wert: 2 },
    ]);
  });

  it('gibt den Abräumer dem größten Rundengewinn, auch wenn der schon eine Rolle hat (Lobby-Test 23.12.)', () => {
    // Wie im Lobby-Test: Anna +600 in einer Runde und schnellster Daumen, Cleo höchstens +100.
    const drei = [platz('anna', 1, 1800), platz('cleo', 2, 1175), platz('ben', 3, 1100)];
    const awards = vergebeAwards(
      {
        anna: { skillSiege: 1, groessterGewinn: 600, einsatzSumme: 100 },
        cleo: { groessterGewinn: 100, einsatzSumme: 50 },
        ben: { groessterGewinn: 100, groessterVerlust: 50, einsatzSumme: 300 },
      },
      drei,
    );
    expect(awards.find((a) => a.typ === 'abraeumer')).toEqual({
      typ: 'abraeumer',
      spieler: 'anna',
      wert: 600,
    });
    // Der Abräumer zählt nicht mit: Cleo bleibt ohne Rolle, niemand rückt für Anna nach.
    expect(awards.map((a) => [a.typ, a.spieler])).toEqual([
      ['daumen', 'anna'],
      ['zocker', 'ben'],
      ['pechvogel', 'ben'],
      ['abraeumer', 'anna'],
    ]);
  });

  it('Lobby-Test mit 12 (24.12.): Anna +400 schlägt Finn +300 beim Abräumer', () => {
    const plaetze = [platz('anna', 1, 1500), platz('finn', 2, 1300), platz('ben', 3, 1200)];
    const awards = vergebeAwards(
      {
        anna: { skillSiege: 3, groessterGewinn: 400, einsatzSumme: 100 },
        finn: { groessterGewinn: 300, einsatzSumme: 50 },
        ben: { groessterGewinn: 100, einsatzSumme: 300 },
      },
      plaetze,
    );
    expect(awards.find((a) => a.typ === 'abraeumer')).toEqual({
      typ: 'abraeumer',
      spieler: 'anna',
      wert: 400,
    });
  });

  it('zeigt höchstens fünf Rollen', () => {
    const viele = [...endstand, platz('e', 5, 600), platz('f', 6, 500), platz('g', 7, 400)];
    const awards = vergebeAwards(
      {
        a: { reingelegt: 2 },
        b: { treffer: 3 },
        c: { skillSiege: 1 },
        d: { einsatzSumme: 100 },
        e: { groessterVerlust: 50 },
        f: { groessterGewinn: 70 },
        g: { richtigerTipp: 1 },
      },
      viele,
    );
    expect(awards.map((a) => a.typ)).toEqual([
      'luegenbaron',
      'lexikon',
      'daumen',
      'zocker',
      'pechvogel',
    ]);
  });

  it('verteilt zweite Rollen erst an die mit nur einer', () => {
    const drei = endstand.slice(0, 3);
    const awards = vergebeAwards(
      {
        a: { treffer: 4, einsatzSumme: 900, groessterVerlust: 800 },
        b: { reingelegt: 2, einsatzSumme: 100, groessterVerlust: 50 },
        c: { skillSiege: 1, einsatzSumme: 200 },
      },
      drei,
    );
    // Zocker an a (zählt nicht mit); jeder hat eine Rolle, Pechvogel geht an den Besten: a.
    expect(awards.map((x) => [x.typ, x.spieler])).toEqual([
      ['luegenbaron', 'b'],
      ['lexikon', 'a'],
      ['daumen', 'c'],
      ['zocker', 'a'],
      ['pechvogel', 'a'],
    ]);
  });

  it('bei 3 Spielern bekommt jemand eine zweite Rolle', () => {
    const drei = endstand.slice(0, 3);
    const awards = vergebeAwards(
      {
        a: { treffer: 4, einsatzSumme: 500, groessterGewinn: 400 },
        b: { reingelegt: 2, einsatzSumme: 300 },
        c: { skillSiege: 1, groessterVerlust: 200 },
      },
      drei,
    );
    expect(awards).toEqual([
      { typ: 'luegenbaron', spieler: 'b', wert: 2 },
      { typ: 'lexikon', spieler: 'a', wert: 4 },
      { typ: 'daumen', spieler: 'c', wert: 1 },
      { typ: 'zocker', spieler: 'a', wert: 500 },
      { typ: 'pechvogel', spieler: 'c', wert: 200 },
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

  it('gibt den Schnellsten Daumen immer dem mit den meisten Skill-Siegen (Lars 24.12.2026)', () => {
    const awards = vergebeAwards(
      {
        a: { reingelegt: 3, skillSiege: 3 },
        b: { skillSiege: 1 },
      },
      endstand,
    );
    // a hat schon den Lügenbaron, bekommt den Daumen aber trotzdem; b rückt nicht nach.
    expect(awards.find((x) => x.typ === 'daumen')).toEqual({
      typ: 'daumen',
      spieler: 'a',
      wert: 3,
    });
  });
});
