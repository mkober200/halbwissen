import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { Skala } from './inhalt';
import { hinweisChips, wellenlaenge, type WellenlaengeZustand, zeigerChips } from './logic';

const skalen: Skala[] = ['a', 'b', 'c'].map((id) => ({
  id,
  pol_links: 'kalt',
  pol_rechts: 'heiß',
}));
const spieler = spielerListe(4);
const start = (modus: 'einHandy' | 'lobby' = 'einHandy') =>
  wellenlaenge.start({ spieler, modus }, skalen, new Zufall(7));
const geber = (z: WellenlaengeZustand) => z.runden[z.index]!.hinweisgeber;

describe('Wellenlänge (SPEC 6.12)', () => {
  it('gibt nach Abstand 100, 60, 30 oder 0', () => {
    expect([50, 55, 45, 62, 38, 70, 71].map((w) => zeigerChips(w, 50))).toEqual([
      100, 100, 100, 60, 60, 30, 0,
    ]);
    expect(zeigerChips(null, 50)).toBe(0);
  });

  it('gibt dem Hinweisgeber den Durchschnitt der Rater, auf 10 gerundet', () => {
    expect(hinweisChips([100, 60, 0])).toBe(50);
    expect(hinweisChips([100, 30])).toBe(70);
    expect(hinweisChips([])).toBe(0);
  });

  it('legt Ziele zwischen 5 und 95 fest und wechselt den Hinweisgeber', () => {
    for (let seed = 1; seed < 50; seed += 1) {
      const z = wellenlaenge.start({ spieler, modus: 'einHandy' }, skalen, new Zufall(seed));
      for (const r of z.runden) expect(r.ziel >= 5 && r.ziel <= 95).toBe(true);
      expect(new Set(z.runden.map((r) => r.hinweisgeber)).size).toBe(3);
    }
  });

  it('wertet im Ein-Handy-Modus einen gemeinsamen Zeiger für alle Rater', () => {
    const z = start();
    const ziel = z.runden[0]!.ziel;
    const rater = spieler.map((s) => s.id).filter((id) => id !== geber(z));
    const { zustand, chips } = spieleRunde(wellenlaenge, z, spieler, [
      { typ: 'gesehen', spieler: geber(z) },
      { typ: 'zeiger', spieler: rater[0]!, wert: ziel },
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(chips).toEqual({ ...Object.fromEntries(rater.map((id) => [id, 100])), [geber(z)]: 100 });
  });

  it('wertet in der Lobby jeden Zeiger einzeln', () => {
    const z = start('lobby');
    const ziel = z.runden[0]!.ziel;
    const [a, b, c] = spieler.map((s) => s.id).filter((id) => id !== geber(z)) as [
      string,
      string,
      string,
    ];
    const weit = ziel > 50 ? ziel - 30 : ziel + 30;
    const { chips } = spieleRunde(wellenlaenge, z, spieler, [
      { typ: 'gesehen', spieler: geber(z) },
      { typ: 'zeiger', spieler: a, wert: ziel },
      { typ: 'zeiger', spieler: b, wert: weit },
      { typ: 'zeitAbgelaufen', spieler: c },
    ]);
    // Durchschnitt (100 + 0 + 0) / 3 ≈ 33, gerundet 30.
    expect(chips).toEqual({ [a]: 100, [geber(z)]: 30 });
  });

  it('lehnt Zeiger außerhalb von 0 bis 100 ab', () => {
    const z = spieleRunde(wellenlaenge, start(), spieler, [
      { typ: 'gesehen', spieler: geber(start()) },
    ]).zustand;
    const rater = spieler.find((s) => s.id !== geber(z))!.id;
    expect(
      wellenlaenge.reduce(z, { typ: 'zeiger', spieler: rater, wert: 101 }, { spieler, chips: {} }),
    ).toEqual({
      ok: false,
      grund: 'zeiger-ungueltig',
    });
  });

  it('lässt die Skala eines entfernten Hinweisgebers wegfallen', () => {
    const z = start();
    const ohne = wellenlaenge.spielerEntfernt(z, geber(z), { spieler, chips: {} });
    expect(ohne.zustand).toMatchObject({ index: 1, schritt: 'hinweis' });
  });

  it('hält das Ziel geheim, bis aufgelöst wird', () => {
    let z = start();
    const pruefe = () => {
      const sichtbar = JSON.stringify(wellenlaenge.oeffentlich(z));
      for (const schluessel of wellenlaenge.geheimeSchluessel)
        expect(sichtbar).not.toContain(`"${schluessel}"`);
    };
    pruefe();
    expect(wellenlaenge.privat(z, geber(z))).toEqual({ zielwert: z.runden[0]!.ziel });
    const rater = spieler.find((s) => s.id !== geber(z))!.id;
    z = spieleRunde(wellenlaenge, z, spieler, [
      { typ: 'gesehen', spieler: geber(z) },
      { typ: 'zeiger', spieler: rater, wert: 10 },
    ]).zustand;
    pruefe();
    expect(wellenlaenge.oeffentlich(z)).toMatchObject({
      ergebnis: { zielwert: z.runden[0]!.ziel },
    });
  });

  it('spielt alle Skalen und endet', () => {
    let z = start();
    for (let i = 0; i < 3; i += 1) {
      const rater = spieler.find((s) => s.id !== geber(z))!.id;
      z = spieleRunde(wellenlaenge, z, spieler, [
        { typ: 'gesehen', spieler: geber(z) },
        { typ: 'zeiger', spieler: rater, wert: 50 },
        { typ: 'weiter' },
      ]).zustand;
    }
    expect(wellenlaenge.fertig(z)).toBe(true);
  });
});
