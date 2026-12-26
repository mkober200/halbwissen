import { MINISPIELE } from '../games';
import type { SchaetzWetteZustand } from '../games/schaetzWette/logic';
import { schaetzWette } from '../games/schaetzWette/logic';
import {
  CHAOS_REGELN,
  chaosAnzahl,
  type ChaosEinstellung,
  type ChaosRegel,
  chaosWirkung,
  loseChaos,
  passeChaosAn,
  regelPasst,
} from './chaos';
import type { JokerTyp } from './joker';
import {
  chaosAnkuendigen,
  chaosDerRunde,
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

function partie(chaos: ChaosEinstellung = 1, seed = 1, anzahl = 4): PartieZustand {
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

/** Die erste Chaos-Runde der Partie. */
const erstes = (z: Pick<PartieZustand, 'chaosRunden'>) => z.chaosRunden![0]!;

const tu = (z: PartieZustand, ...aktionen: PartieAktion[]) =>
  aktionen.reduce((stand, aktion) => ok(reducePartie(stand, aktion)), z);

/** Erste Runde: Schätz & Wette, mit der gewünschten Chaos-Regel. */
function mitChaosJetzt(z: PartieZustand, regel: ChaosRegel | null, id: SpielId = 'schaetzWette') {
  const alle = [...z.plan, ...z.reserve];
  const eintrag = alle.find((p) => p.id === id)!;
  const alt = z.plan[0]!;
  const { chaosRunden: _weg, ...ohne } = z;
  return {
    ...ohne,
    plan: z.plan.map((p, i) => (i === 0 ? eintrag : p.id === id ? alt : p)),
    reserve: z.reserve.map((r) => (r.id === id ? alt : r)),
    ...(regel ? { chaosRunden: [{ runde: 0, regel }] } : {}),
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
function spieleSchaetzWette(
  start: PartieZustand,
  andereWette?: (wer: string, frage: number) => [string | null, number] | undefined,
): PartieZustand {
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
      const [auf, einsatz] = andereWette?.(wer, sw.index) ?? wette[wer]!;
      aktion = !sw.wetten[wer]
        ? { typ: 'wette', spieler: wer, auf, einsatz }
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
      const z = partie(1, seed);
      expect(z.chaosRunden).toHaveLength(1);
      expect(erstes(z).runde).toBeGreaterThanOrEqual(CHAOS.abRunde - 1);
      expect(z.plan[erstes(z).runde]!.id).not.toBe('finale');
      expect(partie(1, seed).chaosRunden).toEqual(z.chaosRunden);
    }
  });

  it('kommt jede Regel vor', () => {
    const regeln = new Set(Array.from({ length: 200 }, (_, i) => erstes(partie(1, i + 1)).regel));
    expect([...regeln].sort()).toEqual([...CHAOS_REGELN].sort());
  });

  it('ist ohne Hausregel aus und ändert sonst nichts an der Partie', () => {
    const ohne = partie('aus', 5);
    expect(ohne.chaosRunden).toBeUndefined();
    for (const wahl of ['auto', 1, 2, 3] as const) {
      const { chaosRunden: _c, ...rest } = partie(wahl, 5);
      expect(rest).toEqual(ohne);
    }
  });

  it('nimmt bei kurzen Partien die zweite Runde, bei nur einer Runde keine', () => {
    expect(loseChaos([{ id: 'a' }, { id: 'b' }, { id: 'finale' }], 1)[0]?.runde).toBe(1);
    expect(loseChaos([{ id: 'a' }, { id: 'finale' }], 1)).toEqual([]);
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
    // Mit den einzelnen Verlusten der Runde: alle zurück, auch bei Plus unterm Strich.
    expect(chaosWirkung('sicherheitsnetz', gewinn, vorher, {}, {}, { a: 40, b: 60 })).toEqual({
      a: 40,
      b: 60,
    });
  });

  it('Aufholjagd: die hintere Hälfte bekommt ihren reinen Gewinn doppelt', () => {
    const auf = (
      g: Record<string, number>,
      v: Record<string, number>,
      rein: Record<string, number> = g,
    ) => chaosWirkung('aufholjagd', g, v, {}, rein);
    // Hinten liegen c (700) und b (900); b hat nichts gewonnen, c auch nicht: nichts dazu.
    expect(auf(gewinn, vorher, { a: 300 })).toEqual({});
    expect(auf({ a: 200, b: 80, c: 50, d: 120 }, vorher)).toEqual({ b: 80, c: 50 });
    // Verlorene Wetten zählen einfach: 200 gewonnen, 100 verwettet, ergibt +300 statt +200.
    expect(auf({ a: 0, b: 100, c: 0, d: 0 }, vorher, { b: 200 })).toEqual({ b: 200 });
    // Auch wenn die Runde unterm Strich im Minus endet, zählt der Gewinn doppelt.
    expect(auf({ a: 0, b: -50, c: 0, d: 0 }, vorher, { b: 150 })).toEqual({ b: 150 });
    // Zu dritt nur der Letzte; zu fünft die hinteren zwei.
    expect(auf({ a: 10, b: 20, c: 30 }, { a: 3, b: 2, c: 1 })).toEqual({ c: 30 });
    const fuenf = { a: 10, b: 10, c: 10, d: 10, e: 10 };
    expect(auf(fuenf, { a: 5, b: 4, c: 3, d: 2, e: 1 })).toEqual({ d: 10, e: 10 });
    // Gleichstand an der Grenze zählt nicht zur hinteren Hälfte; alle gleich: niemand.
    expect(auf(fuenf, { a: 3, b: 2, c: 2, d: 2, e: 1 })).toEqual({ e: 10 });
    expect(auf({ a: 50, b: 50 }, { a: 1, b: 1 })).toEqual({});
  });

  it('Jackpot: +200 für den Rundenbesten, Gleiche teilen abgerundet auf 5', () => {
    expect(chaosWirkung('jackpot', gewinn, vorher)).toEqual({ a: CHAOS.jackpot });
    expect(chaosWirkung('jackpot', { a: 50, b: 50, c: 50 }, vorher)).toEqual({
      a: 65,
      b: 65,
      c: 65,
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
    expect(erstes(z).wirkung).toEqual({ s1: -90, s2: 510, s3: 150 });
    expect(z.statistik['s2']?.['chaosGewinn']).toBe(510);
  });

  it('Sicherheitsnetz: niemand verliert', () => {
    const z = spieleSchaetzWette(
      tu(mitChaosJetzt(partie(), 'sicherheitsnetz'), { typ: 'losGehts' }),
    );
    expect(deltas(z)).toEqual({ s1: 0, s2: 510, s3: 150, s4: 0 });
  });

  it('Sicherheitsnetz: jeder einzelne Verlust kommt zurück, Gewinne bleiben (Vorschlag 1)', () => {
    // s1 wettet zweimal richtig (+30, +30) und einmal falsch (−30): unterm Strich +30. Das Netz
    // gibt die −30 trotzdem zurück, also +60.
    const z = spieleSchaetzWette(
      tu(mitChaosJetzt(partie(), 'sicherheitsnetz'), { typ: 'losGehts' }),
      (wer, frage) => (wer === 's1' ? [frage < 2 ? 's2' : 's4', 30] : undefined),
    );
    expect(deltas(z).s1).toBe(60);
    expect(erstes(z).wirkung?.['s1']).toBe(30);
    expect(deltas(z).s2).toBe(510);
  });

  it('Sicherheitsnetz mit Doppeltem Einsatz: Gewinne doppelt, Verluste zurück', () => {
    let z = mitKarte(mitChaosJetzt(partie(), 'sicherheitsnetz'), 'doppelterEinsatz', 's1');
    z = spieleSchaetzWette(
      tu(z, { typ: 'joker', spieler: 's1' }, { typ: 'losGehts' }),
      (wer, frage) => (wer === 's1' ? [frage < 2 ? 's2' : 's4', 30] : undefined),
    );
    expect(deltas(z).s1).toBe(120);
  });

  it('Aufholjagd: wer hinten liegt, gewinnt doppelt, wer nichts gewinnt, bekommt nichts', () => {
    let z = mitChaosJetzt(partie(), 'aufholjagd');
    const vorne: Record<string, number> = { s1: 400, s2: 1200, s3: 500, s4: 1000 };
    z = { ...z, spieler: z.spieler.map((s) => ({ ...s, chips: vorne[s.id]! })) };
    z = spieleSchaetzWette(tu(z, { typ: 'losGehts' }));
    // Hinten: s1 (−90, bleibt) und s3 (+150 → +300).
    expect(deltas(z)).toEqual({ s1: -90, s2: 510, s3: 300, s4: 0 });
  });

  it('Aufholjagd: verlorene Wetten zählen einfach, nur der Gewinn doppelt', () => {
    let z = mitChaosJetzt(partie(), 'aufholjagd');
    const vorne: Record<string, number> = { s1: 400, s2: 1200, s3: 500, s4: 1000 };
    z = { ...z, spieler: z.spieler.map((s) => ({ ...s, chips: vorne[s.id]! })) };
    // s1 wettet zweimal richtig (+30, +30) und einmal falsch (−30): unterm Strich +30, rein +60.
    z = spieleSchaetzWette(tu(z, { typ: 'losGehts' }), (wer, frage) =>
      wer === 's1' ? [frage < 2 ? 's2' : 's4', 30] : undefined,
    );
    expect(deltas(z).s1).toBe(30 + 60);
    expect(deltas(z).s3).toBe(300);
  });

  it('Jackpot: +200 für den Rundenbesten', () => {
    const z = spieleSchaetzWette(tu(mitChaosJetzt(partie(), 'jackpot'), { typ: 'losGehts' }));
    expect(deltas(z)).toEqual({ s1: -90, s2: 710, s3: 150, s4: 0 });
  });

  it('Doppelter Einsatz und Alles doppelt addieren sich: Gewinne dreifach, nicht vierfach', () => {
    let z = mitKarte(mitChaosJetzt(partie(), 'allesDoppelt'), 'doppelterEinsatz', 's2');
    z = spieleSchaetzWette(tu(z, { typ: 'joker', spieler: 's2' }, { typ: 'losGehts' }));
    expect(deltas(z).s2).toBe(510 * 3);
    // Die anderen bekommen wie immer das Doppelte.
    expect(deltas(z).s3).toBe(150 * 2);
  });

  it('Doppelter Einsatz und Aufholjagd: Gewinne dreifach, nicht vierfach', () => {
    let z = mitKarte(mitChaosJetzt(partie(), 'aufholjagd'), 'doppelterEinsatz', 's3');
    const vorne: Record<string, number> = { s1: 400, s2: 1200, s3: 500, s4: 1000 };
    z = { ...z, spieler: z.spieler.map((s) => ({ ...s, chips: vorne[s.id]! })) };
    z = spieleSchaetzWette(tu(z, { typ: 'joker', spieler: 's3' }, { typ: 'losGehts' }));
    expect(deltas(z).s3).toBe(150 * 3);
  });

  it('der Zusatz des Joker zählt nur in seiner Runde', () => {
    const z = mitKarte(mitChaosJetzt(partie(), 'allesDoppelt'), 'doppelterEinsatz', 's2');
    expect(tu(z, { typ: 'losGehts' }).doppeltZusatz ?? {}).toEqual({});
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
    const z = partie(1, 3);
    expect(erstes(z).runde).toBeGreaterThan(0);
    expect('chaosRunden' in oeffentlicherZustand(z)).toBe(false);
    const dran = { ...z, rundeIndex: erstes(z).runde };
    expect(oeffentlicherZustand(dran).chaosRunden).toEqual(z.chaosRunden);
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
        chaos: 1,
        joker: false,
      }),
    );
    expect(z.plan.every((p) => p.id === 'fachgebiet' && !p.fortsetzung)).toBe(true);
    const dran = { ...z, rundeIndex: erstes(z).runde, phase: 'spielkarte' as const };
    expect(direktWeiter(dran)).toBe(false);
    expect(chaosAnkuendigen(dran)).toBe(true);
    expect(direktWeiter({ ...dran, chaosRunden: [{ ...erstes(z), runde: 99 }] })).toBe(true);
  });

  it('fällt weg, wenn ein Spiel am Stück früher endet und danach das Finale kommt', () => {
    const l = spielePartie(480);
    expect(l.fehler).toEqual([]);
    const z = l.zustand!;
    for (const c of z.chaosRunden ?? []) expect(z.plan[c.runde]!.id).not.toBe('finale');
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
        chaos: 1,
      }),
    );
    expect(z.plan.slice(1).every((p) => p.fortsetzung)).toBe(true);
    z = { ...z, chaosRunden: [{ runde: 2, regel: 'jackpot' }] };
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
    expect(erstes(z).wirkung).toEqual({ s2: CHAOS.jackpot });
  });
});

