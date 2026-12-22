import { TIMER_MS } from '../../engine/timer';
import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { FachgebietThema } from './inhalt';
import { fachgebiet, type FachgebietAktion, fragenProSpieler } from './logic';

const thema: FachgebietThema = {
  id: 'fg-1',
  thema: 'Testthema',
  fragen: [0, 1, 2].map((richtig, i) => ({
    frage: `Testfrage Nummer ${i + 1}?`,
    optionen: ['A', 'B', 'C', 'D'],
    richtig,
  })) as unknown as FachgebietThema['fragen'],
};
const spieler = spielerListe(3);
const start = (n = 3) =>
  fachgebiet.start({ spieler: spielerListe(n), modus: 'einHandy' }, [thema], new Zufall(1));
const wette = (s: string, auf: string | null = null, einsatz = 0): FachgebietAktion => ({
  typ: 'wette',
  spieler: s,
  auf,
  einsatz,
});
const antwort = (s: string, wahl: number, zeitMs = 1000): FachgebietAktion => ({
  typ: 'antwort',
  spieler: s,
  wahl,
  zeitMs,
});
/** Ein ganzer Zug: setzen, dann drei Antworten mit je `zeitMs`. */
const zug = (
  s: string,
  wahlen: number[],
  zeitMs = 1000,
  auf: string | null = null,
  einsatz = 0,
) => [wette(s, auf, einsatz), ...wahlen.map((w) => antwort(s, w, zeitMs))];

