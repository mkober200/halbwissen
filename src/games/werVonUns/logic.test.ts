import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { TIMER_MS } from '../../engine/timer';
import { Zufall } from '../../engine/zufall';
import type { WerVonUnsFrage } from './inhalt';
import { fragenAnzahl, werVonUns, type WerVonUnsAktion } from './logic';

const fragen = ['f1', 'f2', 'f3'].map(
  (id) => ({ id, frage: 'Wer würde am ehesten …?' }) as WerVonUnsFrage,
);
const spieler = spielerListe(4);
const start = () => werVonUns.start({ spieler, modus: 'einHandy' }, fragen, new Zufall(1));
const abgabe = (s: string, stimme: string, tipp: string, einsatz = 0): WerVonUnsAktion => ({
  typ: 'abgabe',
  spieler: s,
  stimme,
  tipp,
  einsatz,
});

describe('Wer von uns …? (SPEC 6.11)', () => {
  it('gibt +100 für einen richtigen Tipp', () => {
    const { zustand, chips } = spieleRunde(werVonUns, start(), spieler, [
      abgabe('s1', 's2', 's2'),
      abgabe('s2', 's2', 's1'),
      abgabe('s3', 's1', 's2'),
      abgabe('s4', 's2', 's3'),
    ]);
    expect(zustand.ergebnisse[0]).toMatchObject({
      stimmenProPerson: { s1: 1, s2: 3, s3: 0, s4: 0 },
      spitze: ['s2'],
    });
    expect(chips).toEqual({ s1: 100, s3: 100 });
  });

  it('zahlt den Einsatz auf einen richtigen Tipp doppelt, zusätzlich zu den +100', () => {
    const { chips, zustand } = spieleRunde(werVonUns, start(), spieler, [
      abgabe('s1', 's2', 's2', 200),
      abgabe('s2', 's2', 's1', 150),
      abgabe('s3', 's1', 's2', 0),
      abgabe('s4', 's2', 's3', 50),
    ]);
    expect(chips).toEqual({ s1: 100 + 200, s2: -150, s3: 100, s4: -50 });
    expect(werVonUns.statistik(zustand)).toMatchObject({
      s1: { richtigerTipp: 1, einsatzSumme: 200 },
      s2: { einsatzSumme: 150 },
    });
  });

  it('lehnt ungültige Einsätze ab', () => {
    const k = (chips: number) => ({ spieler, chips: { s1: chips } });
    const grund = (einsatz: number, chips = 1000) => {
      const e = werVonUns.reduce(start(), abgabe('s1', 's2', 's2', einsatz), k(chips));
      return e.ok ? null : e.grund;
    };
    expect(grund(30)).toBe('einsatz-ungueltig');
    expect(grund(250)).toBe('einsatz-ungueltig');
    expect(grund(100, 99)).toBe('zu-wenig-chips');
    expect(grund(100)).toBeNull();
  });

  it('zählt bei Gleichstand an der Spitze jeden Gleichplatzierten als richtig', () => {
    const { chips } = spieleRunde(werVonUns, start(), spieler, [
      abgabe('s1', 's1', 's1'),
      abgabe('s2', 's2', 's2'),
      abgabe('s3', 's1', 's2'),
      abgabe('s4', 's2', 's4'),
    ]);
    expect(chips).toEqual({ s1: 100, s2: 100, s3: 100 });
  });

  it('erlaubt die Stimme für sich selbst, aber nicht für Fremde', () => {
    const z = start();
    const k = { spieler, chips: {} };
    expect(werVonUns.reduce(z, abgabe('s1', 's1', 's1'), k).ok).toBe(true);
    expect(werVonUns.reduce(z, abgabe('s1', 'x', 's1'), k)).toEqual({
      ok: false,
      grund: 'ziel-ungueltig',
    });
  });

  it('zeigt nie, wer für wen gestimmt hat', () => {
    let z = start();
    const aktionen = [
      abgabe('s1', 's2', 's3'),
      abgabe('s2', 's3', 's3'),
      abgabe('s3', 's4', 's3'),
      abgabe('s4', 's3', 's1'),
    ];
    for (const aktion of aktionen) {
      z = spieleRunde(werVonUns, z, spieler, [aktion]).zustand;
      const sichtbar = JSON.stringify(werVonUns.oeffentlich(z));
      for (const schluessel of werVonUns.geheimeSchluessel)
        expect(sichtbar).not.toContain(`"${schluessel}"`);
    }
    expect(werVonUns.oeffentlich(z)).toMatchObject({ ergebnis: { stimmenProPerson: { s3: 2 } } });
    expect(Object.keys(z.ergebnisse[0] ?? {})).not.toContain('abgaben');
  });

  it('hat ohne eine einzige Stimme keine Spitze und keine Gewinner', () => {
    const { zustand, chips } = spieleRunde(
      werVonUns,
      start(),
      spieler,
      spieler.map((s) => ({ typ: 'zeitAbgelaufen' as const, spieler: s.id })),
    );
    expect(zustand.ergebnisse[0]?.spitze).toEqual([]);
    expect(chips).toEqual({});
  });

  it('lässt Stimmen für einen entfernten Spieler wegfallen', () => {
    const z = spieleRunde(werVonUns, start(), spieler, [
      abgabe('s1', 's4', 's4'),
      abgabe('s2', 's1', 's1'),
      abgabe('s3', 's1', 's1'),
    ]).zustand;
    const ohne = werVonUns.spielerEntfernt(z, 's4', { spieler: spieler.slice(0, 3), chips: {} });
    expect(ohne.zustand.schritt).toBe('aufloesung');
    expect(ohne.zustand.ergebnisse[0]?.stimmenProPerson).toEqual({ s1: 2, s2: 0, s3: 0 });
    expect(ohne.chips).toEqual({ s2: 100, s3: 100 });
  });

  it('skaliert nach SPEC 3.5: 3 Fragen, 7–9 Spieler 2, ab 10 Spielern 1', () => {
    expect([3, 6, 7, 9, 10, 12].map((n) => fragenAnzahl(n, 'einHandy'))).toEqual([
      3, 3, 2, 2, 1, 1,
    ]);
    expect(fragenAnzahl(12, 'lobby')).toBe(3);
  });

  it('spielt alle Fragen und zählt richtige Tipps für die Awards', () => {
    const eineFrage = [
      abgabe('s1', 's2', 's2'),
      abgabe('s2', 's2', 's1'),
      abgabe('s3', 's2', 's2'),
      abgabe('s4', 's2', 's2'),
    ];
    const { zustand } = spieleRunde(werVonUns, start(), spieler, [
      ...eineFrage,
      { typ: 'weiter' },
      ...eineFrage,
      { typ: 'weiter' },
      ...eineFrage,
      { typ: 'weiter' },
    ]);
    expect(werVonUns.fertig(zustand)).toBe(true);
    expect(werVonUns.statistik(zustand)).toEqual({
      s1: { richtigerTipp: 3, einsatzSumme: 0 },
      s2: { einsatzSumme: 0 },
      s3: { richtigerTipp: 3, einsatzSumme: 0 },
      s4: { richtigerTipp: 3, einsatzSumme: 0 },
    });
  });
});

describe('Wer von uns: Zeit für einen Zug', () => {
  it('gibt erst 30 s für Tipp und Einsatz, dann 20 s für die Stimme', () => {
    expect(TIMER_MS.wetten).toBe(30_000);
    expect(werVonUns.schritt(start()).timerMs).toBe(TIMER_MS.wetten + TIMER_MS.abstimmen);
  });
});
