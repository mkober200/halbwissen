import {
  addiere,
  normalisiere,
  pruefeSiegerwette,
  siegerwettenLage,
  werteSiegerwetten,
  zufallsEinsatz,
  zufallsWette,
} from './siegerwette';
import { pottLage, wettpott } from './scoring';
import { Zufall } from './zufall';

const alle = ['s1', 's2', 's3'];

describe('Siegerwette (DECISIONS.md)', () => {
  it('gibt einem richtigen Tipp den Pott der Falschen und kostet bei einem falschen den Einsatz', () => {
    expect(
      werteSiegerwetten(
        { s1: { auf: 's2', einsatz: 100 }, s2: { auf: 's3', einsatz: 50 }, s3: null },
        ['s2'],
      ),
    ).toEqual({ s1: 50, s2: -50 });
  });

  it('zählt bei geteiltem Sieg jeden Tipp auf einen der Sieger als richtig', () => {
    expect(
      werteSiegerwetten(
        {
          s1: { auf: 's2', einsatz: 200 },
          s2: { auf: 's3', einsatz: 100 },
          s3: { auf: 's1', einsatz: 60 },
        },
        ['s2', 's3'],
      ),
    ).toEqual({ s1: 40, s2: 20, s3: -60 });
  });

  it('wertet keinen Einsatz und keine Eingabe als keine Wette', () => {
    expect(werteSiegerwetten({ s1: { auf: 's2', einsatz: 0 }, s2: null }, ['s2'])).toEqual({});
    // Ohne Sieger liegt niemand richtig: Jeder bekommt seinen Einsatz zurück.
    expect(werteSiegerwetten({ s1: { auf: 's2', einsatz: 50 } }, [])).toEqual({});
  });

  it('prüft Einsatz, Chipstand und Ziel', () => {
    expect(pruefeSiegerwette({ auf: 's1', einsatz: 310 }, alle, 1000)).toBe('einsatz-ungueltig');
    expect(pruefeSiegerwette({ auf: 's1', einsatz: 12.5 }, alle, 1000)).toBe('einsatz-ungueltig');
    expect(pruefeSiegerwette({ auf: 's1', einsatz: -10 }, alle, 1000)).toBe('einsatz-ungueltig');
    expect(pruefeSiegerwette({ auf: 's1', einsatz: 300 }, alle, 1000)).toBeNull();
    expect(pruefeSiegerwette({ auf: 's1', einsatz: 60 }, alle, 1000)).toBeNull();
    expect(pruefeSiegerwette({ auf: 's1', einsatz: 200 }, alle, 199)).toBe('zu-wenig-chips');
    expect(pruefeSiegerwette({ auf: 'x', einsatz: 50 }, alle, 1000)).toBe('ziel-ungueltig');
    expect(pruefeSiegerwette({ auf: null, einsatz: 50 }, alle, 1000)).toBe('ziel-ungueltig');
    expect(pruefeSiegerwette({ auf: null, einsatz: 0 }, alle, 0)).toBeNull();
    expect(pruefeSiegerwette({ auf: 's3', einsatz: 200 }, alle, 200)).toBeNull();
  });

  it('speichert ohne Einsatz auch kein Ziel', () => {
    expect(normalisiere({ auf: 's1', einsatz: 0 })).toEqual({ auf: null, einsatz: 0 });
    expect(normalisiere({ auf: 's1', einsatz: 50 })).toEqual({ auf: 's1', einsatz: 50 });
  });

  it('zählt Chipänderungen zusammen', () => {
    expect(addiere({ s1: 100 }, { s1: -50, s2: 50 })).toEqual({ s1: 50, s2: 50 });
  });

  it('setzt als Bot nie mehr als den Chipstand und höchstens 300 in Zehnerschritten', () => {
    const zufall = new Zufall(4);
    for (let i = 0; i < 200; i += 1) {
      const wette = zufallsWette(alle, 75, () => zufall.zahl());
      if (wette.auf !== 'niemand') expect(wette.einsatz).toBeLessThanOrEqual(75);
      const viel = zufallsWette(alle, 5000, () => zufall.zahl());
      if (viel.auf !== 'niemand') {
        expect(viel.einsatz).toBeLessThanOrEqual(300);
        expect(viel.einsatz % 10).toBe(0);
      }
    }
  });
});

