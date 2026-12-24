import type { BasisAktion } from '../../engine/minispiel';
import { kontext, ok, spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import {
  angezeigteZeit,
  neuerPfad,
  platzierung,
  ruhigeHand,
  type RuhigeHandAktion,
  type RuhigeHandZustand,
  zielBei,
} from './logic';

type Aktion = RuhigeHandAktion | BasisAktion;
const spieler = spielerListe(3);
const k = kontext(spieler);
const mitWetten = (modus: 'einHandy' | 'lobby' = 'einHandy', seed = 1) =>
  ruhigeHand.start({ spieler, modus }, [], new Zufall(seed));
const ohneWette = (id: string): Aktion => ({ typ: 'wette', spieler: id, auf: null, einsatz: 0 });
const start = (modus: 'einHandy' | 'lobby' = 'einHandy') =>
  spieleRunde(
    ruhigeHand,
    mitWetten(modus),
    spieler,
    spieler.map((s) => ohneWette(s.id)),
  ).zustand;
const tu = (z: RuhigeHandZustand, a: Aktion) => ok(ruhigeHand.reduce(z, a, k)).zustand;
const drin = (id: string, drinMs: number): Aktion => ({ typ: 'ergebnis', spieler: id, drinMs });

describe('Ruhige Hand (DECISIONS.md)', () => {
  it('Zielbahn bleibt immer im Feld und bewegt sich', () => {
    const zufall = new Zufall(4);
    for (let i = 0; i < 100; i += 1) {
      const pfad = neuerPfad(zufall);
      let weg = 0;
      let vorher = zielBei(pfad, 0);
      for (let ms = 0; ms <= 10_000; ms += 100) {
        const p = zielBei(pfad, ms);
        expect(p.x).toBeGreaterThanOrEqual(0.15);
        expect(p.x).toBeLessThanOrEqual(0.85);
        expect(p.y).toBeGreaterThanOrEqual(0.15);
        expect(p.y).toBeLessThanOrEqual(0.85);
        weg += Math.hypot(p.x - vorher.x, p.y - vorher.y);
        vorher = p;
      }
      expect(weg).toBeGreaterThan(0.5);
    }
  });

  it('beginnt mit geheimen Siegerwetten, danach ist einer nach dem anderen dran', () => {
    let z = mitWetten();
    expect(ruhigeHand.schritt(z)).toMatchObject({ name: 'wetten', geheim: true });
    expect(ruhigeHand.reduce(z, drin('s1', 10), k).ok).toBe(false);
    z = tu(z, { typ: 'wette', spieler: 's1', auf: 's2', einsatz: 100 });
    expect(JSON.stringify(ruhigeHand.oeffentlich(z))).not.toContain('"wetten":');
    expect(ruhigeHand.privat(z, 's1')).toEqual({ eigeneWette: { auf: 's2', einsatz: 100 } });
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: 's2' });
    z = tu(z, ohneWette('s3'));
    expect(ruhigeHand.schritt(z)).toMatchObject({ name: 'spielen', offen: ['s1'] });
    z = tu(z, drin('s1', 5000));
    expect(ruhigeHand.schritt(z).offen).toEqual(['s2']);
  });

  it('Lobby: alle gleichzeitig mit derselben Bahn', () => {
    const z = start('lobby');
    expect(ruhigeHand.schritt(z).offen).toEqual(['s1', 's2', 's3']);
  });

  it('3 Spieler: Chips nach Platz (+150, +75), Wetten doppelt oder nichts', () => {
    let z = spieleRunde(ruhigeHand, mitWetten(), spieler, [
      { typ: 'wette', spieler: 's1', auf: 's3', einsatz: 100 },
      { typ: 'wette', spieler: 's2', auf: 's1', einsatz: 50 },
      ohneWette('s3'),
    ]).zustand;
    z = tu(z, drin('s1', 6200));
    z = tu(z, drin('s2', 3000));
    z = tu(z, drin('s3', 8100));
    expect(z.schritt).toBe('aufloesung');
    expect(z.ergebnis).toMatchObject({
      erste: ['s3'],
      zweite: ['s1'],
      // Plätze: s3 +150, s1 +75, s2 nichts. Wetten: s1 +100, s2 −50.
      chips: { s1: 75 + 100, s2: -50, s3: 150 },
    });
    expect(ruhigeHand.oeffentlich(z)).toMatchObject({ ergebnis: { gesetzt: z.wetten } });
    expect(ruhigeHand.statistik(z)).toEqual({
      s1: { einsatzSumme: 100 },
      s2: { einsatzSumme: 50 },
      s3: { skillSiege: 1 },
    });
    expect(ruhigeHand.fertig(tu(z, { typ: 'weiter' }))).toBe(true);
  });

  it('Gleichstand vorn: Bonus geteilt, danach Platz 3, Wetten auf die Gleichen zurück', () => {
    let z = spieleRunde(ruhigeHand, mitWetten(), spieler, [
      { typ: 'wette', spieler: 's1', auf: 's1', einsatz: 100 },
      { typ: 'wette', spieler: 's2', auf: 's3', einsatz: 50 },
      ohneWette('s3'),
    ]).zustand;
    z = tu(z, drin('s1', 7000));
    z = tu(z, drin('s2', 7000));
    z = tu(z, drin('s3', 2000));
    expect(z.ergebnis).toMatchObject({ erste: ['s1', 's2'], zweite: [] });
    expect(z.ergebnis!.chips).toEqual({ s1: 110, s2: 110 - 50 });
  });

  it('gleiche Anzeige ist Gleichstand: 7,04 s und 6,96 s zeigen beide 7,0 s', () => {
    expect(angezeigteZeit(7040)).toBe(7000);
    expect(angezeigteZeit(6960)).toBe(7000);
    expect(angezeigteZeit(6940)).toBe(6900);
    let z = start();
    z = tu(z, drin('s1', 7040));
    z = tu(z, drin('s2', 6960));
    z = tu(z, drin('s3', 6940));
    expect(z.ergebnis).toMatchObject({ erste: ['s1', 's2'] });
    // Platz 1 und 2 geteilt: (150 + 75) : 2 → je +110; s3 Dritter ohne Chips.
    expect(z.ergebnis!.chips).toEqual({ s1: 110, s2: 110 });
  });

  it('niemand im Ziel: keine Chips, kein Sieger', () => {
    expect(platzierung({ a: 0, b: null, c: 0 })).toEqual({ erste: [], zweite: [] });
    let z = start();
    for (const s of spieler) z = tu(z, drin(s.id, 0));
    expect(z.ergebnis!.chips).toEqual({});
  });

  it('lehnt ungültige Zeiten und falsche Spieler ab', () => {
    const z = start();
    expect(ruhigeHand.reduce(z, drin('s1', -1), k).ok).toBe(false);
    expect(ruhigeHand.reduce(z, drin('s1', 10_001), k).ok).toBe(false);
    expect(ruhigeHand.reduce(z, drin('s1', Number.NaN), k).ok).toBe(false);
    expect(ruhigeHand.reduce(z, drin('s2', 100), k).ok).toBe(false);
  });

  it('lässt einen entfernten Spieler weg und macht weiter', () => {
    let z = start();
    z = tu(z, drin('s1', 4000));
    z = tu(z, drin('s2', 3000));
    const { zustand, chips } = ruhigeHand.spielerEntfernt(z, 's3', k);
    expect(zustand.schritt).toBe('aufloesung');
    expect(chips).toEqual({ s1: 150, s2: 75 });
  });

  it('läuft mit Zufallsaktionen von Bots immer bis zum Ende', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const leute = spielerListe(3 + (seed % 10));
      const zufall = new Zufall(seed);
      let z = ruhigeHand.start(
        { spieler: leute, modus: seed % 2 ? 'einHandy' : 'lobby' },
        [],
        zufall,
      );
      for (let i = 0; i < 500 && !ruhigeHand.fertig(z); i += 1) {
        const e = ruhigeHand.reduce(
          z,
          ruhigeHand.zufallsAktion(z, kontext(leute), zufall),
          kontext(leute),
        );
        if (e.ok) z = e.wert.zustand;
      }
      expect(ruhigeHand.fertig(z)).toBe(true);
    }
  });
});
