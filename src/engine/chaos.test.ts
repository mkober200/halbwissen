import type { SchaetzWetteZustand } from '../games/schaetzWette/logic';
import { schaetzWette } from '../games/schaetzWette/logic';
import { CHAOS_REGELN, type ChaosRegel, chaosWirkung, loseChaos } from './chaos';
import type { JokerTyp } from './joker';
import {
  chaosAnkuendigen,
  direktWeiter,
  istChaosRunde,
  neuePartie,
  oeffentlicherZustand,
  type PartieAktion,
  type PartieZustand,
  reducePartie,
} from './partie';
import { CHAOS } from './scoring';
import { spielePartie, testInhalte } from './simulation';
import { ok } from './testhilfen';
import type { NeuerSpieler, SpielId } from './typen';

const neu = (anzahl: number): NeuerSpieler[] =>
  Array.from({ length: anzahl }, (_, i) => ({ id: `s${i + 1}`, name: `S${i + 1}`, avatar: null }));

function partie(chaos = true, seed = 1, anzahl = 4): PartieZustand {
  return ok(
    neuePartie({
      modus: 'einHandy',
      laenge: 'normal',
      spieler: neu(anzahl),
      seed,
      inhalte: testInhalte(),
      chaos,
    }),
  );
}

const tu = (z: PartieZustand, ...aktionen: PartieAktion[]) =>
  aktionen.reduce((stand, aktion) => ok(reducePartie(stand, aktion)), z);

/** Erste Runde: Schätz & Wette, mit der gewünschten Chaos-Regel. */
function mitChaosJetzt(z: PartieZustand, regel: ChaosRegel | null, id: SpielId = 'schaetzWette') {
  const alle = [...z.plan, ...z.reserve];
  const eintrag = alle.find((p) => p.id === id)!;
  const alt = z.plan[0]!;
  const { chaos: _weg, ...ohne } = z;
  return {
    ...ohne,
    plan: z.plan.map((p, i) => (i === 0 ? eintrag : p.id === id ? alt : p)),
    reserve: z.reserve.map((r) => (r.id === id ? alt : r)),
    ...(regel ? { chaos: { runde: 0, regel } } : {}),
  };
}

function mitKarte(z: PartieZustand, typ: JokerTyp, id = 's1'): PartieZustand {
  return {
    ...z,
    joker: { ...z.joker, karten: { ...z.joker.karten, [id]: { typ, benutzt: false } } },
  };
}

/**
 * Spielt Schätz & Wette durch: s2 schätzt genau und setzt 20 auf sich (+170 je Frage), s3 setzt
 * 50 auf s2 (+50), s1 setzt 30 auf s4 (−30), s4 setzt nichts. Ohne Chaos also s2 +510, s3 +150,
 * s1 −90, s4 0.
 */
function spieleSchaetzWette(start: PartieZustand): PartieZustand {
  let z = start;
  for (let i = 0; i < 300 && z.phase === 'spiel'; i += 1) {
    const sw = z.runde!.zustand as SchaetzWetteZustand;
    const wer = schaetzWette.schritt(sw).offen[0];
    const antwort = sw.fragen[sw.index]?.antwort ?? 0;
    let aktion: { typ: string; [k: string]: unknown } = { typ: 'weiter' };
    if (sw.schritt === 'schaetzen' && wer) {
      const wette: Record<string, [string | null, number]> = {
        s1: ['s4', 30],
        s2: ['s2', 20],
        s3: ['s2', 50],
        s4: [null, 0],
      };
      aktion = !sw.wetten[wer]
        ? { typ: 'wette', spieler: wer, auf: wette[wer]![0], einsatz: wette[wer]![1] }
        : { typ: 'schaetzung', spieler: wer, wert: wer === 's2' ? antwort : antwort * 3 + 7 };
    }
    z = tu(z, { typ: 'runde', aktion });
  }
  expect(z.phase).toBe('zwischenstand');
  return z;
}

const deltas = (z: PartieZustand) =>
  Object.fromEntries(z.spieler.map((s) => [s.id, s.chips - z.chipsVorRunde[s.id]!]));

describe('Chaos-Runde auslosen', () => {
  it('lost eine Runde ab der dritten, nie das Finale, und gleich bei gleichem Seed', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const z = partie(true, seed);
      expect(z.chaos).toBeDefined();
      expect(z.chaos!.runde).toBeGreaterThanOrEqual(CHAOS.abRunde - 1);
      expect(z.plan[z.chaos!.runde]!.id).not.toBe('finale');
      expect(partie(true, seed).chaos).toEqual(z.chaos);
    }
  });

  it('kommt jede Regel vor', () => {
    const regeln = new Set(Array.from({ length: 200 }, (_, i) => partie(true, i + 1).chaos!.regel));
    expect([...regeln].sort()).toEqual([...CHAOS_REGELN].sort());
  });

  it('ist ohne Hausregel aus und ändert sonst nichts an der Partie', () => {
    const ohne = partie(false, 5);
    const mit = partie(true, 5);
    expect(ohne.chaos).toBeUndefined();
    const { chaos: _c, ...rest } = mit;
    expect(rest).toEqual(ohne);
  });

  it('nimmt bei kurzen Partien die zweite Runde, bei nur einer Runde keine', () => {
    expect(loseChaos([{ id: 'a' }, { id: 'b' }, { id: 'finale' }], 1)?.runde).toBe(1);
    expect(loseChaos([{ id: 'a' }, { id: 'finale' }], 1)).toBeNull();
  });
});