describe('Wettpott (DECISIONS.md)', () => {
  it('verteilt die verlorenen Einsätze nach Höhe des Einsatzes: 300 bekommt mehr als 40', () => {
    expect(
      wettpott([
        { spieler: 's1', einsatz: 300, richtig: true },
        { spieler: 's2', einsatz: 40, richtig: true },
        { spieler: 's3', einsatz: 100, richtig: false },
      ]),
    ).toEqual({ s1: 88, s2: 12, s3: -100 });
  });

  it('gibt bei 300 gegen 50 sechsmal so viel aus dem Pott', () => {
    expect(
      wettpott([
        { spieler: 's1', einsatz: 300, richtig: true },
        { spieler: 's2', einsatz: 50, richtig: true },
        { spieler: 's3', einsatz: 200, richtig: false },
        { spieler: 's4', einsatz: 150, richtig: false },
      ]),
    ).toEqual({ s1: 300, s2: 50, s3: -200, s4: -150 });
  });

  it('verteilt den Pott ohne Rest: Summe der Gewinne = Summe der Verluste', () => {
    const ergebnis = wettpott([
      { spieler: 'a', einsatz: 10, richtig: true },
      { spieler: 'b', einsatz: 10, richtig: true },
      { spieler: 'c', einsatz: 10, richtig: true },
      { spieler: 'd', einsatz: 100, richtig: false },
    ]);
    // 100 / 3 = 33,33 … der eine übrige Chip geht an den Ersten in der Reihe.
    expect(ergebnis).toEqual({ a: 34, b: 33, c: 33, d: -100 });
  });

  it('ändert nichts, wenn alle richtig liegen: Es gibt keinen Pott zu verteilen', () => {
    expect(
      wettpott([
        { spieler: 's1', einsatz: 200, richtig: true },
        { spieler: 's2', einsatz: 50, richtig: true },
      ]),
    ).toEqual({});
  });

  it('gibt allen den Einsatz zurück, wenn keiner richtig liegt', () => {
    expect(
      wettpott([
        { spieler: 's1', einsatz: 200, richtig: false },
        { spieler: 's2', einsatz: 50, richtig: false },
      ]),
    ).toEqual({});
  });

  it('übergeht Spieler ohne Einsatz', () => {
    expect(
      wettpott([
        { spieler: 's1', einsatz: 50, richtig: true },
        { spieler: 's2', einsatz: 0, richtig: false },
        { spieler: 's3', einsatz: 30, richtig: false },
        { spieler: 's4', einsatz: 0, richtig: true },
      ]),
    ).toEqual({ s1: 30, s3: -30 });
  });
});

describe('Bot-Einsatz', () => {
  it('setzt mal nichts, sonst Zehnerschritte bis 300', () => {
    const zufall = new Zufall(9);
    const werte = Array.from({ length: 300 }, () => zufallsEinsatz(() => zufall.zahl()));
    expect(werte.some((w) => w === 0)).toBe(true);
    expect(werte.some((w) => w > 200)).toBe(true);
    for (const w of werte) {
      expect(w % 10).toBe(0);
      expect(w).toBeLessThanOrEqual(300);
    }
  });
});

describe('Hinweis zum Pott', () => {
  it('erkennt, wenn niemand falsch oder niemand richtig gesetzt hat', () => {
    const s1 = { auf: 's2', einsatz: 100 };
    expect(siegerwettenLage({ s1, s2: null }, ['s2'])).toBe('keinVerlierer');
    expect(siegerwettenLage({ s1 }, ['s3'])).toBe('keinGewinner');
    expect(siegerwettenLage({ s1, s3: { auf: 's1', einsatz: 50 } }, ['s2'])).toBeNull();
    // Ohne Einsatz gibt es nichts zu erklären.
    expect(siegerwettenLage({ s1: { auf: 's2', einsatz: 0 } }, ['s2'])).toBeNull();
    expect(pottLage([])).toBeNull();
  });
});
