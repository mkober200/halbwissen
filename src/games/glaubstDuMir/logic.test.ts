import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { Behauptung } from './inhalt';
import {
  glaubstDuMir,
  type GlaubstDuMirAktion,
  type GlaubstDuMirZustand,
  waehleBehauptungen,
} from './logic';

const liste = (wahr: boolean[]): Behauptung[] =>
  wahr.map((w, i) => ({
    id: `b${i + 1}`,
    behauptung: `Behauptung ${i + 1}`,
    wahr: w,
    erklaerung: 'Darum.',
  }));
const behauptungen = liste([true, false, true]);
/** Nur Unsinn: Der Sprecher sagt „Es stimmt“ und lügt damit immer. */
const unsinn = liste([false, false, false]);
const spieler = spielerListe(4);
const start = () => glaubstDuMir.start({ spieler, modus: 'einHandy' }, behauptungen, new Zufall(1));
const wette = (s: string, glaube: boolean, einsatz = 0): GlaubstDuMirAktion => ({
  typ: 'wette',
  spieler: s,
  glaube,
  einsatz,
});
const sprecherVon = (z: GlaubstDuMirZustand) => z.runden[z.index]!.sprecher;
const andere = (z: GlaubstDuMirZustand) =>
  spieler.map((s) => s.id).filter((id) => id !== sprecherVon(z));

