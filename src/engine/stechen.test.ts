import type { SchaetzFrage } from '../games/schaetzWette/inhalt';
import { ok } from './testhilfen';
import {
  nochImStechen,
  type StechenAktion,
  stechenOhne,
  stechenReduce,
  stechenSchritt,
  type StechenZustand,
  starteStechen,
} from './stechen';

const frage = (id: string, antwort: number) => ({ id, antwort }) as unknown as SchaetzFrage;
const FRAGEN = [frage('f1', 100), frage('f2', 50), frage('f3', 10)];

function spiele(z: StechenZustand, ...aktionen: StechenAktion[]): StechenZustand {
  return aktionen.reduce((stand, aktion) => ok(stechenReduce(stand, aktion)), z);
}

const schaetze = (spieler: string, wert: number): StechenAktion => ({
  typ: 'schaetzung',
  spieler,
  wert,
});

describe('Stechen (DECISIONS.md)', () => {
  it('zeigt zuerst „Gegen“, dann schätzen alle Beteiligten geheim', () => {
    const z = starteStechen(['a', 'b'], FRAGEN);
    expect(z.schritt).toBe('gegen');
    const schaetzen = spiele(z, { typ: 'weiter' });
    expect(stechenSchritt(schaetzen)).toMatchObject({ offen: ['a', 'b'], geheim: true });
  });

  it('gewinnt, wer näher dran ist', () => {
    const z = spiele(starteStechen(['a', 'b'], FRAGEN), { typ: 'weiter' }, schaetze('a', 90));
    expect(z.schritt).toBe('schaetzen');
    const ende = spiele(z, schaetze('b', 120), { typ: 'weiter' });
    expect(ende).toMatchObject({ schritt: 'fertig', sieger: 'a' });
  });

  it('stellt bei gleichem Abstand eine neue Frage, nur an die Gleich-Nächsten', () => {
    const z = spiele(
      starteStechen(['a', 'b', 'c'], FRAGEN),
      { typ: 'weiter' },
      schaetze('a', 90),
      schaetze('b', 110),
      schaetze('c', 0),
    );
    expect(z).toMatchObject({ schritt: 'aufloesung', sieger: null });
    const neu = spiele(z, { typ: 'weiter' });
    expect(neu).toMatchObject({ schritt: 'schaetzen', index: 1, beteiligte: ['a', 'b'] });
  });

  it('lässt Platz 1 geteilt, wenn keine Frage mehr übrig ist', () => {
    const z = spiele(
      starteStechen(['a', 'b'], [frage('f1', 10)]),
      { typ: 'weiter' },
      schaetze('a', 9),
      schaetze('b', 11),
      { typ: 'weiter' },
    );
    expect(z).toMatchObject({ schritt: 'fertig', sieger: null });
    expect(starteStechen(['a', 'b'], []).schritt).toBe('fertig');
  });

  it('wertet abgelaufene Zeit als keine Schätzung', () => {
    const z = spiele(
      starteStechen(['a', 'b'], FRAGEN),
      { typ: 'weiter' },
      { typ: 'zeitAbgelaufen', spieler: 'a' },
      schaetze('b', 5000),
    );
    expect(z.sieger).toBe('b');
  });

  it('lehnt doppelte und ungültige Schätzungen ab', () => {
    const z = spiele(starteStechen(['a', 'b'], FRAGEN), { typ: 'weiter' }, schaetze('a', 1));
    expect(stechenReduce(z, schaetze('a', 2)).ok).toBe(false);
    expect(stechenReduce(z, schaetze('c', 2)).ok).toBe(false);
    expect(stechenReduce(z, schaetze('b', -1)).ok).toBe(false);
    expect(stechenReduce(z, schaetze('b', 1.5)).ok).toBe(false);
  });

  it('macht den letzten Verbliebenen zum Sieger, wenn jemand entfernt wird', () => {
    const z = stechenOhne(starteStechen(['a', 'b'], FRAGEN), 'a');
    expect(z).toMatchObject({ schritt: 'fertig', sieger: 'b' });
  });

  it('löst auf, wenn der einzige Offene entfernt wird', () => {
    const z = spiele(
      starteStechen(['a', 'b', 'c'], FRAGEN),
      { typ: 'weiter' },
      schaetze('a', 100),
      schaetze('b', 0),
    );
    expect(stechenOhne(z, 'c')).toMatchObject({ schritt: 'aufloesung', sieger: 'a' });
  });

  it('merkt sich, wer bis zuletzt um Platz 1 spielt, auch wenn die Fragen ausgehen', () => {
    const z = spiele(
      starteStechen(['a', 'b', 'c'], [frage('f1', 100)]),
      { typ: 'weiter' },
      schaetze('a', 90),
      schaetze('b', 110),
      schaetze('c', 0),
    );
    expect(nochImStechen(z)).toEqual(['a', 'b']);
    const ende = spiele(z, { typ: 'weiter' });
    expect(ende).toMatchObject({ schritt: 'fertig', sieger: null });
    // c lag weiter weg und kann nicht mehr Erster werden.
    expect(nochImStechen(ende)).toEqual(['a', 'b']);
    // Vor der ersten Auflösung spielen alle.
    expect(nochImStechen(starteStechen(['a', 'b', 'c'], FRAGEN))).toEqual(['a', 'b', 'c']);
  });

  it('macht den anderen Gleich-Nächsten zum Sieger, wenn einer von zweien geht', () => {
    const z = spiele(
      starteStechen(['a', 'b', 'c'], FRAGEN),
      { typ: 'weiter' },
      schaetze('a', 90),
      schaetze('b', 110),
      schaetze('c', 0),
    );
    const ohne = stechenOhne(z, 'a');
    expect(ohne).toMatchObject({ schritt: 'aufloesung', sieger: 'b', beteiligte: ['b', 'c'] });
    expect(spiele(ohne, { typ: 'weiter' })).toMatchObject({ schritt: 'fertig', sieger: 'b' });
  });

  it('stellt eine neue Frage, wenn der Sieger während der Auflösung geht', () => {
    const z = spiele(
      starteStechen(['a', 'b', 'c'], FRAGEN),
      { typ: 'weiter' },
      schaetze('a', 100),
      schaetze('b', 0),
      schaetze('c', 5),
    );
    expect(z.sieger).toBe('a');
    const ohne = stechenOhne(z, 'a');
    expect(ohne).toMatchObject({ schritt: 'aufloesung', sieger: null, beteiligte: ['b', 'c'] });
    const neu = spiele(ohne, { typ: 'weiter' });
    expect(neu).toMatchObject({ schritt: 'schaetzen', index: 1, beteiligte: ['b', 'c'] });
    expect(stechenSchritt(neu).offen).toEqual(['b', 'c']);
  });
});
