import type { BasisAktion } from '../../engine/minispiel';
import { postenAbweichung } from '../../engine/posten';
import { KNAPP_DANEBEN } from '../../engine/scoring';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { KdListe } from './inhalt';
import {
  ansicht,
  knappDaneben,
  type KnappDanebenAktion,
  type KnappDanebenZustand,
  wertDesTreffers,
} from './logic';

type Aktion = KnappDanebenAktion | BasisAktion;
const liste: KdListe = {
  id: 'kd-000001',
  titel: 'Die 10 größten Testdinge',
  stand: 2025,
  eintraege: Array.from({ length: 13 }, (_, i) => ({ rang: i + 1, antwort: `Ding ${i + 1}` })),
};
const leute = spielerListe(3);
const neu = (modus: 'einHandy' | 'lobby' = 'einHandy', seed = 1) =>
  knappDaneben.start({ spieler: leute, modus }, [liste], new Zufall(seed));
const k = kontext(leute);
const versuch = (z: KnappDanebenZustand, a: Aktion) => knappDaneben.reduce(z, a, k);
const tu = (z: KnappDanebenZustand, a: Aktion) => ok(versuch(z, a));
const dran = (z: KnappDanebenZustand) => knappDaneben.schritt(z).offen[0]!;
/** Der Tisch, an dem gerade jemand dran ist. */
const T = (z: KnappDanebenZustand) => z.tische[z.tisch]!;
/** Index der Kachel mit diesem Platz am aktuellen Tisch. */
const kachel = (z: KnappDanebenZustand, rang: number) => T(z).raenge.indexOf(rang);
const tippe = (z: KnappDanebenZustand, rang: number) =>
  tu(z, { typ: 'tippen', spieler: dran(z), kachel: kachel(z, rang) });
const aussteigen = (z: KnappDanebenZustand) => tu(z, { typ: 'aussteigen', spieler: dran(z) });