describe('Mehr Chaos-Runden bei mehr Runden', () => {
  it('Auto: eine je 4 Runden, mindestens eine; fest 1 bis 3; aus keine', () => {
    expect([3, 6, 8, 10, 12, 15, 20].map((n) => chaosAnzahl('auto', n))).toEqual([
      1, 1, 2, 2, 3, 3, 5,
    ]);
    expect(chaosAnzahl('aus', 20)).toBe(0);
    expect(chaosAnzahl(2, 6)).toBe(2);
  });

  it('Auto bei Kurz, Normal, Lang: 1, 2 und 2 Chaos-Runden', () => {
    for (const [laenge, erwartet] of [
      ['kurz', 1],
      ['normal', 2],
      ['lang', 2],
    ] as const) {
      for (let seed = 1; seed <= 50; seed += 1) {
        const z = ok(
          neuePartie({
            modus: 'einHandy',
            laenge,
            spieler: neu(4),
            seed,
            inhalte: testInhalte(),
            chaos: 'auto',
          }),
        );
        expect(z.chaosRunden).toHaveLength(erwartet);
      }
    }
  });

  it('mehrere: verschiedene Runden, nicht hintereinander, nie Finale, Regeln verschieden', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const z = partie(3, seed);
      const runden = z.chaosRunden!.map((c) => c.runde);
      expect(runden).toHaveLength(3);
      expect([...runden].sort((a, b) => a - b)).toEqual(runden);
      for (const [i, r] of runden.entries()) {
        expect(r).toBeGreaterThanOrEqual(CHAOS.abRunde - 1);
        expect(z.plan[r]!.id).not.toBe('finale');
        if (i > 0) expect(r - runden[i - 1]!).toBeGreaterThan(1);
      }
      // Jede Regel passt zum Spiel ihrer Runde; wo überall gewettet wird, sind alle verschieden.
      const wette = (id: string) => MINISPIELE[id as SpielId].wette === true;
      for (const c of z.chaosRunden!) {
        const id = z.plan[c.runde]!.id;
        expect(regelPasst(c.regel, id, wette(id))).toBe(true);
      }
      if (z.chaosRunden!.every((c) => wette(z.plan[c.runde]!.id)))
        expect(new Set(z.chaosRunden!.map((c) => c.regel)).size).toBe(3);
    }
  });

  it('passen nicht genug auseinander, liegen sie auch nebeneinander; sonst weniger', () => {
    const plan = [
      { id: 'a' },
      { id: 'b' },
      { id: 'c' },
      { id: 'd' },
      { id: 'e' },
      { id: 'finale' },
    ];
    expect(loseChaos(plan, 7, 3).map((c) => c.runde)).toEqual([2, 3, 4]);
    expect(loseChaos(plan, 7, 5)).toHaveLength(3);
  });

  it('jede wirkt in ihrer Runde; die nächste bleibt verborgen, bis sie dran ist', () => {
    const start = mitChaosJetzt(partie('aus'), 'jackpot');
    let z: PartieZustand = {
      ...start,
      chaosRunden: [
        { runde: 0, regel: 'jackpot' },
        { runde: 2, regel: 'sicherheitsnetz' },
      ],
    };
    z = spieleSchaetzWette(tu(z, { typ: 'losGehts' }));
    expect(chaosDerRunde(z)!.wirkung).toEqual({ s2: CHAOS.jackpot });
    expect(chaosDerRunde(z, 2)!.wirkung).toBeUndefined();
    expect(oeffentlicherZustand(z).chaosRunden).toEqual([z.chaosRunden![0]]);
    const spaeter = { ...z, rundeIndex: 2, phase: 'spielkarte' as const };
    expect(chaosAnkuendigen(spaeter)).toBe(true);
    expect(oeffentlicherZustand(spaeter).chaosRunden).toEqual(z.chaosRunden);
  });
});

