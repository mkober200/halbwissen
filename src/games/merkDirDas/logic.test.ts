import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { BasisAktion } from '../../engine/minispiel';
import { kontext, ok, spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import {
  merkDirDas,
  type MerkDirDasAktion,
  type MerkDirDasZustand,
  neueAufgabe,
  schnellste,
  SYMBOLE,
  waehlbar,
} from './logic';

type Aktion = MerkDirDasAktion | BasisAktion;
const spieler = spielerListe(3);
const start = (modus: 'einHandy' | 'lobby' = 'einHandy', seed = 1): MerkDirDasZustand =>
  merkDirDas.start({ spieler, modus }, [], new Zufall(seed));

const aufgabe = (z: MerkDirDasZustand, id: string) => z.durchgaenge[z.aktuell]!.aufgaben[id]!;
const richtig = (z: MerkDirDasZustand, id: string, zeitMs: number): Aktion => ({
  typ: 'antwort',
  spieler: id,
  wahl: aufgabe(z, id).loesung,
  zeitMs,
});
const falsch = (z: MerkDirDasZustand, id: string): Aktion => ({
  typ: 'antwort',
  spieler: id,
  wahl: waehlbar(aufgabe(z, id)).find((s) => s !== aufgabe(z, id).loesung)!,
  zeitMs: 100,
});

describe('Merk dir das (SPEC 6.21, DECISIONS.md)', () => {
  it('hat ein Symbol-Set mit eindeutigen IDs, Symbolen und Namen', () => {
    expect(SYMBOLE.length).toBeGreaterThanOrEqual(200);
    for (const feld of ['id', 'symbol', 'name'] as const) {
      expect(new Set(SYMBOLE.map((s) => s[feld])).size).toBe(SYMBOLE.length);
    }
  });

  it('lädt für jedes Symbol genau das passende Phosphor-Icon', () => {
    const karte = readFileSync(join(__dirname, 'ui/symbolset.ts'), 'utf8');
    const geladen = [...karte.matchAll(/^ {2}(\w+): /gm)].map((m) => m[1]);
    expect(geladen.sort()).toEqual(SYMBOLE.map((s) => s.symbol).sort());
  });

  it('„Neu“: 12 gemischte Symbole, genau eines ausgetauscht, das ist die Lösung', () => {
    const zufall = new Zufall(5);
    for (let i = 0; i < 200; i += 1) {
      const a = neueAufgabe('neu', zufall);
      expect(a.vorher).toHaveLength(12);
      expect(a.nachher).toHaveLength(12);
      expect(new Set(a.vorher).size).toBe(12);
      const neu = a.nachher.filter((id) => !a.vorher.includes(id));
      expect(neu).toEqual([a.loesung]);
      expect(a.optionen).toEqual([]);
    }
  });

  it('„Fehlt“: 11 Symbole, 4 Möglichkeiten, genau eine fehlt wirklich', () => {
    const zufall = new Zufall(6);
    for (let i = 0; i < 200; i += 1) {
      const a = neueAufgabe('fehlt', zufall);
      expect(a.nachher).toHaveLength(11);
      expect(a.vorher.filter((id) => !a.nachher.includes(id))).toEqual([a.loesung]);
      expect(a.optionen).toHaveLength(4);
      expect(a.optionen).toContain(a.loesung);
      expect(a.optionen.filter((id) => !a.nachher.includes(id))).toEqual([a.loesung]);
    }
  });

  it('gibt im Ein-Handy-Modus jedem eine eigene Aufgabe derselben Variante', () => {
    for (let seed = 1; seed < 30; seed += 1) {
      const z = start('einHandy', seed);
      expect(z.durchgaenge).toHaveLength(1);
      const aufgaben = Object.values(z.durchgaenge[0]!.aufgaben);
      expect(aufgaben).toHaveLength(3);
      expect(new Set(aufgaben.map((a) => a.variante)).size).toBe(1);
      expect(new Set(aufgaben.map((a) => a.vorher.join())).size).toBe(3);
    }
  });

  it('spielt in der Lobby 3 Durchgänge mit derselben Aufgabe für alle', () => {
    const z = start('lobby');
    expect(z.durchgaenge).toHaveLength(3);
    for (const d of z.durchgaenge) expect(new Set(Object.values(d.aufgaben)).size).toBe(1);
  });

  it('Ein Handy: nur der Schnellste mit richtiger Lösung bekommt +100', () => {
    let z = start();
    const [a, b, c] = ['s1', 's2', 's3'];
    z = spieleRunde(merkDirDas, z, spieler, [richtig(z, a!, 2500)]).zustand;
    expect(merkDirDas.schritt(z).offen).toEqual(['s2', 's3']);
    // Falsch ist raus, auch wenn es schneller war.
    const { zustand, chips } = spieleRunde(merkDirDas, z, spieler, [
      falsch(z, b!),
      richtig(z, c!, 1800),
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(chips).toEqual({ s3: 100 });
    expect(merkDirDas.statistik(zustand)).toEqual({ s3: { skillSiege: 1 } });
    const fertig = spieleRunde(merkDirDas, zustand, spieler, [{ typ: 'weiter' }]).zustand;
    expect(merkDirDas.fertig(fertig)).toBe(true);
  });

  it('gibt bei gleicher Zeit an der Spitze keinem den Bonus', () => {
    expect(
      schnellste({
        a: { wahl: 'x', zeitMs: 900, richtig: true },
        b: { wahl: 'x', zeitMs: 900, richtig: true },
        c: { wahl: 'y', zeitMs: 1500, richtig: true },
      }),
    ).toEqual([]);
    expect(schnellste({ a: null, b: { wahl: 'x', zeitMs: 1, richtig: false } })).toEqual([]);
  });

  it('wertet keine Eingabe wie falsch: niemand richtig heißt keine Chips', () => {
    const z = start();
    const { zustand, chips } = spieleRunde(
      merkDirDas,
      z,
      spieler,
      spieler.map((s) => ({ typ: 'zeitAbgelaufen', spieler: s.id }) as Aktion),
    );
    expect(zustand.schritt).toBe('aufloesung');
    expect(chips).toEqual({});
  });

  it('Lobby: pro Durchgang der Schnellste +100', () => {
    let z = start('lobby');
    let summe: Record<string, number> = {};
    for (let i = 0; i < 3; i += 1) {
      const e = spieleRunde(merkDirDas, z, spieler, [
        richtig(z, 's1', 1000 + i),
        richtig(z, 's2', 1500 - i * 400),
        falsch(z, 's3'),
      ]);
      z = e.zustand;
      summe = { ...summe, ...Object.fromEntries(Object.entries(e.chips)) };
    }
    expect(z.schritt).toBe('aufloesung');
    expect(z.chips).toEqual({ s1: 200, s2: 100 });
  });

  it('lehnt Symbole ab, die man gar nicht antippen kann, und ungültige Zeiten', () => {
    const z = start();
    const k = kontext(spieler);
    expect(
      merkDirDas.reduce(z, { typ: 'antwort', spieler: 's1', wahl: 'md-999', zeitMs: 10 }, k).ok,
    ).toBe(false);
    expect(merkDirDas.reduce(z, { ...richtig(z, 's1', 10), zeitMs: -1 } as Aktion, k).ok).toBe(
      false,
    );
    const nach = ok(merkDirDas.reduce(z, richtig(z, 's1', 10), k)).zustand;
    expect(merkDirDas.reduce(nach, richtig(z, 's1', 10), k).ok).toBe(false);
  });

  it('zeigt die Lösung nie unter dem geheimen Schlüssel, nach der Wertung als „richtig“', () => {
    let z = start();
    expect(JSON.stringify(merkDirDas.oeffentlich(z))).not.toContain('"loesung"');
    expect(JSON.stringify(merkDirDas.oeffentlich(z))).not.toContain('"richtig":"');
    z = spieleRunde(merkDirDas, z, spieler, [
      richtig(z, 's1', 900),
      richtig(z, 's2', 950),
      richtig(z, 's3', 990),
    ]).zustand;
    const oeffentlich = JSON.stringify(merkDirDas.oeffentlich(z));
    expect(oeffentlich).not.toContain('"loesung"');
    expect(oeffentlich).toContain(`"richtig":"${aufgabe(z, 's1').loesung}"`);
  });

  it('lässt einen entfernten Spieler weg und macht weiter', () => {
    let z = start();
    z = spieleRunde(merkDirDas, z, spieler, [richtig(z, 's1', 900), richtig(z, 's2', 950)]).zustand;
    const { zustand, chips } = merkDirDas.spielerEntfernt(z, 's3', kontext(spieler));
    expect(zustand.schritt).toBe('aufloesung');
    expect(chips).toEqual({ s1: 100 });
  });

  it('läuft mit Zufallsaktionen von Bots immer bis zum Ende', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const leute = spielerListe(3 + (seed % 10));
      const zufall = new Zufall(seed);
      let z = merkDirDas.start(
        { spieler: leute, modus: seed % 2 ? 'einHandy' : 'lobby' },
        [],
        zufall,
      );
      for (let i = 0; i < 300 && !merkDirDas.fertig(z); i += 1) {
        const e = merkDirDas.reduce(
          z,
          merkDirDas.zufallsAktion(z, kontext(leute), zufall),
          kontext(leute),
        );
        if (e.ok) z = e.wert.zustand;
      }
      expect(merkDirDas.fertig(z)).toBe(true);
    }
  });
});
