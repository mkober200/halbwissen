import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { SchaetzFrage } from './inhalt';
import {
  fragenAnzahl,
  schaetzWette,
  type SchaetzWetteAktion,
  type SchaetzWetteZustand,
} from './logic';

const frage = (id: string, antwort: number) =>
  ({ id, frage: 'Wie viele?', antwort, einheit: 'Stück', quelle: 'Test' }) as SchaetzFrage;

const spieler = spielerListe(3);
const start = (fragen = [frage('f1', 100), frage('f2', 50)]) =>
  schaetzWette.start({ spieler, modus: 'einHandy' }, fragen, new Zufall(1));

const schaetze = (s: string, wert: number): SchaetzWetteAktion => ({
  typ: 'schaetzung',
  spieler: s,
  wert,
});
const wette = (s: string, auf: string | null, einsatz: number): SchaetzWetteAktion => ({
  typ: 'wette',
  spieler: s,
  auf,
  einsatz,
});
const spiele = (aktionen: Parameters<typeof spieleRunde>[3], z: SchaetzWetteZustand = start()) =>
  spieleRunde(schaetzWette, z, spieler, aktionen);

describe('Schätz & Wette (SPEC 6.1)', () => {
  it('gibt der besten Schätzung +100 und zahlt richtige Wetten doppelt', () => {
    const { zustand, chips } = spiele([
      schaetze('s1', 90),
      schaetze('s2', 130),
      schaetze('s3', 20),
      wette('s1', 's1', 200),
      wette('s2', 's1', 100),
      wette('s3', 's2', 150),
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(zustand.ergebnisse[0]?.gewinner).toEqual(['s1']);
    // „Zahlt doppelt“: Einsatz zurück plus Gewinn in gleicher Höhe, also + Einsatz.
    expect(chips).toEqual({ s1: 100 + 200, s2: 100, s3: -150 });
  });

  it('lässt bei gleicher Abweichung alle Gewinner sein', () => {
    const { zustand, chips } = spiele([
      schaetze('s1', 90),
      schaetze('s2', 110),
      schaetze('s3', 0),
      wette('s1', null, 0),
      wette('s2', null, 0),
      wette('s3', 's2', 50),
    ]);
    expect(zustand.ergebnisse[0]?.gewinner).toEqual(['s1', 's2']);
    expect(chips).toEqual({ s1: 100, s2: 100, s3: 50 });
  });

  it('erlaubt nur die Stufen 0–200, nicht mehr als den eigenen Chipstand und nur auf Schätzungen', () => {
    const wetten = spiele([
      schaetze('s1', 1),
      schaetze('s2', 2),
      { typ: 'zeitAbgelaufen', spieler: 's3' },
    ]).zustand;
    expect(wetten.schritt).toBe('wetten');
    const k = (chips: number) => ({ spieler, chips: { s1: chips, s2: 1000, s3: 1000 } });
    expect(schaetzWette.reduce(wetten, wette('s1', 's2', 75), k(1000))).toEqual({
      ok: false,
      grund: 'einsatz-ungueltig',
    });
    expect(schaetzWette.reduce(wetten, wette('s1', 's2', 250), k(1000))).toEqual({
      ok: false,
      grund: 'einsatz-ungueltig',
    });
    expect(schaetzWette.reduce(wetten, wette('s1', 's2', 200), k(150))).toEqual({
      ok: false,
      grund: 'zu-wenig-chips',
    });
    // s3 hat nicht geschätzt: darauf kann man nicht setzen.
    expect(schaetzWette.reduce(wetten, wette('s1', 's3', 50), k(1000))).toEqual({
      ok: false,
      grund: 'ziel-ungueltig',
    });
    expect(schaetzWette.reduce(wetten, wette('s1', 's1', 50), k(1000)).ok).toBe(true);
  });

  it('wertet keine Eingabe als Einsatz 0 (SPEC 4.7)', () => {
    const { chips } = spiele([
      schaetze('s1', 100),
      schaetze('s2', 0),
      schaetze('s3', 0),
      { typ: 'zeitAbgelaufen', spieler: 's1' },
      { typ: 'zeitAbgelaufen', spieler: 's2' },
      { typ: 'zeitAbgelaufen', spieler: 's3' },
    ]);
    expect(chips).toEqual({ s1: 100 });
  });

  it('überspringt das Wetten, wenn niemand geschätzt hat', () => {
    const { zustand, chips } = spiele(
      spieler.map((s) => ({ typ: 'zeitAbgelaufen' as const, spieler: s.id })),
    );
    expect(zustand.schritt).toBe('aufloesung');
    expect(zustand.ergebnisse[0]?.gewinner).toEqual([]);
    expect(chips).toEqual({});
  });

  it('nimmt Schätzungen nur einmal und nur als ganze Zahl ab 0', () => {
    const z = spiele([schaetze('s1', 5)]).zustand;
    const k = { spieler, chips: {} };
    expect(schaetzWette.reduce(z, schaetze('s1', 6), k).ok).toBe(false);
    expect(schaetzWette.reduce(z, schaetze('s2', -1), k).ok).toBe(false);
    expect(schaetzWette.reduce(z, schaetze('s2', 2.5), k).ok).toBe(false);
  });

  it('spielt zwei Fragen nacheinander und endet dann', () => {
    const eineFrage = [
      schaetze('s1', 1),
      schaetze('s2', 2),
      schaetze('s3', 3),
      wette('s1', null, 0),
      wette('s2', null, 0),
      wette('s3', null, 0),
    ];
    const { zustand } = spiele([...eineFrage, { typ: 'weiter' }, ...eineFrage, { typ: 'weiter' }]);
    expect(zustand.ergebnisse).toHaveLength(2);
    expect(schaetzWette.fertig(zustand)).toBe(true);
  });

  it('hält Schätzungen geheim, bis alle geschätzt haben', () => {
    const z = spiele([schaetze('s1', 77)]).zustand;
    expect(JSON.stringify(schaetzWette.oeffentlich(z))).not.toContain('77');
    expect(schaetzWette.privat(z, 's1')).toEqual({ eigeneSchaetzung: 77 });
    const wetten = spiele([schaetze('s1', 77), schaetze('s2', 1), schaetze('s3', 2)]).zustand;
    expect(schaetzWette.oeffentlich(wetten)).toMatchObject({ sichtbareSchaetzungen: { s1: 77 } });
  });

  it('skaliert nach SPEC 3.5: 2 Fragen, im Ein-Handy-Modus ab 10 Spielern 1', () => {
    expect([3, 6, 7, 9, 10, 12].map((n) => fragenAnzahl(n, 'einHandy'))).toEqual([
      2, 2, 2, 2, 1, 1,
    ]);
    expect(fragenAnzahl(12, 'lobby')).toBe(2);
  });

  it('zählt für die Awards richtige Schätzungen und Einsätze', () => {
    const { zustand } = spiele([
      schaetze('s1', 100),
      schaetze('s2', 0),
      schaetze('s3', 0),
      wette('s1', 's1', 50),
      wette('s2', 's1', 100),
      wette('s3', null, 0),
    ]);
    expect(schaetzWette.statistik(zustand)).toEqual({
      s1: { richtigWissen: 1, einsatzSumme: 50 },
      s2: { einsatzSumme: 100 },
      s3: { einsatzSumme: 0 },
    });
  });
});
