import type { BasisAktion } from '../../engine/minispiel';
import { REAKTION } from '../../engine/scoring';
import { kontext, ok, spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import {
  type Duell,
  duellSieger,
  istFehlstart,
  loseDuelle,
  reaktion,
  type ReaktionAktion,
  type ReaktionZustand,
  wartezeit,
  werteDurchgang,
  type Durchgang,
} from './logic';

type Aktion = ReaktionAktion | BasisAktion;

const start = (anzahl = 4, seed = 1): ReaktionZustand =>
  reaktion.start({ spieler: spielerListe(anzahl), modus: 'einHandy' }, [], new Zufall(seed));

const duell = (z: ReaktionZustand): Duell => z.duelle[z.aktuell]!;

/** Alle Wettenden des laufenden Duells setzen nichts. */
const ohneWetten = (z: ReaktionZustand): Aktion[] =>
  duell(z).wettende.map((id) => ({ typ: 'wette', spieler: id, auf: null, einsatz: 0 }));

/** Ein Durchgang: `sieger` tippt nach 250 ms, der andere gar nicht. */
const durchgang = (z: ReaktionZustand, sieger: string): Aktion[] => {
  const d = duell(z);
  const anderer = sieger === d.a ? d.b : d.a;
  return [
    { typ: 'reaktion', spieler: sieger, zeitMs: 250 },
    { typ: 'reaktion', spieler: anderer, zeitMs: null },
  ];
};

describe('Reaktion (SPEC 6.15, DECISIONS.md)', () => {
  it('zählt Tippen vor dem Signal oder unter 100 ms als Fehlstart', () => {
    expect(istFehlstart(-500)).toBe(true);
    expect(istFehlstart(0)).toBe(true);
    expect(istFehlstart(99)).toBe(true);
    expect(istFehlstart(100)).toBe(false);
    expect(istFehlstart(null)).toBe(false);
  });

  it('wertet einen Durchgang: schneller gewinnt, Fehlstart verliert, sonst keiner', () => {
    expect(werteDurchgang('a', 'b', { a: 200, b: 300 })).toMatchObject({
      sieger: 'a',
      grund: 'schneller',
    });
    expect(werteDurchgang('a', 'b', { a: 200, b: null })).toMatchObject({ sieger: 'a' });
    expect(werteDurchgang('a', 'b', { a: null, b: 400 })).toMatchObject({ sieger: 'b' });
    expect(werteDurchgang('a', 'b', { a: 50, b: null })).toMatchObject({
      sieger: 'b',
      grund: 'fehlstart',
    });
    expect(werteDurchgang('a', 'b', { a: 150, b: -20 })).toMatchObject({
      sieger: 'a',
      grund: 'fehlstart',
    });
    expect(werteDurchgang('a', 'b', { a: -1, b: 20 })).toMatchObject({
      sieger: null,
      grund: 'keiner',
    });
    expect(werteDurchgang('a', 'b', { a: null, b: null }).sieger).toBeNull();
    expect(werteDurchgang('a', 'b', { a: 300, b: 300 }).sieger).toBeNull();
  });

  it('zieht Wartezeiten zwischen 1,5 und 5 s in Zehnerschritten', () => {
    const zufall = new Zufall(7);
    for (let i = 0; i < 500; i += 1) {
      const w = wartezeit(zufall);
      expect(w).toBeGreaterThanOrEqual(REAKTION.wartenMinMs);
      expect(w).toBeLessThanOrEqual(REAKTION.wartenMaxMs);
      expect(w % 10).toBe(0);
    }
  });

  it('lost 2 Duelle aus, bei 4 und mehr Spielern mit 4 verschiedenen Duellanten', () => {
    for (let seed = 1; seed < 50; seed += 1) {
      const ids = spielerListe(6).map((s) => s.id);
      const duelle = loseDuelle(ids, new Zufall(seed));
      expect(duelle).toHaveLength(2);
      expect(new Set(duelle.flat()).size).toBe(4);
    }
  });

  it('lässt bei 3 Spielern im zweiten Duell den Übrigen antreten', () => {
    for (let seed = 1; seed < 50; seed += 1) {
      const ids = spielerListe(3).map((s) => s.id);
      const [erstes, zweites] = loseDuelle(ids, new Zufall(seed));
      const uebrig = ids.find((id) => !erstes!.includes(id));
      expect(zweites).toContain(uebrig);
      expect(zweites![0]).not.toBe(zweites![1]);
    }
  });

  it('lässt nur die Nicht-Duellanten wetten, geheim und mit dem Wett-Timer', () => {
    const z = start();
    const d = duell(z);
    expect(d.wettende).toHaveLength(2);
    expect(d.wettende).not.toContain(d.a);
    expect(d.wettende).not.toContain(d.b);
    expect(reaktion.schritt(z)).toMatchObject({ name: 'wetten', geheim: true, timerMs: 30_000 });
    const falsch = reaktion.reduce(
      z,
      { typ: 'wette', spieler: d.a, auf: d.b, einsatz: 50 },
      kontext(spielerListe(4)),
    );
    expect(falsch.ok).toBe(false);
    // Nur auf einen der beiden Duellanten.
    const fremd = reaktion.reduce(
      z,
      { typ: 'wette', spieler: d.wettende[0]!, auf: d.wettende[1]!, einsatz: 50 },
      kontext(spielerListe(4)),
    );
    expect(fremd).toEqual({ ok: false, grund: 'ziel-ungueltig' });
  });

  it('spielt Best of 3: Sieger +150, Wetten doppelt oder nichts', () => {
    const spieler = spielerListe(4);
    let z = start();
    const d = duell(z);
    const [w1, w2] = d.wettende as [string, string];
    const wetten: Aktion[] = [
      { typ: 'wette', spieler: w1, auf: d.a, einsatz: 200 },
      { typ: 'wette', spieler: w2, auf: d.b, einsatz: 100 },
    ];
    z = spieleRunde(reaktion, z, spieler, wetten).zustand;
    expect(z.schritt).toBe('duell');
    expect(reaktion.schritt(z)).toMatchObject({ name: 'duell', offen: [d.a, d.b] });
    z = spieleRunde(reaktion, z, spieler, durchgang(z, d.a)).zustand;
    z = spieleRunde(reaktion, z, spieler, durchgang(z, d.b)).zustand;
    expect(z.schritt).toBe('duell');
    const { zustand, chips } = spieleRunde(reaktion, z, spieler, durchgang(z, d.a));
    expect(zustand.schritt).toBe('ergebnis');
    expect(duell(zustand).sieger).toBe(d.a);
    expect(chips).toEqual({ [d.a]: 150, [w1]: 200, [w2]: -100 });
  });

  it('beendet das Duell nach 2 gewonnenen Durchgängen', () => {
    const spieler = spielerListe(4);
    let z = start();
    z = spieleRunde(reaktion, z, spieler, ohneWetten(z)).zustand;
    const d = duell(z);
    z = spieleRunde(reaktion, z, spieler, durchgang(z, d.b)).zustand;
    const { zustand, chips } = spieleRunde(reaktion, z, spieler, durchgang(z, d.b));
    expect(duell(zustand).durchgaenge).toHaveLength(2);
    expect(chips).toEqual({ [d.b]: 150 });
  });

  it('wiederholt Durchgänge ohne Sieger, höchstens bis 6 Durchgänge; ohne Sieger zählen die Wetten nicht', () => {
    const spieler = spielerListe(4);
    let z = start();
    const d = duell(z);
    const [w1, w2] = d.wettende as [string, string];
    z = spieleRunde(reaktion, z, spieler, [
      { typ: 'wette', spieler: w1, auf: d.a, einsatz: 100 },
      { typ: 'wette', spieler: w2, auf: d.b, einsatz: 100 },
    ]).zustand;
    const keiner: Aktion[] = [
      { typ: 'zeitAbgelaufen', spieler: d.a },
      { typ: 'zeitAbgelaufen', spieler: d.b },
    ];
    // 1:0, 1:1, dann vier Durchgänge, in denen keiner tippt.
    z = spieleRunde(reaktion, z, spieler, durchgang(z, d.a)).zustand;
    z = spieleRunde(reaktion, z, spieler, durchgang(z, d.b)).zustand;
    for (let i = 0; i < 3; i += 1) {
      z = spieleRunde(reaktion, z, spieler, keiner).zustand;
      expect(z.schritt).toBe('duell');
    }
    const { zustand, chips } = spieleRunde(reaktion, z, spieler, keiner);
    expect(zustand.schritt).toBe('ergebnis');
    expect(duell(zustand).durchgaenge).toHaveLength(REAKTION.durchgaengeMax);
    expect(duell(zustand).sieger).toBeNull();
    expect(chips).toEqual({});
  });

  it('gibt nach allen Durchgängen dem den Sieg, der mehr gewonnen hat', () => {
    const d: Duell = {
      a: 'a',
      b: 'b',
      wettende: [],
      wetten: {},
      wartezeiten: [],
      reaktionen: {},
      sieger: null,
      chips: null,
      durchgaenge: [
        { sieger: 'a', grund: 'schneller', zeiten: {} },
        ...Array.from({ length: 5 }, () => ({
          sieger: null,
          grund: 'keiner' as const,
          zeiten: {},
        })),
      ],
    };
    expect(duellSieger(d)).toBe('a');
    expect(duellSieger({ ...d, durchgaenge: d.durchgaenge.slice(0, 3) })).toBeUndefined();
  });

  it('spielt beide Duelle nacheinander und endet dann', () => {
    const spieler = spielerListe(4);
    let z = start();
    for (let i = 0; i < 2; i += 1) {
      expect(z.aktuell).toBe(i);
      z = spieleRunde(reaktion, z, spieler, ohneWetten(z)).zustand;
      const d = duell(z);
      z = spieleRunde(reaktion, z, spieler, durchgang(z, d.a)).zustand;
      z = spieleRunde(reaktion, z, spieler, durchgang(z, d.a)).zustand;
      expect(reaktion.fertig(z)).toBe(false);
      z = spieleRunde(reaktion, z, spieler, [{ typ: 'weiter' }]).zustand;
    }
    expect(reaktion.fertig(z)).toBe(true);
    expect(Object.values(reaktion.statistik(z)).map((w) => w.skillSiege)).toEqual([1, 1]);
  });

  it('lehnt Meldungen von Nicht-Duellanten, doppelte Meldungen und ungültige Zeiten ab', () => {
    const spieler = spielerListe(4);
    let z = start();
    z = spieleRunde(reaktion, z, spieler, ohneWetten(z)).zustand;
    const d = duell(z);
    const k = kontext(spieler);
    expect(
      reaktion.reduce(z, { typ: 'reaktion', spieler: d.wettende[0]!, zeitMs: 200 }, k).ok,
    ).toBe(false);
    expect(reaktion.reduce(z, { typ: 'reaktion', spieler: d.a, zeitMs: Number.NaN }, k).ok).toBe(
      false,
    );
    const nach = ok(reaktion.reduce(z, { typ: 'reaktion', spieler: d.a, zeitMs: 200 }, k)).zustand;
    expect(reaktion.reduce(nach, { typ: 'reaktion', spieler: d.a, zeitMs: 200 }, k).ok).toBe(false);
  });

  it('zeigt Wetten und Wartezeiten nie im öffentlichen Zustand, die Wetten nach dem Duell schon', () => {
    const spieler = spielerListe(4);
    let z = start();
    const d = duell(z);
    z = spieleRunde(reaktion, z, spieler, [
      { typ: 'wette', spieler: d.wettende[0]!, auf: d.a, einsatz: 100 },
    ]).zustand;
    const vorher = JSON.stringify(reaktion.oeffentlich(z));
    expect(vorher).not.toContain('wartezeiten');
    expect(vorher).not.toContain('"einsatz"');
    z = spieleRunde(reaktion, z, spieler, [
      { typ: 'wette', spieler: d.wettende[1]!, auf: null, einsatz: 0 },
      ...durchgang(z, d.a),
    ]).zustand;
    z = spieleRunde(reaktion, z, spieler, durchgang(z, d.a)).zustand;
    expect(JSON.stringify(reaktion.oeffentlich(z))).toContain('"einsatz":100');
    expect(reaktion.privat(start(), d.wettende[0]!)).toEqual({ eigeneWette: null });
  });

  it('lässt alle das Duell live mitsehen: Signal, wer getippt hat, Ergebnis mit Zeiten', () => {
    type Live = { durchgang: number; signalNachMs: number; getippt: Record<string, number | null> };
    type Offen = { live: Live | null; duelle: { durchgaenge: Durchgang[] }[] };
    const spieler = spielerListe(4);
    let z = start();
    const d = duell(z);
    // Beim Wetten gibt es noch nichts zu sehen.
    expect((reaktion.oeffentlich(z) as Offen).live).toBeNull();
    z = spieleRunde(reaktion, z, spieler, ohneWetten(z)).zustand;
    expect((reaktion.oeffentlich(z) as Offen).live).toEqual({
      durchgang: 0,
      signalNachMs: duell(z).wartezeiten[0],
      getippt: {},
    });
    z = spieleRunde(reaktion, z, spieler, [{ typ: 'reaktion', spieler: d.a, zeitMs: 250 }]).zustand;
    expect((reaktion.oeffentlich(z) as Offen).live!.getippt).toEqual({ [d.a]: 250 });
    expect((reaktion.oeffentlich(z) as { offen: string[] }).offen).toEqual([d.b]);
    z = spieleRunde(reaktion, z, spieler, [{ typ: 'reaktion', spieler: d.b, zeitMs: 400 }]).zustand;
    const offen = reaktion.oeffentlich(z) as Offen;
    expect(offen.live).toEqual({
      durchgang: 1,
      signalNachMs: duell(z).wartezeiten[1],
      getippt: {},
    });
    const erster = { sieger: d.a, grund: 'schneller', zeiten: { [d.a]: 250, [d.b]: 400 } };
    expect(offen.duelle[z.aktuell]!.durchgaenge).toEqual([erster]);
    expect(reaktion.lokal!(z, d.wettende[0]!).duelle[z.aktuell]!.durchgaenge).toEqual([erster]);
    // Die Wartezeit eines späteren Durchgangs kennt niemand vorher.
    expect(JSON.stringify(offen)).not.toContain('wartezeiten');
  });

  it('lässt ein Duell ausfallen, wenn ein Duellant entfernt wird; Wetten darauf verfallen', () => {
    const spieler = spielerListe(4);
    let z = start();
    const d = duell(z);
    z = spieleRunde(reaktion, z, spieler, [
      { typ: 'wette', spieler: d.wettende[0]!, auf: d.a, einsatz: 100 },
    ]).zustand;
    const { zustand, chips } = reaktion.spielerEntfernt(z, d.a, kontext(spieler));
    expect(chips).toBeUndefined();
    expect(zustand.aktuell).toBe(1);
    expect(zustand.schritt).toBe('wetten');
    expect(zustand.duelle[0]!.ausgefallen).toBe(true);
  });

  it('lässt einen entfernten Wettenden weg und macht weiter', () => {
    const spieler = spielerListe(4);
    let z = start();
    const d = duell(z);
    z = spieleRunde(reaktion, z, spieler, [
      { typ: 'wette', spieler: d.wettende[0]!, auf: d.a, einsatz: 100 },
    ]).zustand;
    const { zustand } = reaktion.spielerEntfernt(z, d.wettende[1]!, kontext(spieler));
    expect(zustand.schritt).toBe('duell');
    expect(zustand.aktuell).toBe(0);
  });

  it('endet sofort, wenn nach dem Entfernen kein Duell mehr übrig ist', () => {
    const spieler = spielerListe(3);
    let z = start(3);
    const [erstes, zweites] = z.duelle as [Duell, Duell];
    const gemeinsam = erstes.a === zweites.a || erstes.a === zweites.b ? erstes.a : erstes.b;
    z = reaktion.spielerEntfernt(z, gemeinsam, kontext(spieler)).zustand;
    expect(reaktion.fertig(z)).toBe(true);
    expect(spieleRunde(reaktion, z, spieler, []).chips).toEqual({});
  });

  it('läuft mit Zufallsaktionen von Bots immer bis zum Ende', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const spieler = spielerListe(3 + (seed % 10));
      const zufall = new Zufall(seed);
      let z = reaktion.start({ spieler, modus: 'einHandy' }, [], zufall);
      for (let i = 0; i < 500 && !reaktion.fertig(z); i += 1) {
        const aktion = reaktion.zufallsAktion(z, kontext(spieler), zufall);
        const e = reaktion.reduce(z, aktion, kontext(spieler));
        if (e.ok) z = e.wert.zustand;
      }
      expect(reaktion.fertig(z)).toBe(true);
    }
  });
});
