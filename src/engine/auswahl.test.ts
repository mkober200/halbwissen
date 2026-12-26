import { MINISPIELE } from '../games';
import {
  type AuswahlSpiel,
  dauerGewicht,
  gewicht,
  reihenfolgeFehler,
  waehleSpiele,
} from './auswahl';
import { Zufall } from './zufall';

const spiel = (
  id: string,
  saeule: AuswahlSpiel['saeule'],
  extra: Partial<AuswahlSpiel> = {},
): AuswahlSpiel =>
  ({ id, saeule, minSpieler: 3, langsam: false, einstieg: false, ...extra }) as AuswahlSpiel;

const VIELE: AuswahlSpiel[] = [
  spiel('w1', 'wissen', { einstieg: true }),
  spiel('w2', 'wissen'),
  spiel('w3', 'wissen'),
  spiel('b1', 'bluff'),
  spiel('b2', 'bluff'),
  spiel('s1', 'soziales'),
  spiel('s2', 'soziales'),
  spiel('k1', 'skill', { einstieg: true }),
  spiel('k2', 'skill'),
];

const eingabe = (extra = {}) => ({
  spiele: VIELE,
  anzahl: 5,
  spielerzahl: 5,
  modus: 'einHandy' as const,
  verlauf: { letzte: [], vorletzte: [] },
  ...extra,
});

describe('Rundenauswahl (SPEC 4.3)', () => {
  it('zieht aus jeder Säule ein Pflichtspiel und kein Spiel doppelt', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const ids = waehleSpiele(eingabe(), new Zufall(seed));
      expect(ids).toHaveLength(5);
      expect(new Set(ids).size).toBe(5);
      const saeulen = new Set(ids.map((id) => VIELE.find((s) => s.id === id)?.saeule));
      expect(saeulen).toEqual(new Set(['wissen', 'bluff', 'soziales', 'skill']));
    }
  });

  it('stellt keine Säule zweimal hintereinander und beginnt mit einem Einstiegsspiel', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const ids = waehleSpiele(eingabe(), new Zufall(seed));
      const gezogen = ids.map((id) => VIELE.find((s) => s.id === id) as AuswahlSpiel);
      expect(reihenfolgeFehler(gezogen)).toBe(0);
    }
  });

  it('wird kürzer, wenn es zu wenige Kandidaten gibt', () => {
    const ids = waehleSpiele(
      eingabe({ spiele: Object.values(MINISPIELE), anzahl: 40 }),
      new Zufall(1),
    );
    expect(ids).toHaveLength(Object.keys(MINISPIELE).length);
  });

  it('lässt Spiele weg, deren Mindestspielerzahl nicht erfüllt ist', () => {
    const ids = waehleSpiele(
      eingabe({ spiele: [...VIELE, spiel('x', 'bluff', { minSpieler: 6 })], anzahl: 10 }),
      new Zufall(2),
    );
    expect(ids).not.toContain('x');
  });

  it('gewichtet nach letzter und vorletzter Partie und „langsam“ ab 9 Spielern', () => {
    const s = spiel('w1', 'wissen', { langsam: true });
    expect(gewicht(s, eingabe())).toBe(1);
    expect(gewicht(s, eingabe({ verlauf: { letzte: ['w1'], vorletzte: [] } }))).toBeCloseTo(0.3);
    expect(gewicht(s, eingabe({ verlauf: { letzte: [], vorletzte: ['w1'] } }))).toBeCloseTo(0.6);
    expect(gewicht(s, eingabe({ spielerzahl: 9 }))).toBe(0.5);
    expect(gewicht(s, eingabe({ spielerzahl: 9, modus: 'lobby' }))).toBe(1);
  });

  it('lost lange Spiele seltener, aber nie unter 0,4 (DECISIONS.md „Ein Handy: kürzere Spiele“)', () => {
    expect(dauerGewicht(90)).toBe(1);
    expect(dauerGewicht(180)).toBe(1);
    expect(dauerGewicht(360)).toBeCloseTo(0.5);
    expect(dauerGewicht(2000)).toBe(0.4);
    // Mit Dauer gilt die alte Regel „langsam ab 9 Spielern“ nicht mehr.
    const s = spiel('w1', 'wissen', { langsam: true, dauer: 120 });
    expect(gewicht(s, eingabe({ spielerzahl: 9 }))).toBe(1);
    expect(gewicht({ ...s, dauer: 360 }, eingabe())).toBeCloseTo(0.5);
  });

  it('lässt die Spiele der letzten Partie ganz weg, wenn genug andere da sind (Vorschlag 8)', () => {
    const letzte = ['w2', 'b1', 's1'];
    for (let seed = 1; seed <= 200; seed += 1) {
      const ids = waehleSpiele(
        eingabe({ anzahl: 5, verlauf: { letzte, vorletzte: [] } }),
        new Zufall(seed),
      );
      expect(ids).toHaveLength(5);
      for (const id of letzte) expect(ids).not.toContain(id);
    }
  });

  it('zieht Spiele der letzten Partie nur seltener, wenn sonst zu wenige übrig sind', () => {
    const letzte = ['w2', 'b1', 'b2', 's1', 's2', 'k2'];
    let w1 = 0;
    let w2 = 0;
    for (let seed = 1; seed <= 400; seed += 1) {
      const ids = waehleSpiele(
        eingabe({ anzahl: 4, verlauf: { letzte, vorletzte: [] } }),
        new Zufall(seed),
      ) as string[];
      expect(ids).toHaveLength(4);
      if (ids.includes('w1')) w1 += 1;
      if (ids.includes('w2')) w2 += 1;
    }
    // w1 und w2 sind beide Wissensspiele, nur w2 lief in der letzten Partie.
    expect(w2).toBeLessThan(w1 * 0.6);
  });
});
