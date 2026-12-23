import type { BasisAktion } from '../../engine/minispiel';
import { kontext, ok, spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import {
  anzahlAufgaben,
  aktuelleAufgabe,
  buchstabensalat,
  type BuchstabensalatAktion,
  type BuchstabensalatZustand,
  gesamtzeit,
  istLoesung,
  mische,
  PRUEFWOERTER,
  RAETSELWOERTER,
  wortNummer,
} from './logic';

type Aktion = BuchstabensalatAktion | BasisAktion;
const spieler = spielerListe(3);
const k = kontext(spieler);
const mitWetten = (modus: 'einHandy' | 'lobby' = 'einHandy', leute = spieler, seed = 1) =>
  buchstabensalat.start({ spieler: leute, modus }, [], new Zufall(seed));
const ohneWette = (id: string): Aktion => ({ typ: 'wette', spieler: id, auf: null, einsatz: 0 });
const start = (modus: 'einHandy' | 'lobby' = 'einHandy') =>
  spieleRunde(
    buchstabensalat,
    mitWetten(modus),
    spieler,
    spieler.map((s) => ohneWette(s.id)),
  ).zustand;
const tu = (z: BuchstabensalatZustand, a: Aktion) => ok(buchstabensalat.reduce(z, a, k)).zustand;
const loese = (z: BuchstabensalatZustand, id: string, zeitMs: number): Aktion => ({
  typ: 'geloest',
  spieler: id,
  eingabe: aktuelleAufgabe(z, id)!.wort,
  zeitMs,
});
function dreiWoerter(z: BuchstabensalatZustand, id: string, zeiten: (number | null)[]) {
  for (const t of zeiten) {
    z = tu(z, t === null ? { typ: 'zeitAbgelaufen', spieler: id } : loese(z, id, t));
  }
  return z;
}

describe('Buchstabensalat (SPEC 6.22, DECISIONS.md)', () => {
  it('hat Rätselwörter mit 4 bis 8 Buchstaben, eindeutig, alle in der Prüfliste', () => {
    expect(new Set(RAETSELWOERTER.map((w) => w.id)).size).toBe(RAETSELWOERTER.length);
    expect(new Set(RAETSELWOERTER.map((w) => w.wort)).size).toBe(RAETSELWOERTER.length);
    for (const { wort } of RAETSELWOERTER) {
      expect(wort).toMatch(/^[A-ZÄÖÜ]{4,8}$/);
      expect(PRUEFWOERTER.has(wort)).toBe(true);
    }
    for (const laenge of [4, 5, 6, 7, 8]) {
      // Genug für 12 Spieler im Ein-Handy-Modus und die Lobby.
      expect(RAETSELWOERTER.filter((w) => w.wort.length === laenge).length).toBeGreaterThan(24);
    }
  });

  it('lässt jedes gültige Wort aus denselben Buchstaben gelten', () => {
    expect(istLoesung('LAMPE', 'AMPEL')).toBe(true);
    expect(istLoesung('PALME', 'AMPEL')).toBe(true);
    expect(istLoesung('AMPEL', 'AMPEL')).toBe(true);
    // Andere echte Wörter aus denselben Buchstaben (Android-Test 23.12.: PROST bei SPORT).
    expect(istLoesung('PROST', 'SPORT')).toBe(true);
    expect(istLoesung('ARMUT', 'TRAUM')).toBe(true);
    expect(istLoesung('PLAME', 'AMPEL')).toBe(false);
    expect(istLoesung('LAMPEN', 'AMPEL')).toBe(false);
  });

  it('mischt nie zu einem gültigen Wort', () => {
    const zufall = new Zufall(3);
    for (const w of ['AMPEL', 'LAGER', 'ESEL', 'SAFT', 'LIED']) {
      for (let i = 0; i < 50; i += 1) {
        const steine = mische(w, zufall);
        expect([...steine].sort()).toEqual([...w].sort());
        expect(PRUEFWOERTER.has(steine.join(''))).toBe(false);
      }
    }
  });

  it('beginnt mit geheimen Siegerwetten, danach wird gelegt', () => {
    let z = mitWetten();
    expect(buchstabensalat.schritt(z)).toMatchObject({ name: 'wetten', geheim: true });
    expect(buchstabensalat.reduce(z, loese(z, 's1', 10), k).ok).toBe(false);
    z = tu(z, { typ: 'wette', spieler: 's1', auf: 's2', einsatz: 100 });
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: 's2' });
    expect(JSON.stringify(buchstabensalat.oeffentlich(z))).not.toContain('"wetten":');
    expect(buchstabensalat.privat(z, 's1')).toEqual({ eigeneWette: { auf: 's2', einsatz: 100 } });
    z = tu(z, ohneWette('s3'));
    expect(buchstabensalat.schritt(z).name).toBe('spielen');
  });

  it('Ein Handy: jeder legt 3 eigene Wörter mit 4, 5, 6 Buchstaben hintereinander', () => {
    const z0 = mitWetten();
    const alle = Object.values(z0.aufgaben).flat();
    expect(new Set(alle.map((a) => a.wortId)).size).toBe(9);
    for (const liste of Object.values(z0.aufgaben)) {
      expect(liste.map((a) => a.wort.length)).toEqual([4, 5, 6]);
    }
    let z = start();
    expect(buchstabensalat.schritt(z).offen).toEqual(['s1']);
    z = tu(z, loese(z, 's1', 3000));
    expect(wortNummer(z, 's1')).toBe(1);
    expect(buchstabensalat.schritt(z).offen).toEqual(['s1']);
    z = dreiWoerter(z, 's1', [3000, 3000]);
    expect(buchstabensalat.schritt(z).offen).toEqual(['s2']);
  });

  it('Lobby: alle legen dieselben Wörter im Gleichschritt', () => {
    let z = start('lobby');
    expect(z.aufgaben.s1).toEqual(z.aufgaben.s2);
    expect(buchstabensalat.schritt(z).offen).toEqual(['s1', 's2', 's3']);
    z = tu(z, loese(z, 's1', 900));
    expect(buchstabensalat.schritt(z).offen).toEqual(['s2', 's3']);
  });

  it('lehnt ungültige Wörter ab, man darf weiter legen', () => {
    const z = start();
    const a = aktuelleAufgabe(z, 's1')!;
    expect(
      buchstabensalat.reduce(
        z,
        { typ: 'geloest', spieler: 's1', eingabe: a.steine.join(''), zeitMs: 10 },
        k,
      ).ok,
    ).toBe(false);
    expect(buchstabensalat.reduce(z, { ...loese(z, 's1', 10), zeitMs: -1 } as Aktion, k).ok).toBe(
      false,
    );
    expect(buchstabensalat.reduce(z, loese(z, 's2', 10), k).ok).toBe(false);
  });

  it('zählt die Gesamtzeit, nicht geschafft mit 40 s; ganz ohne Wort keine Zeit', () => {
    expect(gesamtzeit([{ eingabe: 'X', zeitMs: 5000 }, null, { eingabe: 'Y', zeitMs: 7000 }])).toBe(
      52000,
    );
    expect(gesamtzeit([null, null, null])).toBe(null);
  });

  it('3 Spieler: Plätze +150, +75, ein Wort nicht geschafft = nichts; Wetten richtig doppelt, falsch weg', () => {
    let z = spieleRunde(buchstabensalat, mitWetten(), spieler, [
      { typ: 'wette', spieler: 's1', auf: 's3', einsatz: 100 },
      { typ: 'wette', spieler: 's2', auf: 's1', einsatz: 50 },
      ohneWette('s3'),
    ]).zustand;
    z = dreiWoerter(z, 's1', [5000, 6000, 7000]);
    z = dreiWoerter(z, 's2', [9000, null, 9000]);
    z = dreiWoerter(z, 's3', [4000, 5000, 6000]);
    expect(z.schritt).toBe('aufloesung');
    expect(z.ergebnis).toMatchObject({
      zeiten: { s1: 18000, s2: 58000, s3: 15000 },
      erste: ['s3'],
      platz: { s3: 1, s1: 2, s2: 3 },
      chips: { s1: 175, s2: -50, s3: 150 },
    });
    expect(JSON.stringify(buchstabensalat.oeffentlich(z))).not.toContain('"wort"');
    expect(buchstabensalat.statistik(z)).toEqual({
      s1: { einsatzSumme: 100 },
      s2: { einsatzSumme: 50 },
      s3: { skillSiege: 1 },
    });
    expect(buchstabensalat.fertig(tu(z, { typ: 'weiter' }))).toBe(true);
  });

  it('insgesamt am schnellsten, aber ein Wort verpasst: hinten, keine Chips, Wetten gehen an den Schnellsten, der alles geschafft hat', () => {
    let z = spieleRunde(buchstabensalat, mitWetten(), spieler, [
      { typ: 'wette', spieler: 's1', auf: 's2', einsatz: 90 },
      ohneWette('s2'),
      ohneWette('s3'),
    ]).zustand;
    z = dreiWoerter(z, 's1', [1000, 1000, null]); // 32 s, ein Wort verpasst
    z = dreiWoerter(z, 's2', [12000, 12000, 12000]); // 36 s
    z = dreiWoerter(z, 's3', [4000, 4000, 4000]); // 12 s
    expect(z.ergebnis).toMatchObject({ erste: ['s3'], platz: { s3: 1, s2: 2, s1: 3 } });
    expect(z.ergebnis!.chips).toEqual({ s1: -90, s2: 75, s3: 150 });
  });

  it('Sieger mit falscher Wette (90 auf einen anderen): Platz 1 +150 und −90 = +60', () => {
    let z = spieleRunde(buchstabensalat, mitWetten(), spieler, [
      { typ: 'wette', spieler: 's1', auf: 's2', einsatz: 90 },
      ohneWette('s2'),
      ohneWette('s3'),
    ]).zustand;
    z = dreiWoerter(z, 's1', [1000, 1000, 1000]);
    z = dreiWoerter(z, 's2', [5000, 5000, 5000]);
    z = dreiWoerter(z, 's3', [6000, 6000, 6000]);
    expect(z.ergebnis!.chips.s1).toBe(60);
    expect(z.ergebnis!.posten!.s1).toEqual([
      { art: 'platz', betrag: 150, anzahl: 1 },
      { art: 'wetteVerloren', betrag: -90, ziel: 's2' },
    ]);
  });

  it('Gleichstand vorn: Platz 1 und 2 zusammen geteilt, (150 + 75) : 2 → je +110', () => {
    let z = start();
    z = dreiWoerter(z, 's1', [1000, 1000, 1000]);
    z = dreiWoerter(z, 's2', [1500, 1000, 500]);
    z = dreiWoerter(z, 's3', [null, null, null]);
    expect(z.ergebnis!.chips).toEqual({ s1: 110, s2: 110 });
  });

  it('zeigt das Wort nie unter dem geheimen Schlüssel, gespielte Wörter als „gesucht“', () => {
    let z = start();
    expect(JSON.stringify(buchstabensalat.oeffentlich(z))).not.toContain('"gesucht":"');
    z = tu(z, loese(z, 's1', 900));
    const o = JSON.stringify(buchstabensalat.oeffentlich(z));
    expect(o).not.toContain('"wort"');
    expect(o).toContain(`"gesucht":"${z.aufgaben.s1![0]!.wort}"`);
    expect(o).not.toContain(`"gesucht":"${z.aufgaben.s1![1]!.wort}"`);
  });

  it('lässt einen entfernten Spieler weg und macht weiter', () => {
    let z = start();
    z = dreiWoerter(z, 's1', [900, 900, 900]);
    z = dreiWoerter(z, 's2', [950, 950, 950]);
    const { zustand, chips } = buchstabensalat.spielerEntfernt(z, 's3', k);
    expect(zustand.schritt).toBe('aufloesung');
    expect(chips).toEqual({ s1: 150, s2: 75 });
  });

  it('läuft mit Zufallsaktionen von Bots immer bis zum Ende', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const leute = spielerListe(3 + (seed % 10));
      const zufall = new Zufall(seed);
      let z = buchstabensalat.start(
        { spieler: leute, modus: seed % 2 ? 'einHandy' : 'lobby' },
        [],
        zufall,
      );
      for (let i = 0; i < 3000 && !buchstabensalat.fertig(z); i += 1) {
        const e = buchstabensalat.reduce(
          z,
          buchstabensalat.zufallsAktion(z, kontext(leute), zufall),
          kontext(leute),
        );
        if (e.ok) z = e.wert.zustand;
      }
      expect(buchstabensalat.fertig(z)).toBe(true);
    }
  });

  it('hat am einen Handy ab 6 Spielern nur 2 Aufgaben (Wahl des Nutzers), in der Lobby immer 3', () => {
    const sechs = spielerListe(6);
    const z = buchstabensalat.start({ spieler: sechs, modus: 'einHandy' }, [], new Zufall(1));
    expect(anzahlAufgaben(z)).toBe(2);
    expect(z.aufgaben['s1']!.map((a) => a.wort.length)).toEqual([4, 5]);
    const fuenf = buchstabensalat.start(
      { spieler: spielerListe(5), modus: 'einHandy' },
      [],
      new Zufall(1),
    );
    expect(anzahlAufgaben(fuenf)).toBe(3);
    const lobby = buchstabensalat.start({ spieler: sechs, modus: 'lobby' }, [], new Zufall(1));
    expect(anzahlAufgaben(lobby)).toBe(3);
  });
});

describe('Buchstabensalat: Schwierigkeit (DECISIONS.md „Schwierigkeit: Spielstart, 18+-Schalter und Skill-Spiele“)', () => {
  it('legt bei Leicht kürzere und bei Schwer längere Wörter, für jeden Spieler', () => {
    const zwoelf = spielerListe(12);
    for (const [schwierigkeit, laengen] of [
      [1, [4, 4, 5]],
      [2, [4, 5, 6]],
      [3, [5, 6, 7]],
    ] as const) {
      const z = buchstabensalat.start(
        { spieler: zwoelf.slice(0, 5), modus: 'einHandy', schwierigkeit },
        [],
        new Zufall(7),
      );
      for (const s of zwoelf.slice(0, 5)) {
        expect(z.aufgaben[s.id]!.map((a) => [...a.wort].length)).toEqual(laengen);
      }
    }
  });
});
