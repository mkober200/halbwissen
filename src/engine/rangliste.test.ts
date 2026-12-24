import { rangliste, siegGrund, stechenNoetig } from './rangliste';
import type { Spieler } from './typen';

const s = (id: string, chips: number): Spieler => ({ id, name: id, avatar: null, chips });

describe('Rangliste und Stechen-Bedarf (DECISIONS.md)', () => {
  it('braucht ein Stechen nur bei Gleichstand auf Platz 1', () => {
    expect(stechenNoetig([s('a', 900), s('b', 900), s('c', 100)])).toEqual(['a', 'b']);
    expect(stechenNoetig([s('a', 900), s('b', 800), s('c', 800)])).toEqual([]);
  });

  it('setzt den Stechen-Sieger auf Platz 1, den anderen auf Platz 2', () => {
    const plaetze = rangliste([s('a', 900), s('b', 900), s('c', 100)], null, 'b');
    expect(plaetze.map((p) => [p.spieler, p.platz])).toEqual([
      ['b', 1],
      ['a', 2],
      ['c', 3],
    ]);
  });

  it('ordnet Gleichstand ab Platz 2 nach den Chips vor dem Finale, der Platz ist geteilt', () => {
    const plaetze = rangliste(
      [s('a', 1000), s('b', 500), s('c', 500), s('d', 100)],
      { a: 800, b: 300, c: 700, d: 100 },
      null,
    );
    expect(plaetze.map((p) => [p.spieler, p.platz])).toEqual([
      ['a', 1],
      ['c', 2],
      ['b', 2],
      ['d', 4],
    ]);
  });

  it('ordnet zuletzt nach dem Los, Platz 1 gibt es nur einmal', () => {
    const plaetze = rangliste(
      [s('a', 1000), s('b', 500), s('c', 500)],
      { a: 1, b: 2, c: 2 },
      null,
      ['c', 'b', 'a'],
    );
    expect(plaetze.map((p) => [p.spieler, p.platz])).toEqual([
      ['a', 1],
      ['c', 2],
      ['b', 2],
    ]);
    // Platz 1 wird nie geteilt, etwa nach „Partie beenden“ ohne Stechen.
    expect(
      rangliste([s('a', 5), s('b', 5)], null, null, ['b', 'a']).map((p) => [p.spieler, p.platz]),
    ).toEqual([
      ['b', 1],
      ['a', 2],
    ]);
  });

  it('teilt auch ab Platz 6 den Platz bei gleichen Chips', () => {
    const liste = [70, 60, 50, 40, 30, 20, 20].map((c, i) => s(`p${i}`, c));
    const vorFinale = { p5: 1, p6: 99 };
    expect(
      rangliste(liste, vorFinale, null)
        .map((p) => [p.spieler, p.platz])
        .slice(5),
    ).toEqual([
      ['p6', 6],
      ['p5', 6],
    ]);
  });

  it('Lobby-Test mit 12: drei mit 1.270 teilen sich Platz 2', () => {
    const chips = [1500, 1270, 1270, 1270, 1100, 900, 800, 700, 600, 500, 400, 300];
    const plaetze = rangliste(
      chips.map((c, i) => s(`p${i}`, c)),
      null,
      null,
    );
    expect(plaetze.map((p) => p.platz)).toEqual([1, 2, 2, 2, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it('zählt nach einem geteilten Platz die Plätze weiter wie im Zwischenstand', () => {
    const plaetze = rangliste([s('a', 9), s('b', 5), s('c', 5), s('d', 5), s('e', 1)], null, null);
    expect(plaetze.map((p) => p.platz)).toEqual([1, 2, 2, 2, 5]);
  });

  it('setzt nach einem Stechen ohne Sieger keinen Ausgeschiedenen auf Platz 1', () => {
    // c hatte vor dem Finale am meisten, lag im Stechen aber schon weiter weg als a und b.
    const spieler = [s('a', 900), s('b', 900), s('c', 900)];
    const vorFinale = { a: 100, b: 200, c: 800 };
    const plaetze = rangliste(spieler, vorFinale, null, [], ['a', 'b']);
    expect(plaetze.map((p) => p.spieler)).toEqual(['b', 'a', 'c']);
    // Weniger Chips schlägt das Stechen nie.
    const andere = rangliste([s('a', 900), s('b', 900), s('d', 950)], null, null, [], ['a', 'b']);
    expect(andere[0]?.spieler).toBe('d');
  });
});

describe('siegGrund (Lars 24.12.2026)', () => {
  const s = (id: string, chips: number) => ({ id, name: id, avatar: null, chips });
  it('kein Grund ohne Gleichstand an der Spitze', () => {
    expect(siegGrund([s('a', 900), s('b', 800)], null, null)).toBeNull();
  });
  it('Stechen, dann Chips vor dem Finale, zuletzt das Los', () => {
    const oben = [s('a', 900), s('b', 900), s('c', 100)];
    expect(siegGrund(oben, null, 'b')).toBe('stechen');
    expect(siegGrund(oben, { a: 500, b: 700, c: 100 }, null)).toBe('vorFinale');
    expect(siegGrund(oben, { a: 500, b: 500, c: 100 }, null)).toBe('los');
    expect(siegGrund(oben, null, null, ['a'])).toBe('stechen');
  });
});
