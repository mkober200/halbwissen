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
  anteileDerGruppe,
  gleichVerteilt,
  pruefeAufteilung,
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

/** Alle Gruppen lassen die Aufteilungs-Zeit ablaufen: gleich verteilt, dann wird gewählt. */
const gleich = (z: HalbeHalbeZustand) => {
  for (let i = 0; i < 20 && z.schritt === 'aufteilen'; i += 1) {
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: spiel.schritt(z).offen[0]! }).zustand;
  }
  return z;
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
  it('erst verhandeln (60 s), dann aufteilen (40 s, offen), dann verdeckt reihum wählen (40 s)', () => {
    const z = neu();
    expect(spiel.schritt(z)).toMatchObject({ timerMs: 60_000, offen: [] });
    const a = tu(z, { typ: 'verhandelt' }).zustand;
    expect(a.schritt).toBe('aufteilen');
    expect(spiel.schritt(a)).toMatchObject({ geheim: false, timerMs: 40_000 });
    expect(spiel.schritt(a).offen).toHaveLength(1);
    expect(tu(z, { typ: 'zeitAbgelaufen', spieler: '' }).zustand.schritt).toBe('aufteilen');
    const f = gleich(a);
    expect(f.schritt).toBe('waehlen');
    expect(spiel.schritt(f)).toMatchObject({ geheim: true, timerMs: 40_000 });
    expect(spiel.schritt(f).offen).toHaveLength(1);
  });

  it('lehnt unbekannte Wahl, falschen Schritt und fremden Zug ab', () => {
    const z = gleich(tu(neu(), { typ: 'verhandelt' }).zustand);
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
    let z = gleich(tu(neu(), { typ: 'verhandelt' }).zustand);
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

  it('Zeit um beim Wählen: keine Karte, bekommt nichts; die anderen teilen wie abgesprochen', () => {
    let z = gleich(tu(neu(), { typ: 'verhandelt' }).zustand);
    const stumm = spiel.schritt(z).offen[0];
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: stumm! }).zustand;
    expect(z.wahlen[stumm!]).toBe('teilen');
    let r = { zustand: z } as ReturnType<typeof tu>;
    while (r.zustand.schritt === 'waehlen') {
      const id = spiel.schritt(r.zustand).offen[0]!;
      r = tu(r.zustand, { typ: 'waehlen', spieler: id, wahl: 'teilen' });
    }
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(r.chips?.[stumm!]).toBeUndefined();
    const partner = ansicht(r.zustand).gruppen.find((g) => g.spieler.includes(stumm!))!;
    const anderer = partner.spieler.find((id) => id !== stumm)!;
    expect(r.chips?.[anderer]).toBe(100);
    expect(ansicht(r.zustand).keineKarte).toEqual([stumm]);
    // Nächste Runde: wieder alle mit Karte.
    expect(tu(r.zustand, { typ: 'weiter' }).zustand.ohneKarte).toEqual([]);
  });

  it('zwei Runden, dann fertig', () => {
    expect(HALBE_HALBE.runden).toBe(2);
    let z = neu();
    expect(ansicht(z).anzahl).toBe(2);
    for (let runde = 0; runde < 2; runde += 1) {
      expect(z).toMatchObject({ runde, schritt: 'verhandeln', wahlen: {} });
      z = allesWaehlen(gleich(tu(z, { typ: 'verhandelt' }).zustand)).zustand;
      z = tu(z, { typ: 'weiter' }).zustand;
    }
    expect(spiel.fertig(z)).toBe(true);
  });

  it('fällt in Runde 1 jemand aus, wird Runde 2 neu eingeteilt (Vorschlag 5)', () => {
    // Zu fünft: ein Paar und eine Dreiergruppe. Geht einer, bleiben vier: zwei Paare.
    let z = neu(5);
    const zweite = z.gruppen[1]!;
    const geht = zweite.find((g) => g.length === 2)![0]!;
    z = allesWaehlen(gleich(tu(z, { typ: 'verhandelt' }).zustand)).zustand;
    z = spiel.spielerEntfernt!(z, geht, kontext(spielerListe(5))).zustand;
    z = tu(z, { typ: 'weiter' }).zustand;
    expect(z.runde).toBe(1);
    expect(z.gruppen[1]!.map((g) => g.length)).toEqual([2, 2]);
    expect(z.gruppen[1]!.flat().sort()).toEqual(z.teilnehmer.slice().sort());
    expect(ansicht(z).gruppen.every((g) => g.spieler.length === 2)).toBe(true);
  });

  it('ohne Ausfall bleibt die ausgeloste Einteilung', () => {
    let z = neu(5);
    const zweite = z.gruppen[1];
    z = allesWaehlen(gleich(tu(z, { typ: 'verhandelt' }).zustand)).zustand;
    z = tu(z, { typ: 'weiter' }).zustand;
    expect(z.gruppen[1]).toBe(zweite);
  });

  it('wer zweimal teilt, bekommt 200', () => {
    let z = neu();
    let summe = 0;
    for (let runde = 0; runde < 2; runde += 1) {
      const r = allesWaehlen(gleich(tu(z, { typ: 'verhandelt' }).zustand));
      summe += r.chips?.s1 ?? 0;
      expect(spiel.posten!(r.zustand)!.s1).toEqual([{ art: 'geteilt', betrag: 100 }]);
      z = tu(r.zustand, { typ: 'weiter' }).zustand;
    }
    expect(summe).toBe(200);
  });

  it('keine Obergrenze: nach einmal Teilen bringt Nehmen in Runde 2 den ganzen Topf', () => {
    // Lars' Meldung 21.12.: Nach 200 aus zwei Runden wurden aus 110 nur 100 (alte Grenze 300).
    let z = neu();
    for (let runde = 0; runde < 1; runde += 1) {
      z = tu(allesWaehlen(gleich(tu(z, { typ: 'verhandelt' }).zustand)).zustand, {
        typ: 'weiter',
      }).zustand;
    }
    const r = allesWaehlen(gleich(tu(z, { typ: 'verhandelt' }).zustand), { s1: 'nehmen' });
    expect(r.chips?.s1).toBe(200);
    expect(postenAbweichung(r.chips, spiel.posten!(r.zustand))).toBeNull();
  });

  it('Spieler geht beim Wählen: die Übrigen werden ohne ihn aufgelöst', () => {
    let z = gleich(tu(neu(), { typ: 'verhandelt' }).zustand);
    const reihe = z.gruppen[0]!.flat();
    for (const id of reihe.slice(0, 3))
      z = tu(z, { typ: 'waehlen', spieler: id, wahl: 'teilen' }).zustand;
    const r = spiel.spielerEntfernt!(z, reihe[3]!, k4);
    expect(r.zustand.schritt).toBe('aufloesung');
    // Der Partner des Gegangenen teilt allein: Er bekommt seinen Anteil.
    expect(r.chips?.[reihe[2]!]).toBe(100);
  });

  it('Lobby: alle wählen gleichzeitig, fremde Karten bleiben beim Host', () => {
    let z = gleich(tu(neu(4, 'lobby'), { typ: 'verhandelt' }).zustand);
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
    z = gleich(tu(z, { typ: 'weiter' }).zustand);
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

describe('Halbe-halbe: Aufteilung aushandeln', () => {
  const g = ['a', 'b'];
  const g3 = ['a', 'b', 'c'];

  it('Paar teilt wie abgesprochen: 90 und 110', () => {
    expect(werteGruppe(g, { a: 'teilen', b: 'teilen' }, { a: 90, b: 110 }).chips).toEqual({
      a: 90,
      b: 110,
    });
  });

  it('nimmt einer, bekommt er trotz Absprache den ganzen Topf', () => {
    expect(werteGruppe(g, { a: 'teilen', b: 'nehmen' }, { a: 90, b: 110 }).chips).toEqual({
      a: 0,
      b: 200,
    });
    expect(werteGruppe(g, { a: 'nehmen', b: 'nehmen' }, { a: 90, b: 110 }).ausgang).toBe('leer');
  });

  it('Dreiergruppe teilt 300 wie abgesprochen', () => {
    const w = { a: 'teilen', b: 'teilen', c: 'teilen' } as const;
    expect(werteGruppe(g3, w, { a: 50, b: 100, c: 150 }).chips).toEqual({ a: 50, b: 100, c: 150 });
  });

  it('ohne oder mit ungültiger Aufteilung wird gleich geteilt', () => {
    const w = { a: 'teilen', b: 'teilen' } as const;
    expect(werteGruppe(g, w).chips).toEqual({ a: 100, b: 100 });
    expect(werteGruppe(g, w, { a: 90, b: 90 }).chips).toEqual({ a: 100, b: 100 });
    expect(anteileDerGruppe(g, { a: 0, b: 200 })).toEqual({ a: 0, b: 200 });
  });

  it('prüft die Aufteilung: Mitglieder, Zehnerschritte, Summe gleich Topf', () => {
    expect(pruefeAufteilung(g, { a: 90, b: 110 })).toBeNull();
    expect(pruefeAufteilung(g, { a: 95, b: 105 })).toBe('aufteilung-ungueltig');
    expect(pruefeAufteilung(g, { a: -10, b: 210 })).toBe('aufteilung-ungueltig');
    expect(pruefeAufteilung(g, { a: 90, b: 100 })).toBe('aufteilung-summe');
    expect(pruefeAufteilung(g, { a: 90, c: 110 })).toBe('aufteilung-falsche-gruppe');
    expect(pruefeAufteilung(g, { a: 90, b: 110, c: 0 })).toBe('aufteilung-falsche-gruppe');
  });

  it('am einen Handy Gruppe für Gruppe; die Aufteilung zählt in der Auflösung', () => {
    let z = tu(neu(), { typ: 'verhandelt' }).zustand;
    const [g1, g2] = z.gruppen[0] as [string[], string[]];
    expect(spiel.schritt(z).offen).toEqual([g1[0]]);
    // Ungültig: falsche Summe, fremde Gruppe, nicht dran.
    expect(
      spiel.reduce(
        z,
        { typ: 'aufteilen', spieler: g1[0]!, anteile: { [g1[0]!]: 90, [g1[1]!]: 90 } },
        k4,
      ).ok,
    ).toBe(false);
    expect(
      spiel.reduce(
        z,
        { typ: 'aufteilen', spieler: g2[0]!, anteile: { [g2[0]!]: 90, [g2[1]!]: 110 } },
        k4,
      ).ok,
    ).toBe(false);
    z = tu(z, {
      typ: 'aufteilen',
      spieler: g1[0]!,
      anteile: { [g1[0]!]: 90, [g1[1]!]: 110 },
    }).zustand;
    // Der andere segnet ab (Lars 25.12.2026).
    expect(spiel.schritt(z).offen).toEqual([g1[1]]);
    z = tu(z, { typ: 'absegnen', spieler: g1[1]!, ok: true }).zustand;
    expect(z.schritt).toBe('aufteilen');
    expect(spiel.schritt(z).offen).toEqual([g2[0]]);
    expect(ansicht(z).gruppen[0]).toMatchObject({
      festgelegt: true,
      anteile: { [g1[0]!]: 90, [g1[1]!]: 110 },
    });
    // Zweite Gruppe stellt nichts ein: gleich.
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: g2[0]! }).zustand;
    expect(z.schritt).toBe('waehlen');
    const r = allesWaehlen(z);
    expect(r.chips).toEqual({ [g1[0]!]: 90, [g1[1]!]: 110, [g2[0]!]: 100, [g2[1]!]: 100 });
    expect(postenAbweichung(r.chips, spiel.posten!(r.zustand))).toBeNull();
    // Nächste Runde beginnt ohne Aufteilung.
    const weiter = tu(r.zustand, { typ: 'weiter' }).zustand;
    expect(weiter).toMatchObject({ schritt: 'verhandeln', anteile: {}, festgelegt: [] });
  });

  it('wer 0 ausgehandelt hat und teilt, bekommt nichts', () => {
    let z = tu(neu(), { typ: 'verhandelt' }).zustand;
    const [g1] = z.gruppen[0] as [string[]];
    z = tu(z, {
      typ: 'aufteilen',
      spieler: g1[0]!,
      anteile: { [g1[0]!]: 0, [g1[1]!]: 200 },
    }).zustand;
    z = tu(z, { typ: 'absegnen', spieler: g1[1]!, ok: true }).zustand;
    const r = allesWaehlen(gleich(z));
    expect(r.chips?.[g1[0]!]).toBeUndefined();
    expect(r.chips?.[g1[1]!]).toBe(200);
  });

  it('Lobby: alle Gruppen gleichzeitig, je einer stellt ein, der andere segnet ab', () => {
    let z = tu(neu(4, 'lobby'), { typ: 'weiter' }).zustand;
    expect(z.schritt).toBe('aufteilen');
    const [g1, g2] = z.gruppen[0] as [string[], string[]];
    expect([...spiel.schritt(z).offen].sort()).toEqual([g1[0]!, g2[0]!].sort());
    // Nur der Einsteller darf einstellen, der andere noch nicht absegnen.
    expect(
      spiel.reduce(
        z,
        { typ: 'aufteilen', spieler: g1[1]!, anteile: { [g1[0]!]: 120, [g1[1]!]: 80 } },
        k4,
      ).ok,
    ).toBe(false);
    expect(spiel.reduce(z, { typ: 'absegnen', spieler: g1[1]!, ok: true }, k4).ok).toBe(false);
    const vorher = spiel.zug!(z, g1[0]!)!.name;
    const andereGruppe = spiel.zug!(z, g2[0]!)!.name;
    z = tu(z, {
      typ: 'aufteilen',
      spieler: g1[0]!,
      anteile: { [g1[0]!]: 120, [g1[1]!]: 80 },
    }).zustand;
    // Frische Uhr für den, der absegnet; die andere Gruppe behält ihre Uhr (Lobby-Test A17).
    expect(spiel.zug!(z, g1[1]!)!.name).not.toBe(vorher);
    expect(spiel.zug!(z, g2[0]!)!.name).toBe(andereGruppe);
    expect([...spiel.schritt(z).offen].sort()).toEqual([g1[1]!, g2[0]!].sort());
    // Die Aufteilung ist für alle sichtbar, auch in der Sicht eines anderen Handys.
    expect(spiel.lokal!(z, g2[0]!).anteile).toMatchObject({ [g1[0]!]: 120, [g1[1]!]: 80 });
    expect(ansicht(spiel.lokal!(z, g1[1]!) as HalbeHalbeZustand).gruppen).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ einsteller: g1[0], vorgeschlagen: true, festgelegt: false }),
      ]),
    );
    z = tu(z, { typ: 'absegnen', spieler: g1[1]!, ok: true }).zustand;
    expect(spiel.schritt(z).offen).toEqual([g2[0]]);
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: g2[0]! }).zustand;
    expect(z.schritt).toBe('waehlen');
    expect(ansicht(z).gruppen.find((g) => g.spieler.includes(g1[0]!))?.anteile).toEqual({
      [g1[0]!]: 120,
      [g1[1]!]: 80,
    });
  });

  it('„Ändern“ schickt die Aufteilung zurück an den Einsteller; ohne Absegnen wird gleich geteilt', () => {
    let z = tu(neu(), { typ: 'verhandelt' }).zustand;
    const [g1] = z.gruppen[0] as [string[]];
    z = tu(z, {
      typ: 'aufteilen',
      spieler: g1[0]!,
      anteile: { [g1[0]!]: 150, [g1[1]!]: 50 },
    }).zustand;
    z = tu(z, { typ: 'absegnen', spieler: g1[1]!, ok: false }).zustand;
    expect(spiel.schritt(z).offen).toEqual([g1[0]]);
    // Die alten Werte bleiben als Ausgangspunkt stehen, festgelegt ist nichts.
    expect(ansicht(z).gruppen[0]).toMatchObject({
      festgelegt: false,
      vorgeschlagen: false,
      anteile: { [g1[0]!]: 150, [g1[1]!]: 50 },
    });
    z = tu(z, {
      typ: 'aufteilen',
      spieler: g1[0]!,
      anteile: { [g1[0]!]: 110, [g1[1]!]: 90 },
    }).zustand;
    // Zeit um beim Absegnen: keine Einigung, gleich verteilt.
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: g1[1]! }).zustand;
    expect(ansicht(z).gruppen[0]).toMatchObject({
      festgelegt: true,
      anteile: { [g1[0]!]: 100, [g1[1]!]: 100 },
    });
  });

  it('Dreiergruppe: beide anderen müssen absegnen', () => {
    let z = tu(neu(3), { typ: 'verhandelt' }).zustand;
    const [g] = z.gruppen[0] as [string[]];
    z = tu(z, {
      typ: 'aufteilen',
      spieler: g[0]!,
      anteile: { [g[0]!]: 100, [g[1]!]: 100, [g[2]!]: 100 },
    }).zustand;
    expect(spiel.schritt(z).offen).toEqual([g[1]]);
    z = tu(z, { typ: 'absegnen', spieler: g[1]!, ok: true }).zustand;
    expect(spiel.schritt(z).offen).toEqual([g[2]]);
    z = tu(z, { typ: 'absegnen', spieler: g[2]!, ok: true }).zustand;
    expect(z.schritt).toBe('waehlen');
  });

  it('geht der Einsteller, stellt der Nächste der Gruppe ein', () => {
    let z = tu(neu(5, 'lobby'), { typ: 'weiter' }).zustand;
    const g = (z.gruppen[0] as string[][]).find((x) => x.length === 3)!;
    z = tu(z, {
      typ: 'aufteilen',
      spieler: g[0]!,
      anteile: { [g[0]!]: 150, [g[1]!]: 50, [g[2]!]: 100 },
    }).zustand;
    z = spiel.spielerEntfernt!(z, g[0]!, k4).zustand;
    expect(spiel.schritt(z).offen).toContain(g[1]);
    expect(ansicht(z).gruppen.find((x) => x.spieler.includes(g[1]!))?.einsteller).toBe(g[1]);
  });

  it('wer allein in der Gruppe bleibt, muss nichts tun und bekommt seinen Teil (Lobby-Test A16)', () => {
    let z = tu(neu(6, 'lobby'), { typ: 'weiter' }).zustand;
    const [g1, g2, g3] = z.gruppen[0] as [string[], string[], string[]];
    z = spiel.spielerEntfernt!(z, g1[0]!, k4).zustand;
    // Der Partner ist allein: nicht mehr dran, weder beim Einstellen noch beim Wählen.
    expect(spiel.schritt(z).offen).not.toContain(g1[1]);
    expect(ansicht(z).gruppen.find((x) => x.spieler.includes(g1[1]!))).toMatchObject({
      allein: true,
      topf: 100,
    });
    for (const g of [g2, g3]) {
      z = tu(z, { typ: 'aufteilen', spieler: g[0]!, anteile: gleichVerteilt(g) }).zustand;
      z = tu(z, { typ: 'absegnen', spieler: g[1]!, ok: true }).zustand;
    }
    expect(z.schritt).toBe('waehlen');
    expect(spiel.schritt(z).offen).not.toContain(g1[1]);
    let r: { zustand: HalbeHalbeZustand; chips?: Record<string, number> } = { zustand: z };
    for (const id of [...g2, ...g3])
      r = tu(r.zustand, { typ: 'waehlen', spieler: id, wahl: 'teilen' });
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(r.chips?.[g1[1]!]).toBe(100);
  });

  it('Lobby: läuft bei zwei Gruppen gleichzeitig die Zeit ab, teilen beide gleich (Lobby-Test A17)', () => {
    let z = tu(neu(4, 'lobby'), { typ: 'weiter' }).zustand;
    const [g1, g2] = z.gruppen[0] as [string[], string[]];
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: g1[0]! }).zustand;
    // Die zweite Gruppe behält ihre Uhr und läuft genauso ab.
    expect(spiel.zug!(z, g2[0]!)!.name).toBe(`aufteilen-0-1-0`);
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: g2[0]! }).zustand;
    expect(z.schritt).toBe('waehlen');
    expect(ansicht(z).gruppen.every((g) => g.zeitUm)).toBe(true);
  });

  it('Spieler geht beim Aufteilen: Rest der Gruppe teilt gleich, das Spiel geht weiter', () => {
    let z = tu(neu(), { typ: 'verhandelt' }).zustand;
    const [g1, g2] = z.gruppen[0] as [string[], string[]];
    z = tu(z, {
      typ: 'aufteilen',
      spieler: g1[0]!,
      anteile: { [g1[0]!]: 50, [g1[1]!]: 150 },
    }).zustand;
    // Aus der ersten Gruppe geht einer: Die Absprache passt nicht mehr zum Topf.
    const r = spiel.spielerEntfernt!(z, g1[1]!, k4);
    expect(ansicht(r.zustand).gruppen[0]!.anteile).toEqual({ [g1[0]!]: 100 });
    // Geht auch aus der zweiten Gruppe einer, ist jeder allein: Niemand muss mehr etwas tun, jeder
    // bekommt seinen Teil.
    const ende = spiel.spielerEntfernt!(r.zustand, g2[0]!, k4);
    expect(ende.zustand.schritt).toBe('aufloesung');
    expect(ende.chips).toEqual({ [g1[0]!]: 100, [g2[1]!]: 100 });
  });

  it('ältere gespeicherte Stände ohne Aufteilung werden gleich geteilt', () => {
    const z = gleich(tu(neu(), { typ: 'verhandelt' }).zustand);
    const alt: HalbeHalbeZustand = { ...z };
    delete alt.anteile;
    delete alt.festgelegt;
    const r = allesWaehlen(alt);
    expect(Object.values(r.chips ?? {})).toEqual([100, 100, 100, 100]);
  });
});
