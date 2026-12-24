import { MINISPIELE, SPIEL_IDS } from '../games';
import { dauerSekunden, prognoseMinuten } from './dauer';

describe('Dauer und Prognose (DECISIONS.md „Ein Handy: kürzere Spiele“)', () => {
  it('schätzt jedes Spiel auf 1 bis 20 Minuten', () => {
    for (const modus of ['einHandy', 'lobby'] as const) {
      for (const n of [3, 6, 12]) {
        for (const id of SPIEL_IDS) {
          const s = dauerSekunden(id, modus, n);
          expect(s).toBeGreaterThanOrEqual(60);
          // Schätz & Wette mit 12 Spielern am einen Handy: 3 Fragen reihum, gut 15 Minuten.
          expect(s).toBeLessThanOrEqual(20 * 60);
        }
      }
    }
  });

  it('dauert im Ein-Handy-Modus mit mehr Spielern länger, die Lobby bleibt gleich', () => {
    expect(dauerSekunden('innereUhr', 'einHandy', 8)).toBeGreaterThan(
      dauerSekunden('innereUhr', 'einHandy', 4),
    );
    expect(dauerSekunden('innereUhr', 'lobby', 8)).toBe(dauerSekunden('innereUhr', 'lobby', 4));
  });

  it('gibt eine Prognose in 5-Minuten-Schritten: Kurz < Normal < Lang', () => {
    for (const modus of ['einHandy', 'lobby'] as const) {
      for (const n of [3, 6, 12]) {
        const [k, m, l] = (['kurz', 'normal', 'lang'] as const).map((x) =>
          prognoseMinuten(x, modus, n),
        );
        expect(k! % 5).toBe(0);
        expect(k).toBeLessThan(m!);
        expect(m).toBeLessThan(l!);
      }
    }
    // Mehr Spieler am einen Handy dauern länger.
    expect(prognoseMinuten('normal', 'einHandy', 10)).toBeGreaterThan(
      prognoseMinuten('normal', 'einHandy', 4),
    );
  });

  it('mehr Spiele heißt nie dieselbe Zeit: Normal und Lang mit wenigen Spielen (10b)', () => {
    const ids = SPIEL_IDS.filter((id) => MINISPIELE[id].minSpieler <= 4);
    for (let anzahl = 2; anzahl <= ids.length; anzahl += 1) {
      for (const modus of ['einHandy', 'lobby'] as const) {
        const spiele = ids.slice(0, anzahl);
        const [k, m, l] = (['kurz', 'normal', 'lang'] as const).map((x) =>
          prognoseMinuten(x, modus, 4, spiele),
        );
        if (anzahl > 5) expect(m).toBeGreaterThan(k!);
        if (anzahl > 7) expect(l).toBeGreaterThan(m!);
      }
    }
  });

  it('zählt nur Spiele, die es gibt: mit nur einem Spiel ist Lang so lang wie Kurz', () => {
    expect(prognoseMinuten('lang', 'einHandy', 4, ['wundertuete'])).toBe(
      prognoseMinuten('kurz', 'einHandy', 4, ['wundertuete']),
    );
  });
});