describe('Chaos-Regeln (Wirkung auf den Rundengewinn)', () => {
  const gewinn = { a: 200, b: -60, c: 0, d: 120 };
  const vorher = { a: 1000, b: 900, c: 700, d: 1100 };

  it('Alles doppelt: jedes Plus und Minus noch einmal', () => {
    expect(chaosWirkung('allesDoppelt', gewinn, vorher)).toEqual({ a: 200, b: -60, d: 120 });
  });

  it('Sicherheitsnetz: nur Minus wird erstattet', () => {
    expect(chaosWirkung('sicherheitsnetz', gewinn, vorher)).toEqual({ b: 60 });
  });

  it('Aufholjagd: der Letzte vor der Runde bekommt den Gewinn des Besten, höchstens 300', () => {
    expect(chaosWirkung('aufholjagd', gewinn, vorher)).toEqual({ c: 200 });
    expect(chaosWirkung('aufholjagd', { a: 900, c: 0 }, { a: 1000, c: 700 })).toEqual({ c: 300 });
    // Gleichstand ganz hinten: beide bekommen es.
    expect(chaosWirkung('aufholjagd', { a: 100, b: 0, c: 0 }, { a: 1, b: 0, c: 0 })).toEqual({
      b: 100,
      c: 100,
    });
    // Niemand gewinnt: nichts zu holen.
    expect(chaosWirkung('aufholjagd', { a: -10, b: 0 }, { a: 5, b: 1 })).toEqual({});
  });

  it('Jackpot: +200 für den Rundenbesten, Gleiche teilen abgerundet auf 10', () => {
    expect(chaosWirkung('jackpot', gewinn, vorher)).toEqual({ a: CHAOS.jackpot });
    expect(chaosWirkung('jackpot', { a: 50, b: 50, c: 50 }, vorher)).toEqual({
      a: 60,
      b: 60,
      c: 60,
    });
    expect(chaosWirkung('jackpot', { a: 0, b: -20 }, vorher)).toEqual({});
  });
});

