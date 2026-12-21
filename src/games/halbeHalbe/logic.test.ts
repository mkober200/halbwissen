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
  type Wahl,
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
/** Alle wählen reihum; Wahl pro Spieler aus der Tabelle, sonst Teilen. */
const allesWaehlen = (z: HalbeHalbeZustand, wahlen: Record<string, Wahl> = {}) => {
  let r: { zustand: HalbeHalbeZustand; chips?: Record<string, number> } = { zustand: z };
  for (let i = 0; i < 20 && r.zustand.schritt === 'waehlen'; i += 1) {
    const id = spiel.schritt(r.zustand).offen[0]!;
    r = tu(r.zustand, { typ: 'waehlen', spieler: id, wahl: wahlen[id] ?? 'teilen' });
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

describe('Halbe-halbe: Wertung (Teilen oder Nehmen)', () => {
  it('Paar: beide teilen, jeder bekommt 100', () => {
    expect(werteGruppe(['a', 'b'], { a: 'teilen', b: 'teilen' })).toEqual({
      ausgang: 'geteilt',
      nehmer: [],
      chips: { a: 100, b: 100 },
    });
  });

  it('Paar: einer nimmt, er bekommt den ganzen Topf (200), der andere nichts', () => {
    expect(werteGruppe(['a', 'b'], { a: 'teilen', b: 'nehmen' })).toEqual({
      ausgang: 'genommen',
      nehmer: ['b'],
      chips: { a: 0, b: 200 },
    });
  });

  it('Paar: beide nehmen, keiner bekommt etwas', () => {
    expect(werteGruppe(['a', 'b'], { a: 'nehmen', b: 'nehmen' })).toEqual({
      ausgang: 'leer',
      nehmer: ['a', 'b'],
      chips: { a: 0, b: 0 },
    });
  });

  it('Dreiergruppe: alle teilen je 100, genau einer nimmt 300, zwei nehmen nichts', () => {
    const g = ['a', 'b', 'c'];
    expect(werteGruppe(g, { a: 'teilen', b: 'teilen', c: 'teilen' }).chips).toEqual({
      a: 100,
      b: 100,
      c: 100,
    });
    expect(werteGruppe(g, { a: 'teilen', b: 'teilen', c: 'nehmen' }).chips).toEqual({
      a: 0,
      b: 0,
      c: 300,
    });
    expect(werteGruppe(g, { a: 'nehmen', b: 'teilen', c: 'nehmen' })).toMatchObject({
      ausgang: 'leer',
      chips: { a: 0, b: 0, c: 0 },
    });
    expect(werteGruppe(g, { a: 'nehmen', b: 'nehmen', c: 'nehmen' }).ausgang).toBe('leer');
  });
});

describe('Halbe-halbe: Ablauf', () => {
  it('erst verhandeln (45 s), dann verdeckt reihum wählen (30 s)', () => {
    const z = neu();
    expect(spiel.schritt(z)).toMatchObject({ timerMs: 45_000, offen: [] });
    const f = tu(z, { typ: 'verhandelt' }).zustand;
    expect(f.schritt).toBe('waehlen');
    expect(spiel.schritt(f)).toMatchObject({ geheim: true, timerMs: 30_000 });
    expect(spiel.schritt(f).offen).toHaveLength(1);
    expect(tu(z, { typ: 'zeitAbgelaufen', spieler: '' }).zustand.schritt).toBe('waehlen');
  });

  it('lehnt unbekannte Wahl, falschen Schritt und fremden Zug ab', () => {
    const z = tu(neu(), { typ: 'verhandelt' }).zustand;
    const [id, anderer] = [
      spiel.schritt(z).offen[0]!,
      z.teilnehmer.find((x) => x !== spiel.schritt(z).offen[0])!,
    ];
    const kaputt = { typ: 'waehlen', spieler: id, wahl: 'alles' } as unknown as Aktion;
    expect(spiel.reduce(z, kaputt, k4).ok).toBe(false);
    expect(spiel.reduce(z, { typ: 'waehlen', spieler: anderer, wahl: 'teilen' }, k4).ok).toBe(
      false,
    );
    expect(spiel.reduce(neu(), { typ: 'waehlen', spieler: id, wahl: 'teilen' }, k4).ok).toBe(false);
  });

  it('Auflösung Gruppe für Gruppe; Karten erst dann sichtbar', () => {
    let z = tu(neu(), { typ: 'verhandelt' }).zustand;
    const [g1, g2] = z.gruppen[0]!;
    const erste = spiel.schritt(z).offen[0]!;
    z = tu(z, { typ: 'waehlen', spieler: erste, wahl: 'nehmen' }).zustand;
    expect(JSON.stringify(ansicht(z))).not.toContain('nehmen');
    const r = allesWaehlen(z, { [g2![0]!]: 'nehmen', [g2![1]!]: 'nehmen' });
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(erste).toBe(g1![0]);
    expect(r.chips).toEqual({ [g1![0]!]: 200 });
    expect(postenAbweichung(r.chips, spiel.posten!(r.zustand))).toBeNull();
    expect(spiel.posten!(r.zustand)).toEqual({ [g1![0]!]: [{ art: 'genommen', betrag: 200 }] });
    const a = ansicht(r.zustand);
    expect(a.gruppen.map((g) => g.ausgang)).toEqual(['genommen', 'leer']);
    expect(a.karten[g1![1]!]).toBe('teilen');
  });

  it('Zeit um beim Wählen: teilt', () => {
    const z = tu(neu(), { typ: 'verhandelt' }).zustand;
    const id = spiel.schritt(z).offen[0]!;
    expect(tu(z, { typ: 'zeitAbgelaufen', spieler: id }).zustand.wahlen[id]).toBe('teilen');
  });

  it('drei Runden, dann fertig', () => {
    expect(HALBE_HALBE.runden).toBe(3);
    let z = neu();
    expect(ansicht(z).anzahl).toBe(3);
    for (let runde = 0; runde < 3; runde += 1) {
      expect(z).toMatchObject({ runde, schritt: 'verhandeln', wahlen: {} });
      z = allesWaehlen(tu(z, { typ: 'verhandelt' }).zustand).zustand;
      z = tu(z, { typ: 'weiter' }).zustand;
    }
    expect(spiel.fertig(z)).toBe(true);
  });

  it('wer dreimal teilt, bekommt 300', () => {
    let z = neu();
    let summe = 0;
    for (let runde = 0; runde < 3; runde += 1) {
      const r = allesWaehlen(tu(z, { typ: 'verhandelt' }).zustand);
      summe += r.chips?.s1 ?? 0;
      expect(spiel.posten!(r.zustand)!.s1).toEqual([{ art: 'geteilt', betrag: 100 }]);
      z = tu(r.zustand, { typ: 'weiter' }).zustand;
    }
    expect(summe).toBe(300);
  });

  it('keine Obergrenze: nach zweimal Teilen bringt Nehmen in Runde 3 den ganzen Topf', () => {
    // Lars' Meldung 21.12.: Nach 200 aus zwei Runden wurden aus 110 nur 100 (alte Grenze 300).
    let z = neu();
    for (let runde = 0; runde < 2; runde += 1) {
      z = tu(allesWaehlen(tu(z, { typ: 'verhandelt' }).zustand).zustand, { typ: 'weiter' }).zustand;
    }
    const r = allesWaehlen(tu(z, { typ: 'verhandelt' }).zustand, { s1: 'nehmen' });
    expect(r.chips?.s1).toBe(200);
    expect(postenAbweichung(r.chips, spiel.posten!(r.zustand))).toBeNull();
  });

  it('Spieler geht beim Wählen: die Übrigen werden ohne ihn aufgelöst', () => {
    let z = tu(neu(), { typ: 'verhandelt' }).zustand;
    const reihe = z.gruppen[0]!.flat();
    for (const id of reihe.slice(0, 3))
      z = tu(z, { typ: 'waehlen', spieler: id, wahl: 'teilen' }).zustand;
    const r = spiel.spielerEntfernt!(z, reihe[3]!, k4);
    expect(r.zustand.schritt).toBe('aufloesung');
    // Der Partner des Gegangenen teilt allein: Er bekommt seinen Anteil.
    expect(r.chips?.[reihe[2]!]).toBe(100);
  });

  it('Lobby: alle wählen gleichzeitig, fremde Karten bleiben beim Host', () => {
    let z = tu(neu(4, 'lobby'), { typ: 'verhandelt' }).zustand;
    expect(spiel.schritt(z).offen).toHaveLength(4);
    const [a, b] = spiel.schritt(z).offen as [string, string];
    z = tu(z, { typ: 'waehlen', spieler: a, wahl: 'nehmen' }).zustand;
    expect(JSON.stringify(spiel.lokal!(z, b))).not.toContain('nehmen');
    expect(JSON.stringify(spiel.lokal!(z, null))).not.toContain('nehmen');
    expect(spiel.lokal!(z, a).wahlen[a]).toBe('nehmen');
    expect(spiel.privat!(z, a)).toEqual({ meineWahl: 'nehmen' });
  });

  it('Lobby: Die öffentliche Sicht sagt, wer noch wählt, ohne Karten', () => {
    let z = neu(4, 'lobby');
    expect(ansicht(z).offen).toEqual([]);
    z = tu(z, { typ: 'weiter' }).zustand;
    const [a, ...rest] = spiel.schritt(z).offen as [string, ...string[]];
    z = tu(z, { typ: 'waehlen', spieler: a, wahl: 'nehmen' }).zustand;
    expect(ansicht(z).offen).toEqual(rest);
    expect(JSON.stringify(ansicht(z))).not.toContain('nehmen');
    // Niemand darf die Zeit eines anderen ablaufen lassen, nur die eigene.
    expect(spiel.reduce(z, { typ: 'zeitAbgelaufen', spieler: a }, k4).ok).toBe(false);
    expect(tu(z, { typ: 'zeitAbgelaufen', spieler: rest[0]! }).zustand.wahlen[rest[0]!]).toBe(
      'teilen',
    );
  });
});
