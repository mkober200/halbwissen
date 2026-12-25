import { TIMER_MS } from '../../engine/timer';
import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { EntwederOder } from './inhalt';
import {
  kennstDuMich,
  type KennstDuMichAktion,
  type KennstDuMichZustand,
  personenAnzahl,
} from './logic';

const fragen: EntwederOder[] = [1, 2, 3].map((i) => ({
  id: `kdm-${i}`,
  frage: `Frage ${i}: lieber A oder B?`,
  optionen: ['A', 'B'],
}));
const spieler = spielerListe(4);
const start = (n = 4) =>
  kennstDuMich.start({ spieler: spielerListe(n), modus: 'einHandy' }, fragen, new Zufall(2));
const person = (z: KennstDuMichZustand) => z.runden[z.index]!.person;
const andere = (z: KennstDuMichZustand) =>
  z.teilnehmer.filter((id) => id !== person(z)) as [string, string, string];
const waehle = (s: string, wahl: number): KennstDuMichAktion => ({
  typ: 'antwort',
  spieler: s,
  wahl,
});
const tipp = (s: string, wahl: number, einsatz = 0): KennstDuMichAktion => ({
  typ: 'tipp',
  spieler: s,
  wahl,
  einsatz,
});

describe('Kennst du mich? (DECISIONS.md)', () => {
  it('stellt jeden einmal in den Mittelpunkt, am einen Handy höchstens 4 (Lars 25.12.2026)', () => {
    const z = start();
    expect(new Set(z.runden.map((r) => r.person)).size).toBe(z.runden.length);
    expect([3, 4, 6, 9, 12].map((n) => personenAnzahl(n, 'einHandy'))).toEqual([3, 4, 4, 4, 4]);
    expect([3, 5, 12].map((n) => personenAnzahl(n, 'lobby'))).toEqual([3, 5, 12]);
    expect(kennstDuMich.schritt(z)).toEqual({
      name: 'waehlen',
      offen: [person(z)],
      geheim: true,
      timerMs: TIMER_MS.mittelpunkt,
    });
  });

  it('lässt am Stück erst alle einmal dran, bevor jemand zum zweiten Mal kommt', () => {
    const viele: EntwederOder[] = Array.from({ length: 8 }, (_, i) => ({
      id: `kdm-v${i}`,
      frage: `Frage ${i}`,
      optionen: ['A', 'B'],
    }));
    const z = kennstDuMich.start(
      { spieler: spielerListe(6), modus: 'einHandy', serie: 2 },
      viele,
      new Zufall(5),
    );
    const personen = z.runden.map((r) => r.person);
    expect(personen).toHaveLength(8);
    expect(new Set(personen.slice(0, 6)).size).toBe(6);
    for (let i = 1; i < personen.length; i += 1) expect(personen[i]).not.toBe(personen[i - 1]);
    // Lobby: zu zwölft zwölf Personen.
    const zwoelf: EntwederOder[] = Array.from({ length: 12 }, (_, i) => ({
      id: `kdm-z${i}`,
      frage: `Frage ${i}`,
      optionen: ['A', 'B'],
    }));
    const l = kennstDuMich.start(
      { spieler: spielerListe(12), modus: 'lobby' },
      zwoelf,
      new Zufall(1),
    );
    expect(new Set(l.runden.map((r) => r.person)).size).toBe(12);
  });

  it('lässt erst die Person wählen, dann alle anderen geheim tippen', () => {
    const z = start();
    const k = { spieler, chips: {} };
    expect(kennstDuMich.reduce(z, tipp(andere(z)[0], 0), k)).toMatchObject({ ok: false });
    const gewaehlt = spieleRunde(kennstDuMich, z, spieler, [waehle(person(z), 1)]).zustand;
    expect(kennstDuMich.schritt(gewaehlt)).toEqual({
      name: 'tippen',
      offen: andere(z),
      geheim: true,
      timerMs: TIMER_MS.wetten,
    });
    expect(kennstDuMich.reduce(gewaehlt, tipp(person(z), 1), k)).toMatchObject({ ok: false });
  });

  it('zahlt richtige Tipps doppelt und gibt der Person +50 pro richtigem Tipp', () => {
    const z = start();
    const [a, b, c] = andere(z);
    const { zustand, chips } = spieleRunde(kennstDuMich, z, spieler, [
      waehle(person(z), 0),
      tipp(a, 0, 300),
      tipp(b, 0, 50),
      tipp(c, 1, 140),
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(zustand.ergebnisse[0]?.erkannt).toEqual([a, b]);
    // a und b lagen richtig: +300 und +50. c verliert 140.
    expect(chips).toEqual({ [a]: 300, [b]: 50, [c]: -140, [person(z)]: 100 });
  });

  it('gibt der Person höchstens 300, auch wenn mehr richtig tippen', () => {
    const acht = spielerListe(8);
    const z = kennstDuMich.start({ spieler: acht, modus: 'einHandy' }, fragen, new Zufall(2));
    const tippende = z.teilnehmer.filter((id) => id !== person(z));
    const { chips } = spieleRunde(kennstDuMich, z, acht, [
      waehle(person(z), 1),
      ...tippende.map((id) => tipp(id, 1)),
    ]);
    expect(tippende).toHaveLength(7);
    expect(chips).toEqual({ [person(z)]: 300 });
  });

  it('nimmt allen den Einsatz, wenn niemand richtig tippt', () => {
    const z = start();
    const [a, b, c] = andere(z);
    const { chips } = spieleRunde(kennstDuMich, z, spieler, [
      waehle(person(z), 0),
      tipp(a, 1, 100),
      tipp(b, 1, 50),
      tipp(c, 1),
    ]);
    expect(chips).toEqual({ [a]: -100, [b]: -50 });
  });

  it('überspringt die Runde, wenn die Person nicht wählt, und wertet fehlende Tipps als keine Wette', () => {
    const z = start();
    const erste = person(z);
    const weiter = spieleRunde(kennstDuMich, z, spieler, [
      { typ: 'zeitAbgelaufen', spieler: erste },
    ]).zustand;
    expect(weiter.index).toBe(1);
    expect(weiter.schritt).toBe('waehlen');
    const [a, b, c] = andere(weiter);
    const { zustand, chips } = spieleRunde(kennstDuMich, weiter, spieler, [
      waehle(person(weiter), 1),
      tipp(a, 1, 100),
      tipp(b, 0, 100),
      { typ: 'zeitAbgelaufen', spieler: c },
    ]);
    expect(zustand.ergebnisse[0]?.tipps[c]).toBeNull();
    expect(chips).toEqual({ [a]: 100, [b]: -100, [person(weiter)]: 50 });
  });

  it('lehnt ungültige Antworten und Einsätze ab', () => {
    const z = start();
    const k = { spieler, chips: { [andere(z)[0]]: 100 } };
    expect(kennstDuMich.reduce(z, waehle(person(z), 2), k)).toEqual({
      ok: false,
      grund: 'wahl-ungueltig',
    });
    const gewaehlt = spieleRunde(kennstDuMich, z, spieler, [waehle(person(z), 0)]).zustand;
    const a = andere(z)[0];
    expect(kennstDuMich.reduce(gewaehlt, tipp(a, 2), k)).toEqual({
      ok: false,
      grund: 'wahl-ungueltig',
    });
    expect(kennstDuMich.reduce(gewaehlt, tipp(a, 0, 310), k)).toEqual({
      ok: false,
      grund: 'einsatz-ungueltig',
    });
    expect(kennstDuMich.reduce(gewaehlt, tipp(a, 0, 150), k)).toEqual({
      ok: false,
      grund: 'zu-wenig-chips',
    });
  });

  it('hält die Wahl und die Tipps bis zur Auflösung geheim', () => {
    const z = start();
    const [a] = andere(z);
    const gewaehlt = spieleRunde(kennstDuMich, z, spieler, [
      waehle(person(z), 1),
      tipp(a, 0, 50),
    ]).zustand;
    const text = JSON.stringify(kennstDuMich.oeffentlich(gewaehlt));
    for (const schluessel of kennstDuMich.geheimeSchluessel) {
      expect(text).not.toContain(`"${schluessel}"`);
    }
    expect(kennstDuMich.oeffentlich(gewaehlt)).toMatchObject({
      frage: { text: fragen[0]!.frage, optionen: ['A', 'B'] },
    });
    expect(kennstDuMich.privat(gewaehlt, person(z))).toEqual({ eigeneWahl: 1 });
    expect(kennstDuMich.privat(gewaehlt, a)).toEqual({ eigenerTipp: { wahl: 0, einsatz: 50 } });
  });

  it('überspringt eine entfernte Person und löst auf, wenn der letzte Tipper geht', () => {
    const z = start();
    const ohnePerson = kennstDuMich.spielerEntfernt(z, person(z), { spieler, chips: {} });
    expect(ohnePerson.zustand.index).toBe(1);
    const [a, b, c] = andere(z);
    const fastFertig = spieleRunde(kennstDuMich, z, spieler, [
      waehle(person(z), 0),
      tipp(a, 0, 100),
      tipp(b, 1, 100),
    ]).zustand;
    const ohneC = kennstDuMich.spielerEntfernt(fastFertig, c, { spieler, chips: {} });
    expect(ohneC.zustand.schritt).toBe('aufloesung');
    expect(ohneC.chips).toEqual({ [a]: 100, [b]: -100, [person(z)]: 50 });
  });

  it('spielt alle Personen und endet; zählt Treffer für die Awards', () => {
    let z = start();
    for (let i = 0; i < 3; i += 1) {
      z = spieleRunde(kennstDuMich, z, spieler, [
        waehle(person(z), 0),
        ...andere(z).map((id) => tipp(id, 0)),
        { typ: 'weiter' },
      ]).zustand;
    }
    expect(kennstDuMich.fertig(z)).toBe(true);
    const statistik = kennstDuMich.statistik(z);
    const personen = start().runden.map((r) => r.person);
    for (const id of personen) expect(statistik[id]?.erkannt).toBe(3);
  });
});
