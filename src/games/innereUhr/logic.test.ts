import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import { formatiereSekunden, formatiereZiel } from '../../ui/zahlen';
import {
  START_FRIST_MS,
  durchgaenge,
  innereUhr,
  type InnereUhrAktion,
  MESSUNG_MAX_MS,
  ZIEL_MAX,
  ZIEL_MIN,
} from './logic';

const spieler = spielerListe(3);
const start = () => ({
  ...innereUhr.start({ spieler, modus: 'einHandy' }, [], new Zufall(3)),
  zielzeiten: [10, 7],
});
const miss = (s: string, dauerMs: number): InnereUhrAktion => ({
  typ: 'messung',
  spieler: s,
  dauerMs,
});

const wette = (s: string, auf: string | null, einsatz: number): InnereUhrAktion => ({
  typ: 'wette',
  spieler: s,
  auf,
  einsatz,
});
/** Ein Zug: erst die Wette (ohne Angabe keine), dann messen (DECISIONS.md). */
const zug = (s: string, dauerMs: number, auf: string | null = null, einsatz = 0) => [
  wette(s, auf, einsatz),
  miss(s, dauerMs),
];

describe('Innere Uhr (SPEC 6.16 mit Siegerwette)', () => {
  it('3 Spieler: Chips nach Platz (+150, +75), pro Durchgang', () => {
    const { zustand, chips } = spieleRunde(innereUhr, start(), spieler, [
      ...zug('s1', 10_040),
      ...zug('s2', 9_900),
      ...zug('s3', 12_000),
      { typ: 'weiter' },
      ...zug('s1', 9_000),
      ...zug('s2', 7_500),
      ...zug('s3', 6_500),
    ]);
    expect(zustand.ergebnisse[0]).toMatchObject({
      gewinner: ['s1'],
      abweichungen: { s1: 40, s2: 100, s3: 2000 },
    });
    expect(zustand.ergebnisse[1]?.gewinner).toEqual(['s2', 's3']);
    // Durchgang 1: s1 +150, s2 +75. Durchgang 2: s2 und s3 teilen Platz 1 und 2,
    // (150 + 75) : 2 → je +110; s1 Dritter ohne Chips.
    expect(chips).toEqual({ s1: 150, s2: 185, s3: 110 });
  });

  it('gleiche Anzeige ist Gleichstand: 0,12 s daneben ist 0,12 s daneben', () => {
    const { zustand, chips } = spieleRunde(innereUhr, start(), spieler, [
      ...zug('s1', 10_118),
      ...zug('s2', 9_876),
      ...zug('s3', 10_300),
    ]);
    expect(formatiereSekunden(118)).toBe(formatiereSekunden(124));
    expect(zustand.ergebnisse[0]?.gewinner).toEqual(['s1', 's2']);
    expect(chips).toEqual({ s1: 110, s2: 110 });
  });

  it('wählt verschiedene Zielzeiten von 5 bis höchstens 20 Sekunden, ganze und krumme', () => {
    let ganz = 0;
    let krumm = 0;
    for (let seed = 1; seed < 200; seed += 1) {
      const z = innereUhr.start({ spieler, modus: 'lobby' }, [], new Zufall(seed));
      expect(new Set(z.zielzeiten).size).toBe(z.zielzeiten.length);
      for (const ziel of z.zielzeiten) {
        expect(ziel >= ZIEL_MIN && ziel <= ZIEL_MAX).toBe(true);
        // Höchstens zwei Nachkommastellen.
        expect(Math.round(ziel * 100)).toBeCloseTo(ziel * 100, 6);
        if (Number.isInteger(ziel)) ganz += 1;
        else krumm += 1;
      }
    }
    // Ein Durchgang pro Auftritt: etwa die Hälfte der Zielzeiten ist ganz, die Hälfte krumm.
    expect(ganz).toBeGreaterThan(60);
    expect(krumm).toBeGreaterThan(60);
  });

  it('zeigt krumme Zielzeiten mit Komma', () => {
    expect(formatiereZiel(18.34)).toBe('18,34');
    expect(formatiereZiel(7.5)).toBe('7,50');
    expect(formatiereZiel(12)).toBe('12');
  });

  it('zählt keine Eingabe und Messungen über 60 Sekunden nicht', () => {
    const { zustand, chips } = spieleRunde(innereUhr, start(), spieler, [
      // Erst läuft die Zeit beim Wetten ab, dann beim Messen.
      { typ: 'zeitAbgelaufen', spieler: 's1' },
      { typ: 'zeitAbgelaufen', spieler: 's1' },
      ...zug('s2', MESSUNG_MAX_MS + 1),
      ...zug('s3', 30_000),
    ]);
    expect(zustand.ergebnisse[0]?.abweichungen).toEqual({ s1: null, s2: null, s3: 20_000 });
    expect(chips).toEqual({ s3: 150 });
  });

  it('lehnt negative und ungültige Dauern ab', () => {
    const k = { spieler, chips: {} };
    const gewettet = spieleRunde(innereUhr, start(), spieler, [wette('s1', null, 0)]).zustand;
    expect(innereUhr.reduce(gewettet, miss('s1', -1), k)).toEqual({
      ok: false,
      grund: 'dauer-ungueltig',
    });
    expect(innereUhr.reduce(gewettet, miss('s1', Number.NaN), k).ok).toBe(false);
    expect(innereUhr.reduce(gewettet, miss('s1', 9_000), k).ok).toBe(true);
  });

  it('zahlt die Wette auf sich selbst doppelt, zusätzlich zu den +150', () => {
    const { zustand, chips } = spieleRunde(innereUhr, start(), spieler, [
      ...zug('s1', 10_040, 's1', 200),
      ...zug('s2', 9_900, 's2', 100),
      ...zug('s3', 12_000),
    ]);
    // Plätze +150, +75. s1 lag richtig: +200. s2 verliert 100.
    expect(chips).toEqual({ s1: 150 + 200, s2: 75 - 100 });
    expect(innereUhr.statistik(zustand)).toMatchObject({
      s1: { skillSiege: 1, einsatzSumme: 200 },
    });
  });

  it('zahlt auch eine Wette auf einen anderen doppelt (Siegerwette)', () => {
    const { chips } = spieleRunde(innereUhr, start(), spieler, [
      ...zug('s1', 12_000, 's2', 100),
      ...zug('s2', 10_040, 's1', 50),
      ...zug('s3', 9_000, 's2', 30),
    ]);
    // s2 am genauesten +150, s3 Zweiter +75. s1 und s3 setzten richtig auf s2, s2 falsch auf s1.
    expect(chips).toEqual({ s1: 100, s2: 150 - 50, s3: 75 + 30 });
  });

  it('wettet geheim vor der eigenen Messung, im selben Zug', () => {
    const k = { spieler, chips: { s1: 1000, s2: 1000, s3: 1000 } };
    expect(innereUhr.schritt(start())).toMatchObject({ name: 'wetten', geheim: true });
    expect(innereUhr.reduce(start(), miss('s1', 10_000), k)).toEqual({
      ok: false,
      grund: 'nicht-offen',
    });
    const gewettet = spieleRunde(innereUhr, start(), spieler, [wette('s1', 's1', 150)]).zustand;
    expect(innereUhr.schritt(gewettet)).toMatchObject({ name: 'messen', geheim: true });
    expect(innereUhr.reduce(gewettet, wette('s1', 's1', 50), k).ok).toBe(false);
    expect(JSON.stringify(innereUhr.oeffentlich(gewettet))).not.toContain('150');
    expect(innereUhr.privat(gewettet, 's1')).toEqual({
      eigeneWette: { auf: 's1', einsatz: 150 },
      teil: 'messung',
      gestartet: false,
    });
  });

  it('erlaubt die Wette auf jeden Teilnehmer, auch auf sich selbst', () => {
    const k = { spieler, chips: { s1: 1000, s2: 1000, s3: 1000 } };
    expect(innereUhr.reduce(start(), wette('s1', 's2', 100), k).ok).toBe(true);
    expect(innereUhr.reduce(start(), wette('s1', 'fremd', 100), k).ok).toBe(false);
    expect(innereUhr.reduce(start(), wette('s1', 's1', 100), k).ok).toBe(true);
    expect(innereUhr.reduce(start(), wette('s1', null, 0), k).ok).toBe(true);
  });

  it('läuft die Zeit beim Wetten ab, verfällt nur die Wette: Stoppen geht noch', () => {
    const nachWette = spieleRunde(innereUhr, start(), spieler, [
      { typ: 'zeitAbgelaufen', spieler: 's1' },
    ]).zustand;
    // Keine Wette, aber s1 ist weiter dran und misst jetzt.
    expect(nachWette.wetten).toEqual({ s1: null });
    expect('s1' in nachWette.messungen).toBe(false);
    expect(innereUhr.schritt(nachWette)).toMatchObject({
      name: 'messen',
      offen: ['s1', 's2', 's3'],
    });
    // In der Lobby beginnt damit die Frist für „Start“.
    expect(innereUhr.zug?.(nachWette, 's1')?.name).toBe('start-0');
    // Eine Wette nimmt die Engine jetzt nicht mehr an.
    expect(
      innereUhr.reduce(nachWette, wette('s1', 's1', 50), { spieler, chips: { s1: 1000 } }),
    ).toEqual({
      ok: false,
      grund: 'nicht-offen',
    });

    const { zustand, chips } = spieleRunde(innereUhr, nachWette, spieler, [
      miss('s1', 10_010),
      ...zug('s2', 12_000),
      ...zug('s3', 5_000),
    ]);
    // s1 stoppt am besten und bekommt die +150, obwohl die Wett-Zeit abgelaufen war.
    expect(zustand.ergebnisse[0]?.gewinner).toEqual(['s1']);
    expect(chips).toEqual({ s1: 150, s2: 75 });
  });

  it('behält die Wette, wenn die Zeit beim Messen abläuft', () => {
    const { chips } = spieleRunde(innereUhr, start(), spieler, [
      wette('s1', 's1', 100),
      { typ: 'zeitAbgelaufen', spieler: 's1' },
      ...zug('s2', 10_000),
      ...zug('s3', 5_000, 's3', 50),
    ]);
    // Ohne Messung kann s1 nicht gewinnen: Einsatz weg.
    expect(chips).toEqual({ s1: -100, s2: 150, s3: 75 - 50 });
  });

  it('misst die Zeit nur einmal, auf einem Handy und in der Lobby', () => {
    expect([3, 8, 9, 12].map((n) => durchgaenge(n, 'einHandy'))).toEqual([1, 1, 1, 1]);
    expect([3, 8, 12].map((n) => durchgaenge(n, 'lobby'))).toEqual([1, 1, 1]);
  });

  it('gibt 30 s für „Start“ mit Uhr; danach läuft keine sichtbare Uhr (Lars 24.12.2026)', () => {
    const k = { spieler, chips: { s1: 1000, s2: 1000, s3: 1000 } };
    const gewettet = spieleRunde(innereUhr, start(), spieler, [wette('s1', null, 0)]).zustand;
    expect(innereUhr.schritt(gewettet).timerMs).toBe(START_FRIST_MS);
    expect(innereUhr.zug?.(gewettet, 's1')).toEqual({ name: 'start-0', timerMs: START_FRIST_MS });
    // Wer noch wettet, kann nicht starten.
    expect(innereUhr.reduce(gewettet, { typ: 'gestartet', spieler: 's2' }, k).ok).toBe(false);
    const r = innereUhr.reduce(gewettet, { typ: 'gestartet', spieler: 's1' }, k);
    if (!r.ok) throw new Error(r.grund);
    const los = r.wert.zustand;
    expect(innereUhr.schritt(los).timerMs).toBeNull();
    expect(innereUhr.zug?.(los, 's1')).toMatchObject({ name: 'messung-0', festeZeit: true });
    expect(innereUhr.privat(los, 's1')).toMatchObject({ gestartet: true });

    // Läuft die Start-Frist ab: keine Eingabe, die Wette bleibt.
    const ohne = spieleRunde(innereUhr, gewettet, spieler, [
      { typ: 'zeitAbgelaufen', spieler: 's1' },
    ]).zustand;
    expect(ohne.messungen).toEqual({ s1: null });
  });
});