describe('Chaos-Runde in der Partie', () => {
  it('ohne Chaos: Grundwerte des Testspiels', () => {
    const z = spieleSchaetzWette(tu(mitChaosJetzt(partie(), null), { typ: 'losGehts' }));
    expect(deltas(z)).toEqual({ s1: -90, s2: 510, s3: 150, s4: 0 });
  });

  it('Alles doppelt verdoppelt Gewinn und Verlust und merkt sich die Wirkung', () => {
    const z = spieleSchaetzWette(tu(mitChaosJetzt(partie(), 'allesDoppelt'), { typ: 'losGehts' }));
    expect(deltas(z)).toEqual({ s1: -180, s2: 1020, s3: 300, s4: 0 });
    expect(z.chaos!.wirkung).toEqual({ s1: -90, s2: 510, s3: 150 });
    expect(z.statistik['s2']?.['chaosGewinn']).toBe(510);
  });

  it('Sicherheitsnetz: niemand verliert', () => {
    const z = spieleSchaetzWette(
      tu(mitChaosJetzt(partie(), 'sicherheitsnetz'), { typ: 'losGehts' }),
    );
    expect(deltas(z)).toEqual({ s1: 0, s2: 510, s3: 150, s4: 0 });
  });

  it('Aufholjagd: der Letzte bekommt den Gewinn des Besten, höchstens 300', () => {
    let z = mitChaosJetzt(partie(), 'aufholjagd');
    z = { ...z, spieler: z.spieler.map((s) => (s.id === 's4' ? { ...s, chips: 400 } : s)) };
    z = spieleSchaetzWette(tu(z, { typ: 'losGehts' }));
    expect(deltas(z)).toEqual({ s1: -90, s2: 510, s3: 150, s4: 300 });
  });

  it('Jackpot: +200 für den Rundenbesten', () => {
    const z = spieleSchaetzWette(tu(mitChaosJetzt(partie(), 'jackpot'), { typ: 'losGehts' }));
    expect(deltas(z)).toEqual({ s1: -90, s2: 710, s3: 150, s4: 0 });
  });

  it('Doppelter Einsatz und Alles doppelt addieren sich', () => {
    let z = mitKarte(mitChaosJetzt(partie(), 'allesDoppelt'), 'doppelterEinsatz', 's2');
    z = spieleSchaetzWette(tu(z, { typ: 'joker', spieler: 's2' }, { typ: 'losGehts' }));
    expect(deltas(z).s2).toBe(510 * 4);
  });

  it('der Taschendieb rechnet zuletzt, mit dem Chaos-Gewinn', () => {
    let z = mitKarte(mitChaosJetzt(partie(), 'jackpot'), 'taschendieb', 's4');
    z = spieleSchaetzWette(tu(z, { typ: 'joker', spieler: 's4', ziel: 's2' }, { typ: 'losGehts' }));
    // s2: 510 + 200 Jackpot = 710, die Hälfte wäre 355, höchstens 300.
    expect(deltas(z)).toEqual({ s1: -90, s2: 410, s3: 150, s4: 300 });
  });

  it('ein Veto tauscht nur das Spiel, die Chaos-Runde bleibt', () => {
    let z = mitKarte(mitChaosJetzt(partie(), 'jackpot'), 'veto');
    z = tu(z, { typ: 'joker', spieler: 's1' });
    expect(z.plan[0]!.id).not.toBe('schaetzWette');
    expect(istChaosRunde(z)).toBe(true);
  });

  it('bleibt im öffentlichen Zustand verborgen, bis sie dran ist', () => {
    const z = partie(true, 3);
    expect(z.chaos!.runde).toBeGreaterThan(0);
    expect('chaos' in oeffentlicherZustand(z)).toBe(false);
    const dran = { ...z, rundeIndex: z.chaos!.runde };
    expect(oeffentlicherZustand(dran).chaos).toEqual(z.chaos);
  });

  it('wird bei einem wiederholten Spiel immer mit der Spielkarte angekündigt', () => {
    const z = ok(
      neuePartie({
        modus: 'einHandy',
        laenge: 'kurz',
        runden: 5,
        finale: false,
        nurSpiele: ['fachgebiet'],
        spieler: neu(4),
        seed: 2,
        inhalte: testInhalte(),
        chaos: true,
        joker: false,
      }),
    );
    expect(z.plan.every((p) => p.id === 'fachgebiet' && !p.fortsetzung)).toBe(true);
    const dran = { ...z, rundeIndex: z.chaos!.runde, phase: 'spielkarte' as const };
    expect(direktWeiter(dran)).toBe(false);
    expect(chaosAnkuendigen(dran)).toBe(true);
    expect(direktWeiter({ ...dran, chaos: { ...z.chaos!, runde: 99 } })).toBe(true);
  });

  it('fällt weg, wenn ein Spiel am Stück früher endet und danach das Finale kommt', () => {
    const l = spielePartie(480);
    expect(l.fehler).toEqual([]);
    const z = l.zustand!;
    if (z.chaos) expect(z.plan[z.chaos.runde]!.id).not.toBe('finale');
  });

  it('am Stück: angekündigt im Zwischenstand davor, wirkt nur in ihrer Runde', () => {
    let z = ok(
      neuePartie({
        modus: 'einHandy',
        laenge: 'kurz',
        runden: 4,
        finale: false,
        nurSpiele: ['schaetzWette'],
        spieler: neu(4),
        seed: 2,
        inhalte: testInhalte(),
        chaos: true,
      }),
    );
    expect(z.plan.slice(1).every((p) => p.fortsetzung)).toBe(true);
    z = { ...z, chaos: { runde: 2, regel: 'jackpot' } };
    z = tu(z, { typ: 'losGehts' });
    const gesehen: boolean[] = [];
    for (let i = 0; i < 2000 && z.phase !== 'endstand'; i += 1) {
      if (z.phase === 'zwischenstand') {
        gesehen.push(chaosAnkuendigen(z));
        z = tu(z, { typ: 'weiter' });
        continue;
      }
      const sw = z.runde!.zustand as SchaetzWetteZustand;
      const wer = schaetzWette.schritt(sw).offen[0];
      const antwort = sw.fragen[sw.index]?.antwort ?? 0;
      let aktion: { typ: string; [k: string]: unknown } = { typ: 'weiter' };
      if (sw.schritt === 'schaetzen' && wer)
        aktion = !sw.wetten[wer]
          ? { typ: 'wette', spieler: wer, auf: null, einsatz: 0 }
          : { typ: 'schaetzung', spieler: wer, wert: wer === 's2' ? antwort : antwort * 3 };
      z = tu(z, { typ: 'runde', aktion });
    }
    // Zwischenstand nach Runde 1 (Index 0): nein, nach Runde 2 (Index 1): ja, danach nein.
    expect(gesehen.slice(0, 3)).toEqual([false, true, false]);
    expect(z.chaos!.wirkung).toEqual({ s2: CHAOS.jackpot });
  });
});
