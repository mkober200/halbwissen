import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { SchaetzFrage } from './inhalt';
import {
  fragenAnzahl,
  kannHierKlauen,
  schaetzWette,
  type SchaetzWetteAktion,
  type SchaetzWetteEigenes,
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
/** Ein Zug: erst die Wette, dann die Schätzung (DECISIONS.md). */
const zug = (s: string, wert: number, auf: string | null = null, einsatz = 0) => [
  wette(s, auf, einsatz),
  schaetze(s, wert),
];
const zeitUm = (s: string) => ({ typ: 'zeitAbgelaufen' as const, spieler: s });
const spiele = (aktionen: Parameters<typeof spieleRunde>[3], z: SchaetzWetteZustand = start()) =>
  spieleRunde(schaetzWette, z, spieler, aktionen);
const eigenes = (z: SchaetzWetteZustand, id: string) =>
  schaetzWette.privat(z, id) as SchaetzWetteEigenes;
const kontext = (chips = 1000) => ({ spieler, chips: { s1: chips, s2: 1000, s3: 1000 } });

describe('Schätz & Wette (SPEC 6.1 mit Siegerwette)', () => {
  it('gibt der besten Schätzung +150 und zahlt richtige Wetten doppelt', () => {
    const { zustand, chips } = spiele([
      ...zug('s1', 90, 's1', 200),
      ...zug('s2', 130, 's1', 100),
      ...zug('s3', 20, 's2', 150),
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(zustand.ergebnisse[0]?.gewinner).toEqual(['s1']);
    // Nur der Beste: s1 +150. Wetten: s1 +200, s2 +100, s3 −150.
    expect(chips).toEqual({ s1: 150 + 200, s2: 100, s3: -150 });
  });

  it('Gleichstand: Bonus geteilt, Tipp auf einen der Gleichen bekommt den Einsatz zurück', () => {
    const { zustand, chips } = spiele([
      ...zug('s1', 90),
      ...zug('s2', 110),
      ...zug('s3', 0, 's2', 50),
    ]);
    expect(zustand.ergebnisse[0]?.gewinner).toEqual(['s1', 's2']);
    // Zwei Erste teilen +150, s3 bekommt seine 50 zurück.
    expect(chips).toEqual({ s1: 75, s2: 75 });
  });

  it('wettet vor der eigenen Schätzung, im selben geheimen Zug', () => {
    const z = start();
    expect(schaetzWette.schritt(z)).toMatchObject({ name: 'wetten', geheim: true });
    expect(schaetzWette.reduce(z, schaetze('s1', 5), kontext())).toEqual({
      ok: false,
      grund: 'nicht-offen',
    });
    const gewettet = spiele([wette('s1', 's2', 50)]).zustand;
    expect(schaetzWette.schritt(gewettet)).toMatchObject({
      name: 'schaetzen',
      geheim: true,
      offen: ['s1', 's2', 's3'],
    });
    expect(schaetzWette.reduce(gewettet, wette('s1', 's3', 50), kontext()).ok).toBe(false);
    expect(schaetzWette.reduce(gewettet, schaetze('s1', 5), kontext()).ok).toBe(true);
  });

  it('erlaubt 0–300 Chips, nicht mehr als den eigenen Chipstand und nur Mitspieler', () => {
    const z = start();
    const grund = (aktion: SchaetzWetteAktion, chips = 1000) => {
      const e = schaetzWette.reduce(z, aktion, kontext(chips));
      return e.ok ? null : e.grund;
    };
    expect(grund(wette('s1', 's2', 310))).toBe('einsatz-ungueltig');
    expect(grund(wette('s1', 's2', 7.5))).toBe('einsatz-ungueltig');
    expect(grund(wette('s1', 's2', 250))).toBeNull();
    expect(grund(wette('s1', 's2', 300))).toBeNull();
    expect(grund(wette('s1', 's2', 200), 150)).toBe('zu-wenig-chips');
    expect(grund(wette('s1', 'niemand', 50))).toBe('ziel-ungueltig');
    expect(grund(wette('s1', null, 50))).toBe('ziel-ungueltig');
    expect(grund(wette('s1', 's3', 50))).toBeNull();
    expect(grund(wette('s1', 's1', 50))).toBeNull();
  });

  it('behält die Wette, wenn die Zeit beim Schätzen abläuft', () => {
    const { zustand, chips } = spiele([
      wette('s1', 's2', 100),
      { typ: 'zeitAbgelaufen', spieler: 's1' },
      ...zug('s2', 10),
      wette('s3', 's1', 50),
      { typ: 'zeitAbgelaufen', spieler: 's3' },
    ]);
    expect(zustand.ergebnisse[0]?.gewinner).toEqual(['s2']);
    expect(chips).toEqual({ s1: 100, s2: 150, s3: -50 });
  });

  it('verliert eine Wette auf jemanden ohne Schätzung', () => {
    const { chips } = spiele([
      ...zug('s1', 100, 's3', 50),
      ...zug('s2', 10, 's1', 50),
      // Erst läuft die Zeit beim Wetten ab, dann beim Schätzen.
      { typ: 'zeitAbgelaufen', spieler: 's3' },
      { typ: 'zeitAbgelaufen', spieler: 's3' },
    ]);
    expect(chips).toEqual({ s1: 150 - 50, s2: 50 });
  });

  it('läuft die Zeit beim Wetten ab, verfällt nur die Wette: Schätzen geht noch', () => {
    const nachWette = spiele([{ typ: 'zeitAbgelaufen', spieler: 's1' }]).zustand;
    // Keine Wette, aber s1 ist weiter dran und schätzt jetzt.
    expect(nachWette.wetten).toEqual({ s1: null });
    expect('s1' in nachWette.schaetzungen).toBe(false);
    expect(schaetzWette.schritt(nachWette)).toMatchObject({
      name: 'schaetzen',
      offen: ['s1', 's2', 's3'],
    });
    expect(eigenes(nachWette, 's1').teil).toBe('schaetzung');
    // In der Lobby beginnt damit eine neue Frist für die Schätzung.
    expect(schaetzWette.zug?.(nachWette, 's1')?.name).toBe('schaetzung-0');
    // Eine Wette nimmt die Engine jetzt nicht mehr an.
    expect(schaetzWette.reduce(nachWette, wette('s1', 's2', 50), kontext())).toEqual({
      ok: false,
      grund: 'nicht-offen',
    });

    const { zustand, chips } = spiele(
      [schaetze('s1', 100), ...zug('s2', 10, 's1', 50), ...zug('s3', 500)],
      nachWette,
    );
    // s1 trifft genau und bekommt die +150, obwohl die Wett-Zeit abgelaufen war.
    expect(zustand.ergebnisse[0]?.gewinner).toEqual(['s1']);
    expect(chips).toEqual({ s1: 150, s2: 50 });
  });

  it('geht ein Spieler, bekommt zurück, wer auf ihn gesetzt hat', () => {
    const vorher = spiele([...zug('s1', 90, 's3', 200), ...zug('s2', 130, 's1', 100)]).zustand;
    const { zustand, chips } = schaetzWette.spielerEntfernt(vorher, 's3', kontext());
    expect(zustand.schritt).toBe('aufloesung');
    // s1 hat auf s3 gesetzt: Einsatz zurück (nicht −200). s2 hat richtig auf s1 gesetzt.
    expect(chips).toEqual({ s1: 150, s2: 100 });
  });

  it('wertet keine Eingabe als Einsatz 0 (SPEC 4.7)', () => {
    const { chips } = spiele(spieler.flatMap((s) => [zeitUm(s.id), zeitUm(s.id)]));
    expect(chips).toEqual({});
  });

  it('löst ohne Gewinner auf, wenn niemand geschätzt hat', () => {
    // Bei jedem läuft die Zeit zweimal ab: erst beim Wetten, dann beim Schätzen.
    const { zustand } = spiele(spieler.flatMap((s) => [zeitUm(s.id), zeitUm(s.id)]));
    expect(zustand.schritt).toBe('aufloesung');
    expect(zustand.ergebnisse[0]?.gewinner).toEqual([]);
  });

  it('nimmt Schätzungen nur einmal und nur als ganze Zahl ab 0', () => {
    const z = spiele([...zug('s1', 5), wette('s2', null, 0)]).zustand;
    const k = kontext();
    expect(schaetzWette.reduce(z, schaetze('s1', 6), k).ok).toBe(false);
    expect(schaetzWette.reduce(z, schaetze('s2', -1), k).ok).toBe(false);
    expect(schaetzWette.reduce(z, schaetze('s2', 2.5), k).ok).toBe(false);
    expect(schaetzWette.reduce(z, schaetze('s2', 2), k).ok).toBe(true);
  });

  it('spielt zwei Fragen nacheinander und endet dann', () => {
    const eineFrage = [...zug('s1', 1), ...zug('s2', 2), ...zug('s3', 3)];
    const { zustand } = spiele([...eineFrage, { typ: 'weiter' }, ...eineFrage, { typ: 'weiter' }]);
    expect(zustand.ergebnisse).toHaveLength(2);
    expect(schaetzWette.fertig(zustand)).toBe(true);
  });

  it('wettet bei jeder Frage neu', () => {
    const frage1 = [...zug('s1', 90, 's1', 100), ...zug('s2', 50), ...zug('s3', 20)];
    const { zustand } = spiele([...frage1, { typ: 'weiter' }]);
    expect(schaetzWette.schritt(zustand)).toMatchObject({ name: 'wetten' });
    const ende = spiele(
      [...zug('s1', 40, 's2', 50), ...zug('s2', 50, 's2', 100), ...zug('s3', 10)],
      zustand,
    );
    // Frage 2: Antwort 50, s2 trifft genau: +150 und Wette +100; s1 gewinnt seine Wette +50.
    expect(ende.chips).toEqual({ s1: 50, s2: 250 });
  });

  it('Antwort klauen in der Lobby: Nur das Handy des Diebs erfährt, wann er wählen darf', () => {
    const drei = [frage('f1', 100), frage('f2', 50), frage('f3', 10)];
    let z = schaetzWette.start(
      { spieler, modus: 'lobby', klauen: { s1: 's2' } },
      drei,
      new Zufall(1),
    );
    // Erst wetten, dann darf er wählen.
    expect(eigenes(z, 's1').klau).toEqual({
      opfer: 's2',
      kannHier: false,
      hier: false,
    });
    expect(eigenes(z, 's2').klau).toBeNull();
    expect(JSON.stringify(schaetzWette.oeffentlich(z))).not.toContain('klau');
    z = spiele([wette('s1', null, 0)], z).zustand;
    expect(eigenes(z, 's1').klau).toEqual({ opfer: 's2', kannHier: true, hier: false });
    z = spiele([{ typ: 'hierKlauen', spieler: 's1' } as SchaetzWetteAktion], z).zustand;
    expect(eigenes(z, 's1').klau).toEqual({ opfer: 's2', kannHier: false, hier: true });
    // Ohne Wahl gilt die letzte Frage: Dort steht es von Anfang an fest.
    let ohne = schaetzWette.start(
      { spieler, modus: 'lobby', klauen: { s1: 's2' } },
      drei,
      new Zufall(1),
    );
    for (let i = 0; i < 2; i += 1) {
      ohne = spiele(
        [...zug('s1', 5), ...zug('s2', 100), ...zug('s3', 0), { typ: 'weiter' }],
        ohne,
      ).zustand;
    }
    expect(eigenes(ohne, 's1').klau).toEqual({
      opfer: 's2',
      kannHier: false,
      hier: true,
    });
  });

  it('Antwort klauen: der Dieb wählt eine Frage, ohne Wahl gilt die letzte', () => {
    const drei = [frage('f1', 100), frage('f2', 50), frage('f3', 10)];
    const mitDieb = () =>
      schaetzWette.start({ spieler, modus: 'einHandy', klauen: { s1: 's2' } }, drei, new Zufall(1));
    // s1 klaut bei Frage 2.
    let z = spiele(
      [...zug('s1', 5), ...zug('s2', 100), ...zug('s3', 0), { typ: 'weiter' }],
      mitDieb(),
    ).zustand;
    expect(z.ergebnisse[0]?.geklaut).toBeUndefined();
    expect(kannHierKlauen(z, 's1')).toBe(false); // erst wetten
    z = spiele([wette('s1', null, 0)], z).zustand;
    expect(kannHierKlauen(z, 's1')).toBe(true);
    expect(kannHierKlauen(z, 's2')).toBe(false);
    z = spiele(
      [
        // Mit dem Klauen ist sein Zug fertig, er tippt nichts ein (Wunsch des Nutzers 22.12.2026).
        { typ: 'hierKlauen', spieler: 's1' } as SchaetzWetteAktion,
        ...zug('s2', 50),
        ...zug('s3', 0),
      ],
      z,
    ).zustand;
    expect(z.ergebnisse[1]?.geklaut).toEqual({ s1: 's2' });
    expect(z.ergebnisse[1]?.schaetzungen['s1']).toBe(50);
    // Danach nicht noch einmal.
    z = spiele([{ typ: 'weiter' }, wette('s1', null, 0)], z).zustand;
    expect(kannHierKlauen(z, 's1')).toBe(false);
    expect(schaetzWette.reduce(z, { typ: 'hierKlauen', spieler: 's1' }, kontext()).ok).toBe(false);
    // Ohne Wahl: bei der letzten Frage.
    let ohne = spiele(
      [...zug('s1', 5), ...zug('s2', 100), ...zug('s3', 0), { typ: 'weiter' }],
      mitDieb(),
    ).zustand;
    ohne = spiele(
      [...zug('s1', 5), ...zug('s2', 50), ...zug('s3', 0), { typ: 'weiter' }],
      ohne,
    ).zustand;
    // Bei der letzten Frage ist er nach der Wette fertig, ohne Schätzung.
    const nachWette = spiele([wette('s1', null, 0)], ohne).zustand;
    expect(kannHierKlauen(nachWette, 's1')).toBe(false);
    expect(schaetzWette.schritt(nachWette).offen).toEqual(['s2', 's3']);
    expect(eigenes(nachWette, 's1').teil).toBeNull();
    ohne = spiele([...zug('s2', 10), ...zug('s3', 0)], nachWette).zustand;
    expect(ohne.ergebnisse.map((e) => e.geklaut ?? null)).toEqual([null, null, { s1: 's2' }]);
    expect(ohne.ergebnisse[2]?.schaetzungen['s1']).toBe(10);
  });

  it('Antwort klauen: läuft beim Dieb die Wett-Zeit ab, ist sein Zug trotzdem fertig; ohne Schätzung des Gegners hat er keine', () => {
    const mitDieb = () =>
      schaetzWette.start(
        { spieler, modus: 'einHandy', klauen: { s1: 's2' } },
        [frage('f1', 100)],
        new Zufall(1),
      );
    const z = spiele([zeitUm('s1')], mitDieb()).zustand;
    expect(schaetzWette.schritt(z).offen).toEqual(['s2', 's3']);
    const fertig = spiele([wette('s2', null, 0), zeitUm('s2'), ...zug('s3', 7)], z).zustand;
    expect(fertig.schritt).toBe('aufloesung');
    expect(fertig.ergebnisse[0]?.schaetzungen['s1']).toBeNull();
    expect(fertig.ergebnisse[0]?.geklaut).toBeUndefined();
  });

  it('hält Schätzungen und Wetten geheim bis zur Auflösung', () => {
    const z = spiele([...zug('s1', 77, 's2', 150), wette('s2', null, 0)]).zustand;
    const oeffentlich = JSON.stringify(schaetzWette.oeffentlich(z));
    expect(oeffentlich).not.toContain('77');
    expect(oeffentlich).not.toContain('150');
    expect(schaetzWette.privat(z, 's1')).toEqual({
      eigeneSchaetzung: 77,
      eigeneWette: { auf: 's2', einsatz: 150 },
      teil: null,
      klau: null,
    });
    const fertig = spiele([...zug('s1', 77, 's2', 150), ...zug('s2', 1), ...zug('s3', 2)]).zustand;
    expect(schaetzWette.oeffentlich(fertig)).toMatchObject({
      ergebnis: { aufgedeckt: { s1: 77 }, gesetzt: { s1: { auf: 's2', einsatz: 150 } } },
    });
  });

  it('hat immer 3 Fragen (Wunsch des Nutzers)', () => {
    expect([3, 6, 12].map((n) => fragenAnzahl(n, 'einHandy'))).toEqual([3, 3, 3]);
    expect(fragenAnzahl(12, 'lobby')).toBe(3);
  });

  it('zählt für die Awards richtige Schätzungen und Einsätze', () => {
    const { zustand } = spiele([
      ...zug('s1', 100, 's1', 50),
      ...zug('s2', 0, 's1', 100),
      ...zug('s3', 0),
    ]);
    expect(schaetzWette.statistik(zustand)).toEqual({
      s1: { richtigWissen: 1, einsatzSumme: 50 },
      s2: { einsatzSumme: 100 },
      s3: { einsatzSumme: 0 },
    });
  });
});