describe('Knapp daneben', () => {
  it('mischt 13 Kacheln und hält die Plätze geheim', () => {
    const z = neu();
    expect(T(z).kacheln).toHaveLength(13);
    expect([...T(z).raenge].sort((a, b) => a - b)).toEqual(liste.eintraege.map((p) => p.rang));
    expect(T(z).kacheln[0]).toBe(`Ding ${T(z).raenge[0]}`);
    const sicht = JSON.stringify(ansicht(z));
    expect(sicht).not.toContain('raenge');
    expect(sicht).not.toContain('"liste"');
    expect(ansicht(z).kacheln.every((kk) => kk.rang === null && kk.art === null)).toBe(true);
  });

  it('Treffer füllt den Beutel und stellt hinten an, jeder Treffer bringt 5 mehr', () => {
    expect([1, 2, 10].map(wertDesTreffers)).toEqual([25, 30, 70]);
    let z = neu();
    const [a, b, c] = T(z).reihe;
    z = tippe(z, 4).zustand;
    expect(z.beutel[a!]).toBe(25);
    expect(T(z).reihe).toEqual([b, c, a]);
    z = tippe(z, 1).zustand;
    expect(z.beutel[b!]).toBe(30);
    const sicht = ansicht(z);
    expect(sicht.gefunden).toBe(2);
    expect(sicht.naechsterWert).toBe(35);
    expect(sicht.kacheln[kachel(z, 4)]).toMatchObject({ rang: 4, art: 'treffer', von: a });
  });

  it('Niete leert den Beutel und wirft raus, Aussteigen sichert ihn', () => {
    let z = neu();
    const [a, b, c] = T(z).reihe;
    z = tippe(z, 1).zustand; // a 25
    z = tippe(z, 2).zustand; // b 30
    z = tippe(z, 3).zustand; // c 35
    z = tippe(z, 11).zustand; // a Niete
    expect(z.status[a!]).toBe('niete');
    expect(T(z).reihe).toEqual([b, c]);
    expect(ansicht(z).kacheln[kachel(z, 11)]).toMatchObject({ art: 'niete', von: a });
    z = aussteigen(z).zustand; // b sichert 30
    expect(z.status[b!]).toBe('ausgestiegen');
    const ende = tippe(z, 12); // c Niete, niemand mehr drin
    expect(ende.zustand.schritt).toBe('aufloesung');
    // b behält als Einziger etwas: 30 aus dem Beutel und +100 als Bester.
    expect(ende.chips).toEqual({ [b!]: 130 });
    expect(ende.zustand.ergebnis?.posten).toEqual({
      [b!]: [
        { art: 'treffer', betrag: 30, anzahl: 1 },
        { art: 'platz', betrag: 100, anzahl: 1 },
      ],
    });
    expect(postenAbweichung(ende.chips, ende.zustand.ergebnis!.posten)).toBeNull();
    // In der Auflösung sind alle Kacheln offen.
    expect(ansicht(ende.zustand).kacheln.every((kk) => kk.rang !== null)).toBe(true);
  });

  it('endet, wenn alle 10 Treffer gefunden sind; wer drin ist, behält seinen Beutel', () => {
    let z = neu();
    const [a, b, c] = T(z).reihe;
    for (let rang = 1; rang <= 9; rang += 1) z = tippe(z, rang).zustand;
    const ende = tippe(z, 10);
    expect(ende.zustand.schritt).toBe('aufloesung');
    // a: 1., 4., 7., 10. Treffer; b: 2., 5., 8.; c: 3., 6., 9.
    const w = wertDesTreffers;
    expect(ende.chips).toEqual({
      [a!]: w(1) + w(4) + w(7) + w(10) + 100, // Bester: +100
      [b!]: w(2) + w(5) + w(8),
      [c!]: w(3) + w(6) + w(9),
    });
    expect(postenAbweichung(ende.chips, ende.zustand.ergebnis!.posten)).toBeNull();
    expect(ok(versuch(ende.zustand, { typ: 'weiter' })).zustand.schritt).toBe('fertig');
  });

  it('+100 bekommt nur, wer am meisten behält; eine Niete zählt nicht', () => {
    let z = neu();
    const [a, b, c] = T(z).reihe;
    z = tippe(z, 1).zustand; // a +25
    z = tippe(z, 2).zustand; // b +30
    z = aussteigen(z).zustand; // c ohne Chips raus
    z = aussteigen(z).zustand; // a sichert 25
    z = tippe(z, 3).zustand; // b +35 → 65
    const ende = tippe(z, 11); // b Niete: Beutel weg
    expect(ende.chips).toEqual({ [a!]: 125 });
    expect(c).toBeDefined();
    expect(b).toBeDefined();
  });

  it('endet, sobald alle drei Nieten aufgedeckt sind, auch wenn noch Treffer verdeckt sind', () => {
    const vier = spielerListe(4);
    const k4 = kontext(vier);
    let z = knappDaneben.start({ spieler: vier, modus: 'einHandy' }, [liste], new Zufall(5));
    const tip = (zz: KnappDanebenZustand, rang: number) =>
      ok(
        knappDaneben.reduce(zz, { typ: 'tippen', spieler: dran(zz), kachel: kachel(zz, rang) }, k4),
      );
    const [a, b, c, d] = T(z).reihe;
    z = tip(z, 1).zustand; // a +25
    z = tip(z, 11).zustand; // b Niete
    z = tip(z, 12).zustand; // c Niete
    const ende = tip(z, 13); // d Niete: alle drei Nieten offen
    expect(ende.zustand.schritt).toBe('aufloesung');
    expect(ende.chips).toEqual({ [a!]: 125 }); // a behält seinen Beutel und ist Bester
    expect([b, c, d].every((id) => ende.zustand.status[id!] === 'niete')).toBe(true);
  });

  it('Zeit um zählt wie Aussteigen', () => {
    let z = neu();
    const a = dran(z);
    z = tippe(z, 5).zustand;
    z = tippe(z, 6).zustand;
    z = tippe(z, 7).zustand;
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: a }).zustand;
    expect(z.status[a]).toBe('ausgestiegen');
    expect(z.zuege.at(-1)).toMatchObject({ ausgang: 'zeit', spieler: a });
    expect(T(z).reihe).not.toContain(a);
  });

  it('lehnt ungültige Züge ab', () => {
    let z = neu();
    const [, b] = T(z).reihe;
    expect(versuch(z, { typ: 'tippen', spieler: b!, kachel: 0 }).ok).toBe(false);
    expect(versuch(z, { typ: 'tippen', spieler: dran(z), kachel: 13 }).ok).toBe(false);
    expect(versuch(z, { typ: 'tippen', spieler: dran(z), kachel: -1 }).ok).toBe(false);
    z = tu(z, { typ: 'tippen', spieler: dran(z), kachel: 0 }).zustand;
    expect(versuch(z, { typ: 'tippen', spieler: dran(z), kachel: 0 }).ok).toBe(false);
    expect(versuch(z, { typ: 'weiter' }).ok).toBe(false);
  });

  it('Spieler weg: fällt aus der Reihe; ist niemand mehr drin, wird aufgelöst', () => {
    let z = neu();
    const [a, b, c] = T(z).reihe;
    z = tippe(z, 1).zustand; // a 25
    z = knappDaneben.spielerEntfernt(z, b!, k).zustand;
    expect(T(z).reihe).toEqual([c, a]);
    z = aussteigen(z).zustand; // c
    const ende = knappDaneben.spielerEntfernt(z, a!, k);
    expect(ende.zustand.schritt).toBe('aufloesung');
    expect(ende.chips).toEqual({});
  });

  it('Lobby: Plätze verdeckter Kacheln verlassen den Host nicht', () => {
    let z = neu('lobby');
    z = tippe(z, 2).zustand;
    const lokal = knappDaneben.lokal!(z, leute[1]!.id);
    expect(lokal.tische[0]!.liste?.eintraege).toEqual([]);
    const k2 = kachel(z, 2);
    expect(lokal.tische[0]!.raenge[k2]).toBe(2);
    expect(lokal.tische[0]!.raenge.filter((r: number) => r !== 0)).toEqual([2]);
    expect(lokal.tische[0]!.kacheln).toEqual(T(z).kacheln);
    const zug = knappDaneben.zug!(z, dran(z));
    expect(zug).toEqual({ name: 'tippen-1', timerMs: KNAPP_DANEBEN.zugMs });
  });

  it('ab 7 Spielern: zwei Listen, Spieler abwechselnd verteilt, Tische abwechselnd dran', () => {
    const sieben = spielerListe(7);
    const k7 = kontext(sieben);
    const zweite: KdListe = { ...liste, id: 'kd-000002', titel: 'Zweite Liste' };
    expect(knappDaneben.inhaltsbedarf(6, 'einHandy')).toBe(1);
    expect(knappDaneben.inhaltsbedarf(7, 'einHandy')).toBe(2);
    let z = knappDaneben.start(
      { spieler: sieben, modus: 'einHandy' },
      [liste, zweite],
      new Zufall(3),
    );
    const ids = sieben.map((s) => s.id);
    expect(z.tische.map((t) => t.spieler)).toEqual([
      [ids[0], ids[2], ids[4], ids[6]],
      [ids[1], ids[3], ids[5]],
    ]);
    expect(ansicht(z).titel).toBe(liste.titel);
    const z7 = (zz: KnappDanebenZustand, rang: number) =>
      ok(
        knappDaneben.reduce(zz, { typ: 'tippen', spieler: dran(zz), kachel: kachel(zz, rang) }, k7),
      ).zustand;
    expect(dran(z)).toBe(ids[0]);
    z = z7(z, 1); // Tisch 1: +25
    expect(z.tisch).toBe(1);
    expect(dran(z)).toBe(ids[1]);
    expect(ansicht(z).titel).toBe('Zweite Liste');
    expect(ansicht(z).naechsterWert).toBe(25); // jede Liste zählt für sich
    z = z7(z, 1); // Tisch 2: +25
    expect(z.tisch).toBe(0);
    expect(dran(z)).toBe(ids[2]);
    expect(ansicht(z).naechsterWert).toBe(30);
    expect(ansicht(z).gefunden).toBe(2);
    expect(ansicht(z).moeglich).toBe(20);
  });

  it('zwei Listen: ist ein Tisch fertig, spielt der andere allein weiter; Bester je Tisch +100', () => {
    const sieben = spielerListe(7);
    const k7 = kontext(sieben);
    const ids = sieben.map((s) => s.id);
    let z = knappDaneben.start(
      { spieler: sieben, modus: 'einHandy' },
      [liste, { ...liste, id: 'kd-000002' }],
      new Zufall(4),
    );
    const tu7 = (zz: KnappDanebenZustand, a: Aktion) => ok(knappDaneben.reduce(zz, a, k7));
    const tip = (zz: KnappDanebenZustand, rang: number) =>
      tu7(zz, { typ: 'tippen', spieler: dran(zz), kachel: kachel(zz, rang) }).zustand;
    // Tisch 2 (3 Spieler) steigt sofort komplett aus, Tisch 1 spielt dazwischen.
    z = tip(z, 1); // ids[0] +25
    z = tu7(z, { typ: 'aussteigen', spieler: dran(z) }).zustand; // ids[1]
    z = tip(z, 2); // ids[2] +30
    z = tu7(z, { typ: 'aussteigen', spieler: dran(z) }).zustand; // ids[3]
    z = tip(z, 3); // ids[4] +35
    z = tu7(z, { typ: 'aussteigen', spieler: dran(z) }).zustand; // ids[5], Tisch 2 leer
    expect(z.tische[1]!.reihe).toEqual([]);
    expect(z.tisch).toBe(0);
    expect(dran(z)).toBe(ids[6]);
    z = tip(z, 4); // ids[6] +40, Tisch 1 bleibt dran
    expect(z.tisch).toBe(0);
    expect(dran(z)).toBe(ids[0]);
    // Alle an Tisch 1 steigen aus.
    let ende = tu7(z, { typ: 'aussteigen', spieler: dran(z) });
    for (let i = 0; i < 3; i += 1)
      ende = tu7(ende.zustand, { typ: 'aussteigen', spieler: dran(ende.zustand) });
    expect(ende.zustand.schritt).toBe('aufloesung');
    // Tisch 1: ids[6] hat 40 und ist Bester (+100); Tisch 2: niemand hat etwas, kein Bonus.
    expect(ende.chips).toEqual({
      [ids[0]!]: 25,
      [ids[2]!]: 30,
      [ids[4]!]: 35,
      [ids[6]!]: 140,
    });
    expect(postenAbweichung(ende.chips, ende.zustand.ergebnis!.posten)).toBeNull();
    // Die Auflösung zeigt die Liste des letzten Zugs.
    expect(ansicht(ende.zustand).tisch).toBe(0);
  });

  it('Bots kommen bei 3 bis 12 Spielern immer zum Ende', () => {
    for (let n = 3; n <= 12; n += 1) {
      const leuteN = spielerListe(n);
      const kN = kontext(leuteN);
      const listen = [liste, { ...liste, id: 'kd-000002' }];
      for (let seed = 1; seed <= 20; seed += 1) {
        const zufall = new Zufall(seed);
        let z = knappDaneben.start({ spieler: leuteN, modus: 'lobby' }, listen, new Zufall(seed));
        let summe = 0;
        for (let i = 0; i < 400 && z.schritt !== 'fertig'; i += 1) {
          const r = knappDaneben.reduce(z, knappDaneben.zufallsAktion(z, kN, zufall), kN);
          if (r.ok) {
            z = r.wert.zustand;
            const chips = r.wert.chips ?? {};
            summe += Object.values(chips).reduce((s2, x) => s2 + x, 0);
            if (r.wert.chips) {
              expect(postenAbweichung(chips, z.ergebnis!.posten)).toBeNull();
            }
          }
        }
        expect(z.schritt).toBe('fertig');
        expect(summe).toBeLessThanOrEqual(575 * z.tische.length);
      }
    }
  });

  it('Bots kommen immer zum Ende (100 Runden)', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const zufall = new Zufall(seed);
      let z = neu('einHandy', seed);
      let summe = 0;
      for (let i = 0; i < 200 && z.schritt !== 'fertig'; i += 1) {
        const r = versuch(z, knappDaneben.zufallsAktion(z, k, zufall));
        if (r.ok) {
          z = r.wert.zustand;
          summe += Object.values(r.wert.chips ?? {}).reduce((s, x) => s + x, 0);
        }
      }
      expect(z.schritt).toBe('fertig');
      expect(summe).toBeLessThanOrEqual(575);
      expect(summe).toBeGreaterThanOrEqual(0);
    }
  });
});