describe('Fachgebiet (DECISIONS.md)', () => {
  it('beginnt mit dem Setzen, danach kommen die Fragen im selben Zug', () => {
    const z = start();
    expect(fachgebiet.schritt(z)).toMatchObject({
      name: 'setzen',
      offen: ['s1', 's2', 's3'],
      geheim: true,
      timerMs: TIMER_MS.wetten,
    });
    const { zustand } = spieleRunde(fachgebiet, z, spieler, [wette('s1')]);
    expect(fachgebiet.schritt(zustand)).toMatchObject({
      name: 'fragen',
      timerMs: TIMER_MS.fachfrage,
    });
    // Erst setzen, dann antworten; nach dem Setzen kein zweites Mal setzen.
    expect(fachgebiet.reduce(z, antwort('s1', 0), { spieler, chips: {} })).toMatchObject({
      ok: false,
    });
    expect(fachgebiet.reduce(zustand, wette('s1'), { spieler, chips: {} })).toMatchObject({
      ok: false,
    });
  });

  it('gibt +50 pro richtiger Antwort und dem Besten +100', () => {
    const { zustand, chips } = spieleRunde(fachgebiet, start(), spieler, [
      ...zug('s1', [0, 1, 2]),
      ...zug('s2', [0, 1, 3]),
      ...zug('s3', [3, 3, 3]),
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(zustand.ergebnis?.treffer).toEqual({ s1: 3, s2: 2, s3: 0 });
    expect(zustand.ergebnis?.beste).toEqual(['s1']);
    expect(chips).toEqual({ s1: 3 * 50 + 100, s2: 2 * 50 });
  });

  it('teilt bei gleich vielen Treffern an der Spitze den Bonus, egal wie schnell', () => {
    const { zustand, chips } = spieleRunde(fachgebiet, start(), spieler, [
      ...zug('s1', [0, 1, 3], 4000, 's1', 100),
      ...zug('s2', [0, 3, 2], 2500, 's3', 100),
      ...zug('s3', [3, 3, 3], 100),
    ]);
    expect(zustand.ergebnis?.beste.sort()).toEqual(['s1', 's2']);
    // Je 2 Treffer +100, beide teilen sich Platz 1 (je +50). s1 hat auf einen der beiden
    // gesetzt: Einsatz zurück. s2 hat auf s3 gesetzt: Einsatz weg.
    expect(chips).toEqual({ s1: 150, s2: 150 - 100 });
  });

  it('hat ohne einen einzigen Treffer keinen Besten', () => {
    const { zustand, chips } = spieleRunde(fachgebiet, start(), spieler, [
      ...zug('s1', [3, 3, 3], 100, 's2', 100),
      ...zug('s2', [3, 3, 3]),
      ...zug('s3', [3, 3, 3]),
    ]);
    expect(zustand.ergebnis?.beste).toEqual([]);
    // Ohne Besten liegt keine Wette richtig: Der Einsatz ist weg.
    expect(chips).toEqual({ s1: -100 });
  });

  it('zahlt richtige Wetten doppelt und nimmt falschen den Einsatz', () => {
    const { chips } = spieleRunde(fachgebiet, start(), spieler, [
      ...zug('s1', [0, 1, 2], 1000, 's1', 200),
      ...zug('s2', [0, 1, 3], 1000, 's1', 100),
      ...zug('s3', [3, 3, 3], 1000, 's2', 150),
    ]);
    // s1: 3 Treffer +150, Bester +100, Wette +200. s2: 2 Treffer +100, Wette +100. s3 verliert 150.
    expect(chips).toEqual({ s1: 250 + 200, s2: 100 + 100, s3: -150 });
  });

  it('wertet abgelaufene Zeit als falsche Antwort mit voller Zeit und Setzen ohne Wette', () => {
    const { zustand, chips } = spieleRunde(fachgebiet, start(), spieler, [
      { typ: 'zeitAbgelaufen', spieler: 's1' },
      antwort('s1', 0),
      { typ: 'zeitAbgelaufen', spieler: 's1' },
      antwort('s1', 2),
      ...zug('s2', [3, 3, 3]),
      ...zug('s3', [3, 3, 3]),
    ]);
    expect(zustand.wetten.s1).toBeNull();
    expect(zustand.ergebnis?.gewaehlt.s1).toEqual([0, null, 2]);
    expect(zustand.ergebnis?.zeitMs.s1).toBe(1000 + TIMER_MS.fachfrage + 1000);
    expect(chips).toEqual({ s1: 100 + 100 });
  });

  it('lehnt ungültige Antworten, Zeiten und Einsätze ab und deckelt die Zeit', () => {
    const k = { spieler, chips: { s1: 1000 } };
    const gesetzt = spieleRunde(fachgebiet, start(), spieler, [wette('s1')]).zustand;
    expect(fachgebiet.reduce(gesetzt, antwort('s1', 4), k)).toEqual({
      ok: false,
      grund: 'wahl-ungueltig',
    });
    expect(fachgebiet.reduce(gesetzt, antwort('s1', 0, -5), k)).toEqual({
      ok: false,
      grund: 'zeit-ungueltig',
    });
    expect(fachgebiet.reduce(start(), wette('s1', 's2', 310), k)).toEqual({
      ok: false,
      grund: 'einsatz-ungueltig',
    });
    expect(
      fachgebiet.reduce(start(), wette('s1', 's2', 300), { spieler, chips: { s1: 200 } }),
    ).toEqual({
      ok: false,
      grund: 'zu-wenig-chips',
    });
    const lang = fachgebiet.reduce(gesetzt, antwort('s1', 0, 99_000), k);
    expect(lang.ok && lang.wert.zustand.antworten.s1?.[0]?.zeitMs).toBe(TIMER_MS.fachfrage);
  });

  it('zeigt das Thema allen, die Frage nur dem, der dran ist, und die Lösung erst am Ende', () => {
    const z = start();
    expect(fachgebiet.oeffentlich(z)).toMatchObject({ themenname: 'Testthema' });
    const text = JSON.stringify(fachgebiet.oeffentlich(z));
    for (const schluessel of fachgebiet.geheimeSchluessel) {
      expect(text).not.toContain(`"${schluessel}"`);
    }
    // Vor dem Setzen sieht man noch keine Frage.
    expect(fachgebiet.privat(z, 's1')).toEqual({});
    const gesetzt = spieleRunde(fachgebiet, z, spieler, [wette('s1')]).zustand;
    expect(fachgebiet.privat(gesetzt, 's1')).toEqual({
      aktuelleFrage: { nummer: 0, text: 'Testfrage Nummer 1?', optionen: ['A', 'B', 'C', 'D'] },
    });
    expect(JSON.stringify(fachgebiet.privat(gesetzt, 's1'))).not.toContain('richtig');
    const ende = spieleRunde(fachgebiet, z, spieler, [
      ...zug('s1', [0, 1, 2]),
      ...zug('s2', [0, 1, 2]),
      ...zug('s3', [0, 1, 2]),
    ]).zustand;
    expect(fachgebiet.oeffentlich(ende)).toMatchObject({
      ergebnis: { loesungen: [{ loesung: 0 }, { loesung: 1 }, { loesung: 2 }] },
    });
  });

  it('löst auf, wenn der letzte Offene geht, und lässt Wetten auf ihn verfallen', () => {
    const z = spieleRunde(fachgebiet, start(), spieler, [
      ...zug('s1', [0, 1, 2], 1000, 's3', 100),
      ...zug('s2', [3, 3, 3], 1000, 's1', 100),
      wette('s3'),
    ]).zustand;
    const ohne = fachgebiet.spielerEntfernt(z, 's3', { spieler, chips: {} });
    expect(ohne.zustand.schritt).toBe('aufloesung');
    // s1s Wette auf s3 verfällt ohne Verlust; s2 lag richtig und bekommt +100.
    expect(ohne.chips).toEqual({ s1: 250, s2: 100 });
  });

  it('spielt 3 Fragen, im Ein-Handy-Modus ab 9 Spielern 2, und endet nach „Weiter“', () => {
    expect([3, 6, 9, 12].map((n) => fragenProSpieler(n, 'einHandy'))).toEqual([3, 2, 2, 2]);
    expect(fragenProSpieler(12, 'lobby')).toBe(3);
    expect(start(9).anzahl).toBe(2);
    const ende = spieleRunde(fachgebiet, start(), spieler, [
      ...zug('s1', [0, 1, 2]),
      ...zug('s2', [0, 1, 2]),
      ...zug('s3', [0, 1, 2]),
      { typ: 'weiter' },
    ]).zustand;
    expect(fachgebiet.fertig(ende)).toBe(true);
    expect(fachgebiet.statistik(ende)).toMatchObject({ s1: { treffer: 3, bester: 1 } });
  });

  it('endet sofort ohne Thema', () => {
    const leer = fachgebiet.start({ spieler, modus: 'einHandy' }, [], new Zufall(1));
    expect(fachgebiet.fertig(leer)).toBe(true);
  });

  it('Lobby: Wer die Antworten klaut, sieht das selbst, die anderen nicht (für den Hinweis „Du setzt nur“)', () => {
    const z = fachgebiet.start(
      { spieler: spielerListe(4), modus: 'lobby', klauen: { s1: 's2' } },
      [thema],
      new Zufall(1),
    );
    expect(fachgebiet.lokal!(z, 's1').klauen).toEqual({ s1: 's2' });
    expect(fachgebiet.lokal!(z, 's2').klauen).toBeUndefined();
    expect(fachgebiet.lokal!(z, null).klauen).toBeUndefined();
  });
});
