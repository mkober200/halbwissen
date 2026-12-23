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
/** Index der Kachel mit diesem Platz. */
const kachel = (z: KnappDanebenZustand, rang: number) => z.raenge.indexOf(rang);
const tippe = (z: KnappDanebenZustand, rang: number) =>
  tu(z, { typ: 'tippen', spieler: dran(z), kachel: kachel(z, rang) });
const aussteigen = (z: KnappDanebenZustand) => tu(z, { typ: 'aussteigen', spieler: dran(z) });

describe('Knapp daneben', () => {
  it('mischt 13 Kacheln und hält die Plätze geheim', () => {
    const z = neu();
    expect(z.kacheln).toHaveLength(13);
    expect([...z.raenge].sort((a, b) => a - b)).toEqual(liste.eintraege.map((p) => p.rang));
    expect(z.kacheln[0]).toBe(`Ding ${z.raenge[0]}`);
    const sicht = JSON.stringify(ansicht(z));
    expect(sicht).not.toContain('raenge');
    expect(sicht).not.toContain('"liste"');
    expect(ansicht(z).kacheln.every((kk) => kk.rang === null && kk.art === null)).toBe(true);
  });

  it('Treffer füllt den Beutel und stellt hinten an, jeder Treffer bringt 5 mehr', () => {
    expect([1, 2, 10].map(wertDesTreffers)).toEqual([25, 30, 70]);
    let z = neu();
    const [a, b, c] = z.reihe;
    z = tippe(z, 4).zustand;
    expect(z.beutel[a!]).toBe(25);
    expect(z.reihe).toEqual([b, c, a]);
    z = tippe(z, 1).zustand;
    expect(z.beutel[b!]).toBe(30);
    const sicht = ansicht(z);
    expect(sicht.gefunden).toBe(2);
    expect(sicht.naechsterWert).toBe(35);
    expect(sicht.kacheln[kachel(z, 4)]).toMatchObject({ rang: 4, art: 'treffer', von: a });
  });

  it('Niete leert den Beutel und wirft raus, Aussteigen sichert ihn', () => {
    let z = neu();
    const [a, b, c] = z.reihe;
    z = tippe(z, 1).zustand; // a 25
    z = tippe(z, 2).zustand; // b 30
    z = tippe(z, 3).zustand; // c 35
    z = tippe(z, 11).zustand; // a Niete
    expect(z.status[a!]).toBe('niete');
    expect(z.reihe).toEqual([b, c]);
    expect(ansicht(z).kacheln[kachel(z, 11)]).toMatchObject({ art: 'niete', von: a });
    z = aussteigen(z).zustand; // b sichert 30
    expect(z.status[b!]).toBe('ausgestiegen');
    const ende = tippe(z, 12); // c Niete, niemand mehr drin
    expect(ende.zustand.schritt).toBe('aufloesung');
    expect(ende.chips).toEqual({ [b!]: 30 });
    expect(ende.zustand.ergebnis?.posten).toEqual({
      [b!]: [{ art: 'treffer', betrag: 30, anzahl: 1 }],
    });
    expect(postenAbweichung(ende.chips, ende.zustand.ergebnis!.posten)).toBeNull();
    // In der Auflösung sind alle Kacheln offen.
    expect(ansicht(ende.zustand).kacheln.every((kk) => kk.rang !== null)).toBe(true);
  });

  it('endet, wenn alle 10 Treffer gefunden sind; wer drin ist, behält seinen Beutel', () => {
    let z = neu();
    const [a, b, c] = z.reihe;
    for (let rang = 1; rang <= 9; rang += 1) z = tippe(z, rang).zustand;
    const ende = tippe(z, 10);
    expect(ende.zustand.schritt).toBe('aufloesung');
    // a: 1., 4., 7., 10. Treffer; b: 2., 5., 8.; c: 3., 6., 9.
    const w = wertDesTreffers;
    expect(ende.chips).toEqual({
      [a!]: w(1) + w(4) + w(7) + w(10),
      [b!]: w(2) + w(5) + w(8),
      [c!]: w(3) + w(6) + w(9),
    });
    expect(ok(versuch(ende.zustand, { typ: 'weiter' })).zustand.schritt).toBe('fertig');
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
    expect(z.reihe).not.toContain(a);
  });

  it('lehnt ungültige Züge ab', () => {
    let z = neu();
    const [, b] = z.reihe;
    expect(versuch(z, { typ: 'tippen', spieler: b!, kachel: 0 }).ok).toBe(false);
    expect(versuch(z, { typ: 'tippen', spieler: dran(z), kachel: 13 }).ok).toBe(false);
    expect(versuch(z, { typ: 'tippen', spieler: dran(z), kachel: -1 }).ok).toBe(false);
    z = tu(z, { typ: 'tippen', spieler: dran(z), kachel: 0 }).zustand;
    expect(versuch(z, { typ: 'tippen', spieler: dran(z), kachel: 0 }).ok).toBe(false);
    expect(versuch(z, { typ: 'weiter' }).ok).toBe(false);
  });

  it('Spieler weg: fällt aus der Reihe; ist niemand mehr drin, wird aufgelöst', () => {
    let z = neu();
    const [a, b, c] = z.reihe;
    z = tippe(z, 1).zustand; // a 25
    z = knappDaneben.spielerEntfernt(z, b!, k).zustand;
    expect(z.reihe).toEqual([c, a]);
    z = aussteigen(z).zustand; // c
    const ende = knappDaneben.spielerEntfernt(z, a!, k);
    expect(ende.zustand.schritt).toBe('aufloesung');
    expect(ende.chips).toEqual({});
  });

  it('Lobby: Plätze verdeckter Kacheln verlassen den Host nicht', () => {
    let z = neu('lobby');
    z = tippe(z, 2).zustand;
    const lokal = knappDaneben.lokal!(z, leute[1]!.id);
    expect(lokal.liste?.eintraege).toEqual([]);
    const k2 = kachel(z, 2);
    expect(lokal.raenge[k2]).toBe(2);
    expect(lokal.raenge.filter((r) => r !== 0)).toEqual([2]);
    expect(lokal.kacheln).toEqual(z.kacheln);
    const zug = knappDaneben.zug!(z, dran(z));
    expect(zug).toEqual({ name: 'tippen-1', timerMs: KNAPP_DANEBEN.zugMs });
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
      expect(summe).toBeLessThanOrEqual(475);
      expect(summe).toBeGreaterThanOrEqual(0);
    }
  });
});