describe('Chaos-Regeln passen zum Spiel (DECISIONS.md „Joker und Chaos nur in passenden Spielen“)', () => {
  const wette = (id: string) =>
    (MINISPIELE as Record<string, { wette?: boolean }>)[id]?.wette === true;

  it('„Alles doppelt“ nur mit Wette, „Sicherheitsnetz“ dazu in Wundertüte und Der Topf', () => {
    expect(regelPasst('allesDoppelt', 'schaetzWette', true)).toBe(true);
    expect(regelPasst('allesDoppelt', 'wundertuete', false)).toBe(false);
    expect(regelPasst('sicherheitsnetz', 'wundertuete', false)).toBe(true);
    expect(regelPasst('sicherheitsnetz', 'derTopf', false)).toBe(true);
    expect(regelPasst('sicherheitsnetz', 'umrisse', false)).toBe(false);
    for (const r of ['aufholjagd', 'jackpot'] as const)
      expect(regelPasst(r, 'umrisse', false)).toBe(true);
  });

  it('lost nur passende Regeln, in vielen Partien', () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const z = partie(3, seed);
      for (const c of z.chaosRunden!) {
        const id = z.plan[c.runde]!.id;
        expect([id, c.regel, regelPasst(c.regel, id, wette(id))]).toEqual([id, c.regel, true]);
      }
    }
  });

  it('lost nach einem Veto neu, wenn die Regel nicht mehr passt, sonst bleibt sie', () => {
    const plan = [{ id: 'schaetzWette' }, { id: 'umrisse' }, { id: 'fachgebiet' }];
    const chaos = [
      { runde: 1, regel: 'allesDoppelt' as const },
      { runde: 2, regel: 'sicherheitsnetz' as const },
    ];
    const neu = passeChaosAn(chaos, plan as never, 7, wette);
    expect(['aufholjagd', 'jackpot']).toContain(neu[0]!.regel);
    expect(neu[1]).toBe(chaos[1]);
    // Gleicher Seed, gleiche Regel.
    expect(passeChaosAn(chaos, plan as never, 7, wette)).toEqual(neu);
  });
});
