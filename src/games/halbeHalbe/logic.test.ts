import type { BasisAktion } from '../../engine/minispiel';
import { postenAbweichung } from '../../engine/posten';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import type { Modus } from '../../engine/typen';
import { HALBE_HALBE } from '../../engine/scoring';
import { Zufall } from '../../engine/zufall';
import {
  ansicht,
  bildeGruppen,
  halbeHalbe as spiel,
  type HalbeHalbeAktion,
  type HalbeHalbeZustand,
  loseGruppen,
  topf,
  werteGruppe,
} from './logic';

type Aktion = HalbeHalbeAktion | BasisAktion;
const vier = spielerListe(4);
const k4 = kontext(vier);
const neu = (n = 4, modus: Modus = 'einHandy') =>
  spiel.start({ spieler: spielerListe(n), modus }, [], new Zufall(3));
const tu = (z: HalbeHalbeZustand, x: Aktion) => ok(spiel.reduce(z, x, k4));
/** Alle fordern reihum; Betrag pro Spieler aus der Tabelle, sonst 100. */
const allesFordern = (z: HalbeHalbeZustand, betraege: Record<string, number> = {}) => {
  let r: { zustand: HalbeHalbeZustand; chips?: Record<string, number> } = { zustand: z };
  for (let i = 0; i < 20 && r.zustand.schritt === 'fordern'; i += 1) {
    const id = spiel.schritt(r.zustand).offen[0]!;
    r = tu(r.zustand, { typ: 'fordern', spieler: id, betrag: betraege[id] ?? 100 });
  }
  return r;
};

describe('Halbe-halbe: Gruppen', () => {
  it('Paare, bei ungerader Zahl eine Dreiergruppe', () => {
    expect(bildeGruppen(['a', 'b', 'c', 'd'])).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
    expect(bildeGruppen(['a', 'b', 'c', 'd', 'e'])).toEqual([
      ['a', 'b'],
      ['c', 'd', 'e'],
    ]);
    expect(bildeGruppen(['a', 'b', 'c'])).toEqual([['a', 'b', 'c']]);
  });

  it('Topf: 100 pro Kopf', () => {
    expect(topf(['a', 'b'])).toBe(200);
    expect(topf(['a', 'b', 'c'])).toBe(300);
  });

  it('jeder spielt mit, und die zweite Runde hat möglichst neue Partner', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
      const [r1, r2] = loseGruppen(ids, 2, new Zufall(seed));
      expect(r1!.flat().sort()).toEqual(ids);
      expect(r2!.flat().sort()).toEqual(ids);
      const paare = (g: string[][]) => g.map((x) => [...x].sort().join());
      expect(paare(r1!).filter((p) => paare(r2!).includes(p))).toEqual([]);
    }
  });

  it('bei drei Runden spielt jeder in jeder Runde mit', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const ids = ['a', 'b', 'c', 'd', 'e'];
      const runden = loseGruppen(ids, 3, new Zufall(seed));
      expect(runden).toHaveLength(3);
      for (const r of runden) expect(r.flat().sort()).toEqual(ids);
    }
  });
});

describe('Halbe-halbe: Wertung', () => {
  it('passt alles in den Topf, bekommt jeder seine Forderung', () => {
    expect(werteGruppe(['a', 'b'], { a: 80, b: 40 })).toEqual({
      passt: true,
      summe: 120,
      chips: { a: 80, b: 40 },
    });
  });

  it('zu viel gefordert: die ganze Gruppe bekommt nichts', () => {
    expect(werteGruppe(['a', 'b', 'c'], { a: 150, b: 100, c: 90 }).chips).toEqual({
      a: 0,
      b: 0,
      c: 0,
    });
  });
});

