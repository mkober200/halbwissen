import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { TIMER_MS } from '../../engine/timer';
import { Zufall } from '../../engine/zufall';
import type { WerVonUnsFrage } from './inhalt';
import { alleGleichViele, fragenAnzahl, werVonUns, type WerVonUnsAktion } from './logic';

const fragen = ['f1', 'f2', 'f3'].map(
  (id) => ({ id, frage: 'Wer würde am ehesten …?' }) as WerVonUnsFrage,
);
const spieler = spielerListe(4);
const start = () => werVonUns.start({ spieler, modus: 'einHandy' }, fragen, new Zufall(1));
const abgabe = (s: string, stimme: string, einsatz = 0): WerVonUnsAktion => ({
  typ: 'abgabe',
  spieler: s,
  stimme,
  einsatz,
});

describe('Wer von uns …? (SPEC 6.11)', () => {
  it('gibt +100, wenn die eigene Stimme an die Spitze ging (Stimme = Tipp)', () => {
    const { zustand, chips } = spieleRunde(werVonUns, start(), spieler, [
      abgabe('s1', 's2'),
      abgabe('s2', 's2'),
      abgabe('s3', 's1'),
      abgabe('s4', 's2'),
    ]);
    expect(zustand.ergebnisse[0]).toMatchObject({
      stimmenProPerson: { s1: 1, s2: 3, s3: 0, s4: 0 },
      spitze: ['s2'],
    });
    expect(chips).toEqual({ s1: 100, s2: 100, s4: 100 });
  });

  it('zahlt richtige Tipps doppelt, zusätzlich zu den +100', () => {
    const { chips, zustand } = spieleRunde(werVonUns, start(), spieler, [
      abgabe('s1', 's2', 200),
      abgabe('s2', 's2', 150),
      abgabe('s3', 's1', 100),
      abgabe('s4', 's2', 0),
    ]);
    // s1 und s2 lagen richtig: +200 und +150. s3 verliert 100.
    expect(chips).toEqual({ s1: 100 + 200, s2: 100 + 150, s3: -100, s4: 100 });
    expect(werVonUns.statistik(zustand)).toMatchObject({
      s1: { richtigerTipp: 1, einsatzSumme: 200 },
      s3: { einsatzSumme: 100 },
    });
  });

  it('lehnt ungültige Einsätze ab', () => {
    const k = (chips: number) => ({ spieler, chips: { s1: chips } });
    const grund = (einsatz: number, chips = 1000) => {
      const e = werVonUns.reduce(start(), abgabe('s1', 's2', einsatz), k(chips));
      return e.ok ? null : e.grund;
    };
    expect(grund(310)).toBe('einsatz-ungueltig');
    expect(grund(2.5)).toBe('einsatz-ungueltig');
    expect(grund(250)).toBeNull();
    expect(grund(100, 99)).toBe('zu-wenig-chips');
    expect(grund(100)).toBeNull();
  });

  it('gibt bei Gleichstand an der Spitze niemandem den Tipp-Bonus', () => {
    const { zustand, chips } = spieleRunde(werVonUns, start(), spieler, [
      abgabe('s1', 's1', 100),
      abgabe('s2', 's2'),
      abgabe('s3', 's1'),
      abgabe('s4', 's2'),
    ]);
    expect(zustand.ergebnisse[0]?.richtigGetippt).toEqual([]);
    // s1 hat 100 auf einen der Gleichen gesetzt: Einsatz zurück, also keine Änderung.
    expect(chips).toEqual({});
  });

  it('gibt jedem seinen Einsatz zurück, wenn alle gleich viele Stimmen haben', () => {
    const { zustand, chips } = spieleRunde(werVonUns, start(), spieler, [
      abgabe('s1', 's2', 300),
      abgabe('s2', 's3', 100),
      abgabe('s3', 's4', 50),
      abgabe('s4', 's1', 200),
    ]);
    const ergebnis = zustand.ergebnisse[0];
    expect(ergebnis?.stimmenProPerson).toEqual({ s1: 1, s2: 1, s3: 1, s4: 1 });
    expect(alleGleichViele(ergebnis?.stimmenProPerson ?? {})).toBe(true);
    // Kein Gewinn, kein Verlust, kein Bonus.
    expect(ergebnis?.richtigGetippt).toEqual([]);
    expect(chips).toEqual({});
    expect(ergebnis?.einsaetze).toEqual({ s1: 300, s2: 100, s3: 50, s4: 200 });
  });

  it('erkennt „alle gleich viele Stimmen“ nur, wenn wirklich alle gleich sind', () => {
    expect(alleGleichViele({ a: 2, b: 2, c: 2 })).toBe(true);
    expect(alleGleichViele({ a: 1, b: 1, c: 0 })).toBe(false);
    expect(alleGleichViele({ a: 0, b: 0, c: 0 })).toBe(false);
    expect(alleGleichViele({ a: 3 })).toBe(false);
  });

  it('erlaubt die Stimme für sich selbst, aber nicht für Fremde', () => {
    const z = start();
    const k = { spieler, chips: {} };
    expect(werVonUns.reduce(z, abgabe('s1', 's1'), k).ok).toBe(true);
    expect(werVonUns.reduce(z, abgabe('s1', 'x'), k)).toEqual({
      ok: false,
      grund: 'ziel-ungueltig',
    });
  });

  it('zeigt nie, wer für wen gestimmt hat', () => {
    let z = start();
    const aktionen = [
      abgabe('s1', 's2'),
      abgabe('s2', 's3'),
      abgabe('s3', 's4'),
      abgabe('s4', 's3'),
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

  it('merkt sich, wer keine Stimme abgegeben hat (steht in der Auflösung)', () => {
    const { zustand } = spieleRunde(werVonUns, start(), spieler, [
      abgabe('s1', 's2'),
      abgabe('s2', 's2'),
      { typ: 'zeitAbgelaufen' as const, spieler: 's3' },
      abgabe('s4', 's2'),
    ]);
    expect(zustand.ergebnisse[0]?.ohneStimme).toEqual(['s3']);
  });

  it('lässt Stimmen für einen entfernten Spieler wegfallen', () => {
    const z = spieleRunde(werVonUns, start(), spieler, [
      abgabe('s1', 's4'),
      abgabe('s2', 's1'),
      abgabe('s3', 's1'),
    ]).zustand;
    const ohne = werVonUns.spielerEntfernt(z, 's4', { spieler: spieler.slice(0, 3), chips: {} });
    expect(ohne.zustand.schritt).toBe('aufloesung');
    expect(ohne.zustand.ergebnisse[0]?.stimmenProPerson).toEqual({ s1: 2, s2: 0, s3: 0 });
    expect(ohne.chips).toEqual({ s2: 100, s3: 100 });
  });

  it('Ein Handy kürzer: 3 Fragen, 5–8 Spieler 2, ab 9 Spielern 1', () => {
    expect([3, 4, 5, 8, 9, 12].map((n) => fragenAnzahl(n, 'einHandy'))).toEqual([3, 3, 2, 2, 1, 1]);
    // Lobby: immer 2 (DECISIONS.md „Lobby: kürzere Spiele“).
    expect([4, 8, 12].map((n) => fragenAnzahl(n, 'lobby'))).toEqual([2, 2, 2]);
  });

  it('spielt alle Fragen und zählt richtige Tipps für die Awards', () => {
    const eineFrage = [
      abgabe('s1', 's2'),
      abgabe('s2', 's2'),
      abgabe('s3', 's2'),
      abgabe('s4', 's2'),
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
      s2: { richtigerTipp: 3, einsatzSumme: 0 },
      s3: { richtigerTipp: 3, einsatzSumme: 0 },
      s4: { richtigerTipp: 3, einsatzSumme: 0 },
    });
  });
});

describe('Wer von uns: Zeit für einen Zug', () => {
  it('gibt 30 s für den einen Bildschirm mit Stimme und Einsatz', () => {
    expect(TIMER_MS.wetten).toBe(30_000);
    expect(werVonUns.schritt(start()).timerMs).toBe(TIMER_MS.wetten);
  });
});