describe('Glaubst du mir? (DECISIONS.md)', () => {
  it('hat 3 verschiedene Sprecher', () => {
    const z = start();
    expect(new Set(z.runden.map((r) => r.sprecher)).size).toBe(3);
    expect(glaubstDuMir.schritt(z)).toMatchObject({ name: 'sprechen', geheim: true });
  });

  it('zahlt richtige Wetten doppelt und gibt dem Sprecher +100 pro Reingelegtem', () => {
    const z = glaubstDuMir.start({ spieler, modus: 'einHandy' }, unsinn, new Zufall(1));
    const sprecher = sprecherVon(z);
    const [a, b, c] = andere(z) as [string, string, string];
    // Die Behauptung ist Unsinn, der Sprecher sagt „Es stimmt“ und lügt damit.
    const { zustand, chips } = spieleRunde(glaubstDuMir, z, spieler, [
      { typ: 'aussage', spieler: sprecher, stimmt: true },
      wette(a, true, 100),
      wette(b, false, 50),
      wette(c, true, 0),
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    // b liegt richtig und bekommt +50, a verliert 100.
    expect(chips).toEqual({ [a]: -100, [b]: 50, [sprecher]: 200 });
    expect(zustand.ergebnisse[0]?.reingelegt.sort()).toEqual([a, c].sort());
  });

  it('gibt dem Sprecher höchstens 500, mit Posten und Abzug (DECISIONS.md „Sprecher bis 500“)', () => {
    const viele = spielerListe(8);
    const z = glaubstDuMir.start({ spieler: viele, modus: 'einHandy' }, unsinn, new Zufall(1));
    const sprecher = sprecherVon(z);
    const anderen = viele.map((s) => s.id).filter((id) => id !== sprecher);
    // Unsinn, der Sprecher sagt „Es stimmt“, alle 7 glauben ihm: 7 × 100 = 700, gedeckelt auf 500.
    const { zustand, chips } = spieleRunde(glaubstDuMir, z, viele, [
      { typ: 'aussage', spieler: sprecher, stimmt: true },
      ...anderen.map((id) => wette(id, true, 0)),
    ]);
    expect(chips[sprecher]).toBe(500);
    expect(zustand.ergebnisse[0]?.posten?.[sprecher]).toEqual([
      { art: 'reingelegt', betrag: 700, anzahl: 7 },
      { art: 'hoechstens', betrag: -200, anzahl: 500 },
    ]);
  });

  it('lässt den Durchgang wegfallen, wenn der Sprecher nichts wählt (Lars 24.12.2026)', () => {
    const z = start();
    const { zustand, chips } = spieleRunde(glaubstDuMir, z, spieler, [
      { typ: 'zeitAbgelaufen', spieler: sprecherVon(z) },
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(zustand.ergebnisse[0]).toMatchObject({
      sprecher: sprecherVon(z),
      aussage: null,
      wetten: {},
      reingelegt: [],
      chips: {},
    });
    expect(chips ?? {}).toEqual({});
    // Danach geht es mit dem nächsten Sprecher weiter.
    const weiter = spieleRunde(glaubstDuMir, zustand, spieler, [{ typ: 'weiter' }]).zustand;
    expect(weiter).toMatchObject({ schritt: 'sprechen', index: 1 });
  });

  it('zählt Spieler ohne Eingabe nicht als reingelegt', () => {
    const z = start();
    const sprecher = sprecherVon(z);
    const { chips } = spieleRunde(glaubstDuMir, z, spieler, [
      { typ: 'aussage', spieler: sprecher, stimmt: true },
      ...andere(z).map((id) => ({ typ: 'zeitAbgelaufen' as const, spieler: id })),
    ]);
    expect(chips).toEqual({});
  });

  it('lehnt Einsätze ab, die nicht erlaubt sind oder fehlen', () => {
    const z = spieleRunde(glaubstDuMir, start(), spieler, [
      { typ: 'aussage', spieler: sprecherVon(start()), stimmt: true },
    ]).zustand;
    const [a] = andere(z) as [string];
    expect(glaubstDuMir.reduce(z, wette(a, true, 310), { spieler, chips: { [a]: 1000 } })).toEqual({
      ok: false,
      grund: 'einsatz-ungueltig',
    });
    expect(glaubstDuMir.reduce(z, wette(a, true, 100), { spieler, chips: { [a]: 50 } })).toEqual({
      ok: false,
      grund: 'zu-wenig-chips',
    });
    expect(
      glaubstDuMir.reduce(z, wette(sprecherVon(z), true), { spieler, chips: {} }),
    ).toMatchObject({ ok: false });
  });

  it('überspringt die Runde eines entfernten Sprechers', () => {
    const z = start();
    const ohne = glaubstDuMir.spielerEntfernt(z, sprecherVon(z), { spieler, chips: {} });
    expect(ohne.zustand).toMatchObject({ index: 1, schritt: 'sprechen' });
  });

  it('spielt alle Sprecher und endet', () => {
    let z = start();
    for (let i = 0; i < 3; i += 1) {
      z = spieleRunde(glaubstDuMir, z, spieler, [
        { typ: 'aussage', spieler: sprecherVon(z), stimmt: true },
        ...andere(z).map((id) => wette(id, true)),
        { typ: 'weiter' },
      ]).zustand;
    }
    expect(glaubstDuMir.fertig(z)).toBe(true);
  });

  it('hält die Lösung bis zur Auflösung geheim; das Gesagte ist öffentlich', () => {
    let z = start();
    const pruefe = () => {
      const sichtbar = JSON.stringify(glaubstDuMir.oeffentlich(z));
      for (const schluessel of glaubstDuMir.geheimeSchluessel)
        expect(sichtbar).not.toContain(`"${schluessel}"`);
    };
    pruefe();
    expect(glaubstDuMir.privat(z, sprecherVon(z))).toMatchObject({
      loesung: z.runden[0]!.behauptung.wahr,
    });
    expect(glaubstDuMir.privat(z, andere(z)[0]!)).toEqual({});
    z = spieleRunde(glaubstDuMir, z, spieler, [
      { typ: 'aussage', spieler: sprecherVon(z), stimmt: true },
    ]).zustand;
    pruefe();
    expect(glaubstDuMir.oeffentlich(z)).toMatchObject({ gesagt: true });
  });

  it('kennt nur noch „Es stimmt“: „Es stimmt nicht“ wird abgelehnt (Lars 24.12.2026)', () => {
    const z = start();
    expect(
      glaubstDuMir.reduce(
        z,
        { typ: 'aussage', spieler: sprecherVon(z), stimmt: false },
        { spieler, chips: {} },
      ),
    ).toEqual({ ok: false, grund: 'nur-es-stimmt' });
  });

  it('wer einer wahren Behauptung glaubt, liegt richtig; der Sprecher hat nicht gelogen', () => {
    const z = glaubstDuMir.start(
      { spieler, modus: 'einHandy' },
      liste([true, true, true]),
      new Zufall(1),
    );
    const sprecher = sprecherVon(z);
    const [a, b, c] = andere(z) as [string, string, string];
    const { zustand, chips } = spieleRunde(glaubstDuMir, z, spieler, [
      { typ: 'aussage', spieler: sprecher, stimmt: true },
      wette(a, true, 100),
      wette(b, false, 50),
      wette(c, true, 0),
    ]);
    expect(chips).toEqual({ [a]: 100, [b]: -50, [sprecher]: 100 });
    expect(zustand.ergebnisse[0]?.reingelegt).toEqual([b]);
  });

  it('zieht je Sprecher vier Kandidaten und spielt davon einen; nur gespielte gelten als gesehen', () => {
    // Am einen Handy höchstens 4 Sprecher, in der Lobby jeder (Lars 25.12.2026).
    expect(glaubstDuMir.inhaltsbedarf(5, 'einHandy')).toBe(16);
    expect(glaubstDuMir.inhaltsbedarf(3, 'einHandy')).toBe(12);
    expect(glaubstDuMir.inhaltsbedarf(5, 'lobby')).toBe(20);
    const sechs = liste([true, true, true, false, false, false]);
    const z = glaubstDuMir.start({ spieler, modus: 'einHandy' }, sechs, new Zufall(3));
    expect(z.runden).toHaveLength(4);
    const ids = z.runden.map((r) => r.behauptung.id);
    expect(new Set(ids).size).toBe(4);
    expect(glaubstDuMir.gezeigt!(z)).toEqual(ids);
  });

  it('bringt wahre und falsche Behauptungen etwa gleich oft, auch wenn der Vorrat schief ist', () => {
    // Wie bei „Schwer“: etwa drei von vier Kandidaten sind wahr.
    let wahr = 0;
    let alle = 0;
    for (let seed = 1; seed <= 2_000; seed += 1) {
      const zufall = new Zufall(seed);
      const kandidaten = liste(Array.from({ length: 12 }, () => zufall.zahl() < 0.74));
      for (const b of waehleBehauptungen(kandidaten, 3, zufall)) {
        alle += 1;
        if (b.wahr) wahr += 1;
      }
    }
    expect(wahr / alle).toBeGreaterThan(0.45);
    expect(wahr / alle).toBeLessThan(0.58);
  });

  it('nimmt die nächste Behauptung, wenn keine passende mehr da ist, und behält die Reihenfolge', () => {
    const nurWahr = liste([true, true, true]);
    expect(waehleBehauptungen(nurWahr, 2, new Zufall(1)).map((b) => b.id)).toEqual(['b1', 'b2']);
    expect(waehleBehauptungen(nurWahr, 5, new Zufall(1))).toHaveLength(3);
  });
});
