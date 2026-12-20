import type { BasisAktion } from '../../engine/minispiel';
import { kontext, ok, spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import {
  buchstabensalat,
  type BuchstabensalatAktion,
  type BuchstabensalatZustand,
  istLoesung,
  laengen,
  mische,
  PRUEFWOERTER,
  RAETSELWOERTER,
  schnellste,
} from './logic';

type Aktion = BuchstabensalatAktion | BasisAktion;
const spieler = spielerListe(3);
const start = (modus: 'einHandy' | 'lobby' = 'einHandy', leute = spieler, seed = 1) =>
  buchstabensalat.start({ spieler: leute, modus }, [], new Zufall(seed));

const aufgabe = (z: BuchstabensalatZustand, id: string) => z.durchgaenge[z.aktuell]!.aufgaben[id]!;
const loese = (z: BuchstabensalatZustand, id: string, zeitMs: number): Aktion => ({
  typ: 'geloest',
  spieler: id,
  eingabe: aufgabe(z, id).wort,
  zeitMs,
});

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

  it('Ein Handy: bis 6 Spieler 2 Durchgänge (5 und 6 Buchstaben), ab 7 einer (6)', () => {
    expect(laengen(3, 'einHandy')).toEqual([5, 6]);
    expect(laengen(6, 'einHandy')).toEqual([5, 6]);
    expect(laengen(7, 'einHandy')).toEqual([6]);
    expect(laengen(12, 'lobby')).toEqual([4, 5, 6, 7, 8]);
  });

  it('gibt im Ein-Handy-Modus jedem ein eigenes Wort gleicher Länge, nie doppelt', () => {
    const zwoelf = spielerListe(12);
    const z = start('einHandy', zwoelf);
    expect(z.durchgaenge).toHaveLength(1);
    const woerter = Object.values(z.durchgaenge[0]!.aufgaben).map((a) => a.wort);
    expect(new Set(woerter).size).toBe(12);
    for (const w of woerter) expect(w).toHaveLength(6);
    const drei = start();
    const alle = drei.durchgaenge.flatMap((d) => Object.values(d.aufgaben).map((a) => a.wortId));
    expect(new Set(alle).size).toBe(6);
  });

  it('gibt in der Lobby allen dasselbe Wort', () => {
    const z = start('lobby');
    expect(z.durchgaenge.map((d) => d.laenge)).toEqual([4, 5, 6, 7, 8]);
    for (const d of z.durchgaenge)
      expect(new Set(Object.values(d.aufgaben).map((a) => a.wort)).size).toBe(1);
  });

  it('wertet pro Durchgang den Schnellsten mit +60', () => {
    let z = start();
    z = spieleRunde(buchstabensalat, z, spieler, [
      loese(z, 's1', 9000),
      loese(z, 's2', 7000),
      { typ: 'zeitAbgelaufen', spieler: 's3' },
    ]).zustand;
    expect(z.aktuell).toBe(1);
    const { zustand, chips } = spieleRunde(buchstabensalat, z, spieler, [
      loese(z, 's1', 4000),
      loese(z, 's2', 8000),
      loese(z, 's3', 6000),
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(chips).toEqual({ s2: 60, s1: 60 });
    expect(zustand.chips).toEqual({ s2: 60, s1: 60 });
    expect(buchstabensalat.statistik(zustand)).toEqual({
      s1: { skillSiege: 1 },
      s2: { skillSiege: 1 },
    });
    const fertig = spieleRunde(buchstabensalat, zustand, spieler, [{ typ: 'weiter' }]).zustand;
    expect(buchstabensalat.fertig(fertig)).toBe(true);
  });

  it('gibt bei gleicher Zeit an der Spitze keinem den Bonus', () => {
    expect(
      schnellste({
        a: { eingabe: 'X', zeitMs: 3000 },
        b: { eingabe: 'X', zeitMs: 3000 },
        c: null,
      }),
    ).toEqual([]);
    expect(schnellste({ a: null })).toEqual([]);
  });

  it('lehnt ungültige Wörter, fremde Buchstaben und ungültige Zeiten ab', () => {
    const z = start();
    const k = kontext(spieler);
    const steine = aufgabe(z, 's1').steine.join('');
    expect(
      buchstabensalat.reduce(z, { typ: 'geloest', spieler: 's1', eingabe: steine, zeitMs: 10 }, k),
    ).toEqual({ ok: false, grund: 'kein-wort' });
    expect(
      buchstabensalat.reduce(z, { typ: 'geloest', spieler: 's1', eingabe: 'HUND', zeitMs: 10 }, k)
        .ok,
    ).toBe(false);
    expect(buchstabensalat.reduce(z, { ...loese(z, 's1', 10), zeitMs: -5 } as Aktion, k).ok).toBe(
      false,
    );
    const nach = ok(buchstabensalat.reduce(z, loese(z, 's1', 10), k)).zustand;
    expect(buchstabensalat.reduce(nach, loese(z, 's1', 10), k).ok).toBe(false);
  });

  it('zeigt das gesuchte Wort nie unter dem geheimen Schlüssel, nach der Wertung als „gesucht“', () => {
    let z = start();
    expect(JSON.stringify(buchstabensalat.oeffentlich(z))).not.toContain('"wort"');
    expect(JSON.stringify(buchstabensalat.oeffentlich(z))).not.toContain('"gesucht"');
    const wort = aufgabe(z, 's1').wort;
    z = spieleRunde(buchstabensalat, z, spieler, [
      loese(z, 's1', 900),
      loese(z, 's2', 950),
      loese(z, 's3', 990),
    ]).zustand;
    const o = JSON.stringify(buchstabensalat.oeffentlich(z));
    expect(o).not.toContain('"wort"');
    expect(o).toContain(`"gesucht":"${wort}"`);
  });

  it('lässt einen entfernten Spieler weg und macht weiter', () => {
    let z = start();
    z = spieleRunde(buchstabensalat, z, spieler, [
      loese(z, 's1', 900),
      loese(z, 's2', 950),
    ]).zustand;
    const { zustand } = buchstabensalat.spielerEntfernt(z, 's3', kontext(spieler));
    expect(zustand.aktuell).toBe(1);
    expect(buchstabensalat.schritt(zustand).offen).toEqual(['s1', 's2']);
  });

  it('läuft mit Zufallsaktionen von Bots immer bis zum Ende', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const leute = spielerListe(3 + (seed % 10));
      const zufall = new Zufall(seed);
      let z = buchstabensalat.start(
        { spieler: leute, modus: seed % 2 ? 'einHandy' : 'lobby' },
        [],
        zufall,
      );
      for (let i = 0; i < 300 && !buchstabensalat.fertig(z); i += 1) {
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
});
