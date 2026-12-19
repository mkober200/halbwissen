import {
  addiere,
  normalisiere,
  pruefeSiegerwette,
  werteSiegerwetten,
  zufallsWette,
} from './siegerwette';
import { Zufall } from './zufall';

const alle = ['s1', 's2', 's3'];

describe('Siegerwette (DECISIONS.md)', () => {
  it('zahlt einen richtigen Tipp doppelt und kostet bei einem falschen den Einsatz', () => {
    expect(
      werteSiegerwetten(
        { s1: { auf: 's2', einsatz: 100 }, s2: { auf: 's3', einsatz: 50 }, s3: null },
        ['s2'],
      ),
    ).toEqual({ s1: 100, s2: -50 });
  });

  it('zählt bei geteiltem Sieg jeden Tipp auf einen der Sieger als richtig', () => {
    expect(
      werteSiegerwetten({ s1: { auf: 's2', einsatz: 200 }, s2: { auf: 's3', einsatz: 150 } }, [
        's2',
        's3',
      ]),
    ).toEqual({ s1: 200, s2: 150 });
  });

  it('wertet keinen Einsatz und keine Eingabe als keine Wette', () => {
    expect(werteSiegerwetten({ s1: { auf: 's2', einsatz: 0 }, s2: null }, ['s2'])).toEqual({});
    expect(werteSiegerwetten({ s1: { auf: 's2', einsatz: 50 } }, [])).toEqual({ s1: -50 });
  });

  it('prüft Stufe, Chipstand und Ziel', () => {
    expect(pruefeSiegerwette({ auf: 's1', einsatz: 60 }, alle, 1000)).toBe('einsatz-ungueltig');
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

  it('setzt als Bot nie mehr als den Chipstand', () => {
    const zufall = new Zufall(4);
    for (let i = 0; i < 200; i += 1) {
      const wette = zufallsWette(alle, 75, () => zufall.zahl());
      if (wette.auf !== 'niemand') expect(wette.einsatz).toBeLessThanOrEqual(75);
    }
  });
});