describe('Halbe-halbe: Ablauf', () => {
  it('erst verhandeln (45 s), dann verdeckt reihum fordern (30 s)', () => {
    const z = neu();
    expect(spiel.schritt(z)).toMatchObject({ timerMs: 45_000, offen: [] });
    const f = tu(z, { typ: 'verhandelt' }).zustand;
    expect(spiel.schritt(f)).toMatchObject({ geheim: true, timerMs: 30_000 });
    expect(spiel.schritt(f).offen).toHaveLength(1);
    expect(tu(z, { typ: 'zeitAbgelaufen', spieler: '' }).zustand.schritt).toBe('fordern');
  });

  it('lehnt Forderungen über dem Topf oder außerhalb der Zehnerschritte ab', () => {
    const z = tu(neu(), { typ: 'verhandelt' }).zustand;
    const id = spiel.schritt(z).offen[0]!;
    expect(spiel.reduce(z, { typ: 'fordern', spieler: id, betrag: 210 }, k4).ok).toBe(false);
    expect(spiel.reduce(z, { typ: 'fordern', spieler: id, betrag: 55 }, k4).ok).toBe(false);
    expect(spiel.reduce(z, { typ: 'fordern', spieler: id, betrag: -10 }, k4).ok).toBe(false);
  });

  it('Auflösung Gruppe für Gruppe; Beträge erst dann sichtbar', () => {
    let z = tu(neu(), { typ: 'verhandelt' }).zustand;
    const [g1, g2] = z.gruppen[0]!;
    const erste = spiel.schritt(z).offen[0]!;
    z = tu(z, { typ: 'fordern', spieler: erste, betrag: 90 }).zustand;
    expect(JSON.stringify(ansicht(z))).not.toContain('90');
    const r = allesFordern(z, { [g1![1]!]: 30, [g2![0]!]: 150, [g2![1]!]: 60 });
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(r.chips).toEqual({ [g1![0]!]: 90, [g1![1]!]: 30 });
    expect(postenAbweichung(r.chips, spiel.posten!(r.zustand))).toBeNull();
    expect(ansicht(r.zustand).gruppen.map((g) => g.passt)).toEqual([true, false]);
  });

  it('Zeit um beim Fordern: fordert nichts', () => {
    const z = tu(neu(), { typ: 'verhandelt' }).zustand;
    const id = spiel.schritt(z).offen[0]!;
    expect(tu(z, { typ: 'zeitAbgelaufen', spieler: id }).zustand.forderungen[id]).toBe(0);
  });

  it('drei Runden, dann fertig', () => {
    expect(HALBE_HALBE.runden).toBe(3);
    let z = neu();
    expect(ansicht(z).anzahl).toBe(3);
    for (let runde = 0; runde < 3; runde += 1) {
      expect(z).toMatchObject({ runde, schritt: 'verhandeln', forderungen: {} });
      z = allesFordern(tu(z, { typ: 'verhandelt' }).zustand).zustand;
      z = tu(z, { typ: 'weiter' }).zustand;
    }
    expect(spiel.fertig(z)).toBe(true);
  });

  it('wer dreimal fair teilt, bekommt genau 300', () => {
    let z = neu();
    let summe = 0;
    for (let runde = 0; runde < 3; runde += 1) {
      const r = allesFordern(tu(z, { typ: 'verhandelt' }).zustand, {});
      summe += r.chips?.s1 ?? 0;
      z = tu(r.zustand, { typ: 'weiter' }).zustand;
    }
    expect(summe).toBe(300);
  });

  it('höchstens 300 pro Auftritt', () => {
    let z = tu(neu(), { typ: 'verhandelt' }).zustand;
    const id = spiel.schritt(z).offen[0]!;
    z = { ...z, bonus: { [id]: 250 } };
    const partner = z.gruppen[0]!.find((g) => g.includes(id))!.find((x) => x !== id)!;
    const r = allesFordern(z, { [id]: 120, [partner]: 0 });
    expect(r.chips?.[id]).toBe(50);
    expect(spiel.posten!(r.zustand)![id]).toEqual([
      { art: 'forderung', betrag: 120 },
      { art: 'hoechstens', betrag: -70, anzahl: 300 },
    ]);
    expect(postenAbweichung(r.chips, spiel.posten!(r.zustand))).toBeNull();
  });

  it('Lobby: alle fordern gleichzeitig, fremde Forderungen bleiben beim Host', () => {
    let z = tu(neu(4, 'lobby'), { typ: 'verhandelt' }).zustand;
    expect(spiel.schritt(z).offen).toHaveLength(4);
    const [a, b] = spiel.schritt(z).offen as [string, string];
    z = tu(z, { typ: 'fordern', spieler: a, betrag: 110 }).zustand;
    expect(JSON.stringify(spiel.lokal!(z, b))).not.toContain('110');
    expect(JSON.stringify(spiel.lokal!(z, a))).toContain('110');
  });

  it('Lobby: Die öffentliche Sicht sagt, wer noch fordert, ohne Beträge', () => {
    let z = neu(4, 'lobby');
    expect(ansicht(z).offen).toEqual([]);
    z = tu(z, { typ: 'weiter' }).zustand;
    const [a, ...rest] = spiel.schritt(z).offen as [string, ...string[]];
    z = tu(z, { typ: 'fordern', spieler: a, betrag: 110 }).zustand;
    expect(ansicht(z).offen).toEqual(rest);
    expect(JSON.stringify(ansicht(z))).not.toContain('110');
    // Niemand darf die Zeit eines anderen ablaufen lassen, nur die eigene.
    expect(spiel.reduce(z, { typ: 'zeitAbgelaufen', spieler: a }, k4).ok).toBe(false);
    expect(tu(z, { typ: 'zeitAbgelaufen', spieler: rest[0]! }).zustand.forderungen[rest[0]!]).toBe(
      0,
    );
  });
});
