import {
  addiere,
  normalisiere,
  pruefeSiegerwette,
  werteSiegerwetten,
  zufallsEinsatz,
  zufallsWette,
} from './siegerwette';
import { werteWetten } from './scoring';
import { Zufall } from './zufall';

const alle = ['s1', 's2', 's3'];

describe('Siegerwette (DECISIONS.md)', () => {
  it('zahlt einem richtigen Tipp den Einsatz doppelt zurück und kostet bei einem falschen den Einsatz', () => {
    expect(
      werteSiegerwetten(
        { s1: { auf: 's2', einsatz: 100 }, s2: { auf: 's3', einsatz: 50 }, s3: null },
        ['s2'],
      ),
    ).toEqual({ s1: 100, s2: -50 });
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
    ).toEqual({ s1: 200, s2: 100, s3: -60 });
  });

  it('wertet keinen Einsatz und keine Eingabe als keine Wette', () => {
    expect(werteSiegerwetten({ s1: { auf: 's2', einsatz: 0 }, s2: null }, ['s2'])).toEqual({});
    // Ohne Sieger liegt niemand richtig: Der Einsatz ist weg.
    expect(werteSiegerwetten({ s1: { auf: 's2', einsatz: 50 } }, [])).toEqual({ s1: -50 });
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

describe('Doppelt oder nichts (DECISIONS.md)', () => {
  it('gibt 250 Einsatz richtig +250 und falsch -250', () => {
    expect(
      werteWetten([
        { spieler: 's1', einsatz: 250, richtig: true },
        { spieler: 's2', einsatz: 250, richtig: false },
      ]),
    ).toEqual({ s1: 250, s2: -250 });
  });

  it('rechnet jede Wette für sich, unabhängig von den anderen', () => {
    expect(
      werteWetten([
        { spieler: 's1', einsatz: 300, richtig: true },
        { spieler: 's2', einsatz: 40, richtig: true },
      ]),
    ).toEqual({ s1: 300, s2: 40 });
    expect(
      werteWetten([
        { spieler: 's1', einsatz: 200, richtig: false },
        { spieler: 's2', einsatz: 50, richtig: false },
      ]),
    ).toEqual({ s1: -200, s2: -50 });
  });

  it('übergeht Spieler ohne Einsatz', () => {
    expect(
      werteWetten([
        { spieler: 's1', einsatz: 50, richtig: true },
        { spieler: 's2', einsatz: 0, richtig: false },
        { spieler: 's3', einsatz: 30, richtig: false },
        { spieler: 's4', einsatz: 0, richtig: true },
      ]),
    ).toEqual({ s1: 50, s3: -30 });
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
