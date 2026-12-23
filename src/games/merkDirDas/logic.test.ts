import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { BasisAktion } from '../../engine/minispiel';
import { kontext, ok, spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import {
  anzahlAufgaben,
  aktuelleAufgabe,
  aufgabenNummer,
  gesamtzeit,
  merkDirDas,
  type MerkDirDasAktion,
  type MerkDirDasZustand,
  neueAufgabe,
  SYMBOLE,
  waehlbar,
} from './logic';

type Aktion = MerkDirDasAktion | BasisAktion;
const spieler = spielerListe(3);
const k = kontext(spieler);
const mitWetten = (modus: 'einHandy' | 'lobby' = 'einHandy', seed = 1): MerkDirDasZustand =>
  merkDirDas.start({ spieler, modus }, [], new Zufall(seed));
const ohneWette = (id: string): Aktion => ({ typ: 'wette', spieler: id, auf: null, einsatz: 0 });
/** Start, alle wetten nicht: es geht direkt ans Spielen. */
const start = (modus: 'einHandy' | 'lobby' = 'einHandy', seed = 1): MerkDirDasZustand =>
  spieleRunde(
    merkDirDas,
    mitWetten(modus, seed),
    spieler,
    spieler.map((s) => ohneWette(s.id)),
  ).zustand;

const tu = (z: MerkDirDasZustand, a: Aktion) => ok(merkDirDas.reduce(z, a, k)).zustand;
const richtig = (z: MerkDirDasZustand, id: string, zeitMs: number): Aktion => ({
  typ: 'antwort',
  spieler: id,
  wahl: aktuelleAufgabe(z, id)!.loesung,
  zeitMs,
});
const falsch = (z: MerkDirDasZustand, id: string): Aktion => {
  const a = aktuelleAufgabe(z, id)!;
  const schon = z.versuche[id] ?? [];
  return {
    typ: 'antwort',
    spieler: id,
    wahl: waehlbar(a).find((s) => s !== a.loesung && !schon.includes(s))!,
    zeitMs: 100,
  };
};
/** Spielt die 3 Aufgaben eines Spielers mit den angegebenen Zeiten (null = Zeit abgelaufen). */
function dreiAufgaben(z: MerkDirDasZustand, id: string, zeiten: (number | null)[]) {
  for (const t of zeiten) {
    z = tu(z, t === null ? { typ: 'zeitAbgelaufen', spieler: id } : richtig(z, id, t));
  }
  return z;
}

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

  it('„Neu“: 16 Symbole, genau eines ausgetauscht, unten 4 Möglichkeiten mit dem neuen', () => {
    const zufall = new Zufall(5);
    for (let i = 0; i < 200; i += 1) {
      const a = neueAufgabe('neu', zufall, 16);
      expect(a.vorher).toHaveLength(16);
      expect(a.nachher).toHaveLength(16);
      expect(new Set(a.vorher).size).toBe(16);
      expect(a.nachher.filter((id) => !a.vorher.includes(id))).toEqual([a.loesung]);
      expect(a.optionen).toHaveLength(4);
      expect(new Set(a.optionen).size).toBe(4);
      // Alle 4 stehen im neuen Bild, nur eines davon war vorher nicht da.
      for (const id of a.optionen) expect(a.nachher).toContain(id);
      expect(a.optionen.filter((id) => !a.vorher.includes(id))).toEqual([a.loesung]);
      expect(waehlbar(a)).toEqual(a.optionen);
    }
  });

  it('„Was fehlt?“: oben 16 Symbole zum Antippen, unten 15, genau eines fehlt', () => {
    const zufall = new Zufall(6);
    for (let i = 0; i < 200; i += 1) {
      const a = neueAufgabe('fehlt', zufall, 16);
      expect(a.vorher).toHaveLength(16);
      expect(a.nachher).toHaveLength(15);
      expect(a.vorher.filter((id) => !a.nachher.includes(id))).toEqual([a.loesung]);
      // Antippen kann man jedes Symbol der oberen Gruppe (DECISIONS.md „Was fehlt? statt Merk dir das“).
      expect(waehlbar(a)).toEqual(a.vorher);
    }
  });

  it('jede Aufgabe hat gleich viele Symbole: 16 (Mittel)', () => {
    const z = mitWetten();
    for (const aufgaben of Object.values(z.aufgaben)) {
      expect(aufgaben.map((a) => a.vorher.length)).toEqual([16, 16, 16]);
      for (const a of aufgaben) expect(a.nachher).toHaveLength(a.vorher.length - 1);
    }
  });

  it('beginnt mit geheimen Siegerwetten, danach wird gespielt', () => {
    let z = mitWetten();
    expect(merkDirDas.schritt(z)).toMatchObject({ name: 'wetten', geheim: true });
    expect(merkDirDas.schritt(z).offen).toEqual(['s1', 's2', 's3']);
    expect(merkDirDas.reduce(z, richtig(z, 's1', 10), k).ok).toBe(false);
    expect(
      merkDirDas.reduce(z, { typ: 'wette', spieler: 's1', auf: 'sx', einsatz: 50 }, k).ok,
    ).toBe(false);
    z = tu(z, { typ: 'wette', spieler: 's1', auf: 's2', einsatz: 100 });
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: 's2' });
    expect(JSON.stringify(merkDirDas.oeffentlich(z))).not.toContain('"wetten":');
    expect(merkDirDas.privat(z, 's1')).toEqual({ eigeneWette: { auf: 's2', einsatz: 100 } });
    z = tu(z, ohneWette('s3'));
    expect(merkDirDas.schritt(z).name).toBe('spielen');
  });

  it('Ein Handy: jeder spielt seine 3 Aufgaben hintereinander, gleiche Varianten', () => {
    for (let seed = 1; seed < 20; seed += 1) {
      const z = mitWetten('einHandy', seed);
      const listen = Object.values(z.aufgaben);
      expect(listen).toHaveLength(3);
      for (const l of listen) expect(l).toHaveLength(3);
      for (let i = 0; i < 3; i += 1) {
        expect(new Set(listen.map((l) => l[i]!.variante)).size).toBe(1);
        // Seit 22.12.2026 nur noch „Fehlt“ (mit neuen Symbolen war es zu schwer).
        expect(listen[0]![i]!.variante).toBe('fehlt');
        expect(new Set(listen.map((l) => l[i]!.vorher.join())).size).toBe(3);
      }
    }
    let z = start();
    expect(merkDirDas.schritt(z).offen).toEqual(['s1']);
    z = tu(z, richtig(z, 's1', 1000));
    expect(merkDirDas.schritt(z).offen).toEqual(['s1']);
    expect(aufgabenNummer(z, 's1')).toBe(1);
    z = dreiAufgaben(z, 's1', [1000, 1000]);
    expect(merkDirDas.schritt(z).offen).toEqual(['s2']);
  });

  it('Lobby: alle spielen dieselben Aufgaben im Gleichschritt', () => {
    let z = start('lobby');
    expect(z.aufgaben.s1).toBe(z.aufgaben.s2);
    expect(merkDirDas.schritt(z).offen).toEqual(['s1', 's2', 's3']);
    z = tu(z, richtig(z, 's1', 900));
    expect(merkDirDas.schritt(z).offen).toEqual(['s2', 's3']);
    z = tu(z, richtig(z, 's2', 900));
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: 's3' });
    expect(merkDirDas.schritt(z).offen).toEqual(['s1', 's2', 's3']);
  });

  it('falscher Tipp: 5 s Strafe und weiter; beim 2. ist die Aufgabe verloren', () => {
    let z = start();
    z = tu(z, falsch(z, 's1'));
    expect(z.versuche.s1).toHaveLength(1);
    expect(aufgabenNummer(z, 's1')).toBe(0);
    // Dasselbe Symbol zweimal geht nicht.
    expect(
      merkDirDas.reduce(z, { ...falsch(z, 's1'), wahl: z.versuche.s1![0]! } as Aktion, k).ok,
    ).toBe(false);
    z = tu(z, richtig(z, 's1', 4000));
    expect(z.antworten.s1).toEqual([
      { wahl: z.aufgaben.s1![0]!.loesung, zeitMs: 4000, richtig: true, fehler: 1 },
    ]);
    expect(z.versuche.s1).toEqual([]);
    z = tu(z, falsch(z, 's1'));
    z = tu(z, falsch(z, 's1'));
    expect(z.antworten.s1![1]).toMatchObject({ richtig: false, fehler: 2 });
    expect(aufgabenNummer(z, 's1')).toBe(2);
    // Ein Fehler, dann Zeit abgelaufen: genau 30 s.
    z = tu(z, falsch(z, 's1'));
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: 's1' });
    expect(z.antworten.s1![2]).toEqual({ wahl: null, zeitMs: 30000, richtig: false, fehler: 1 });
    // 4 + 5 | 30 | 30
    expect(gesamtzeit(z.antworten.s1!)).toBe(69000);
  });

  it('zählt die Gesamtzeit: richtig + 5 s pro Fehler, verloren oder zu spät genau 30 s; ganz ohne Treffer keine Zeit', () => {
    expect(
      gesamtzeit([
        { wahl: 'a', zeitMs: 2000, richtig: true, fehler: 0 },
        { wahl: 'b', zeitMs: 3000, richtig: false, fehler: 2 },
        { wahl: 'c', zeitMs: 6000, richtig: true, fehler: 1 },
      ]),
    ).toBe(43000);
    const weg = { wahl: null, zeitMs: 30000, richtig: false, fehler: 0 };
    expect(gesamtzeit([weg, weg, weg])).toBe(null);
  });

  it('3 Spieler: Plätze +150, +75, Wetten: richtig doppelt, falsch weg', () => {
    let z = spieleRunde(merkDirDas, mitWetten(), spieler, [
      { typ: 'wette', spieler: 's1', auf: 's3', einsatz: 100 },
      { typ: 'wette', spieler: 's2', auf: 's1', einsatz: 50 },
      { typ: 'wette', spieler: 's3', auf: 's3', einsatz: 200 },
    ]).zustand;
    z = dreiAufgaben(z, 's1', [2000, 3000, 4000]);
    z = dreiAufgaben(z, 's2', [null, null, null]);
    z = dreiAufgaben(z, 's3', [1500, 2000, 2500]);
    expect(z.schritt).toBe('aufloesung');
    expect(z.ergebnis).toMatchObject({
      zeiten: { s1: 9000, s2: null, s3: 6000 },
      erste: ['s3'],
      platz: { s1: 2, s3: 1 },
      chips: { s1: 175, s2: -50, s3: 350 },
    });
    expect(merkDirDas.oeffentlich(z)).toMatchObject({ ergebnis: { gesetzt: z.wetten } });
    expect(merkDirDas.statistik(z)).toEqual({
      s1: { einsatzSumme: 100 },
      s2: { einsatzSumme: 50 },
      s3: { skillSiege: 1, einsatzSumme: 200 },
    });
    const fertig = tu(z, { typ: 'weiter' });
    expect(merkDirDas.fertig(fertig)).toBe(true);
  });

  it('Gleichstand vorn: beide teilen Platz 1 und 2, Wetten auf die Gleichen zurück', () => {
    let z = spieleRunde(merkDirDas, mitWetten(), spieler, [
      { typ: 'wette', spieler: 's1', auf: 's1', einsatz: 100 },
      { typ: 'wette', spieler: 's2', auf: 's3', einsatz: 50 },
      ohneWette('s3'),
    ]).zustand;
    z = dreiAufgaben(z, 's1', [1000, 1000, 1000]);
    z = dreiAufgaben(z, 's2', [1500, 1500, 0]);
    z = dreiAufgaben(z, 's3', [5000, 5000, 5000]);
    expect(z.ergebnis).toMatchObject({ erste: ['s1', 's2'], platz: { s1: 1, s2: 1, s3: 3 } });
    // s1: Platz 1 und 2 geteilt, (150 + 75) : 2 → 110, Wette zurück; s2: 110, Wette auf s3 (50)
    // verloren; s3: Platz 3, bei 3 Spielern ohne Chips.
    expect(z.ergebnis!.chips).toEqual({ s1: 110, s2: 60 });
  });

  it('wer eine Aufgabe nicht geschafft hat, bekommt keine Chips', () => {
    let z = spieleRunde(merkDirDas, mitWetten(), spieler, [
      ohneWette('s1'),
      ohneWette('s2'),
      ohneWette('s3'),
    ]).zustand;
    z = dreiAufgaben(z, 's1', [1000, 1000, 1000]);
    z = dreiAufgaben(z, 's2', [1000, 1000, null]);
    z = dreiAufgaben(z, 's3', [5000, 5000, 5000]);
    expect(z.ergebnis).toMatchObject({ platz: { s1: 1, s3: 2, s2: 3 } });
    expect(z.ergebnis!.chips).toEqual({ s1: 150, s3: 75 });
  });

  it.each(['einHandy', 'lobby'] as const)(
    '%s: Sieger mit falscher Wette (90 auf einen anderen) bekommt Platz 1 +150 und −90 = +60',
    (modus) => {
      let z = spieleRunde(merkDirDas, mitWetten(modus), spieler, [
        { typ: 'wette', spieler: 's1', auf: 's2', einsatz: 90 },
        ohneWette('s2'),
        ohneWette('s3'),
      ]).zustand;
      const zeiten: Record<string, number[]> = {
        s1: [1000, 1000, 1000],
        s2: [3000, 3000, 3000],
        s3: [5000, 5000, 5000],
      };
      // Lobby: alle im Gleichschritt; Ein Handy: einer nach dem anderen. Diese Reihenfolge passt
      // für beide, weil am einen Handy nur der Erste offen ist.
      for (let i = 0; i < 3; i += 1) {
        for (const id of ['s1', 's2', 's3']) {
          if (modus === 'lobby') z = tu(z, richtig(z, id, zeiten[id]![i]!));
        }
      }
      if (modus === 'einHandy') {
        for (const id of ['s1', 's2', 's3']) z = dreiAufgaben(z, id, zeiten[id]!);
      }
      expect(z.ergebnis).toMatchObject({ erste: ['s1'], platz: { s1: 1, s2: 2, s3: 3 } });
      expect(z.ergebnis!.chips.s1).toBe(60);
      expect(z.ergebnis!.posten!.s1).toEqual([
        { art: 'platz', betrag: 150, anzahl: 1 },
        { art: 'wetteVerloren', betrag: -90, ziel: 's2' },
      ]);
      expect(merkDirDas.posten!(z)).toBe(z.ergebnis!.posten);
    },
  );

  it('insgesamt am schnellsten, aber eine Aufgabe verpasst: hinten, keine Chips, Wetten gehen an den Schnellsten, der alles geschafft hat', () => {
    let z = spieleRunde(merkDirDas, mitWetten(), spieler, [
      { typ: 'wette', spieler: 's1', auf: 's2', einsatz: 90 },
      { typ: 'wette', spieler: 's2', auf: 's1', einsatz: 50 },
      ohneWette('s3'),
    ]).zustand;
    z = dreiAufgaben(z, 's1', [1000, 1000, null]); // 32 s, eine verpasst
    z = dreiAufgaben(z, 's2', [12000, 12000, 12000]); // 36 s
    z = dreiAufgaben(z, 's3', [13000, 13000, 13000]); // 39 s
    expect(z.ergebnis).toMatchObject({
      zeiten: { s1: 32000, s2: 36000, s3: 39000 },
      erste: ['s2'],
      platz: { s2: 1, s3: 2, s1: 3 },
      chips: { s1: 90, s2: 100, s3: 75 },
    });
  });

  it('niemand trifft: keine Chips', () => {
    let z = start();
    for (const s of spieler) z = dreiAufgaben(z, s.id, [null, null, null]);
    expect(z.schritt).toBe('aufloesung');
    expect(z.ergebnis!.chips).toEqual({});
  });

  it('lehnt Symbole ab, die oben nicht stehen, und ungültige Zeiten', () => {
    const z = start();
    expect(
      merkDirDas.reduce(z, { typ: 'antwort', spieler: 's1', wahl: 'md-999', zeitMs: 10 }, k).ok,
    ).toBe(false);
    const a = aktuelleAufgabe(z, 's1')!;
    const fremd = SYMBOLE.find((s) => !a.vorher.includes(s.id))!.id;
    expect(
      merkDirDas.reduce(z, { typ: 'antwort', spieler: 's1', wahl: fremd, zeitMs: 10 }, k).ok,
    ).toBe(false);
    expect(merkDirDas.reduce(z, { ...richtig(z, 's1', 10), zeitMs: -1 } as Aktion, k).ok).toBe(
      false,
    );
    expect(merkDirDas.reduce(z, richtig(z, 's2', 10), k).ok).toBe(false);
  });

  it('zeigt die Lösung nie unter dem geheimen Schlüssel', () => {
    let z = start();
    const vorher = JSON.stringify(merkDirDas.oeffentlich(z));
    expect(vorher).not.toContain('"loesung"');
    expect(vorher).not.toContain('"richtig":"');
    z = tu(z, richtig(z, 's1', 900));
    const danach = JSON.stringify(merkDirDas.oeffentlich(z));
    expect(danach).not.toContain('"loesung"');
    // Die eigene, schon gespielte Aufgabe darf ihre Lösung zeigen, die nächste nicht.
    expect(danach).toContain(`"richtig":"${z.aufgaben.s1![0]!.loesung}"`);
    expect(danach).not.toContain(`"richtig":"${z.aufgaben.s1![1]!.loesung}"`);
  });

  it('lässt einen entfernten Spieler weg und macht weiter', () => {
    let z = start();
    z = dreiAufgaben(z, 's1', [900, 900, 900]);
    z = dreiAufgaben(z, 's2', [950, 950, 950]);
    const { zustand, chips } = merkDirDas.spielerEntfernt(z, 's3', k);
    expect(zustand.schritt).toBe('aufloesung');
    expect(chips).toEqual({ s1: 150, s2: 75 });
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
      for (let i = 0; i < 2000 && !merkDirDas.fertig(z); i += 1) {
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

  it('hat am einen Handy ab 6 Spielern nur 2 Aufgaben (Wahl des Nutzers), in der Lobby immer 3', () => {
    const sechs = spielerListe(6);
    const z = merkDirDas.start({ spieler: sechs, modus: 'einHandy' }, [], new Zufall(1));
    expect(anzahlAufgaben(z)).toBe(2);
    expect(z.aufgaben['s1']!.map((a) => a.vorher.length)).toEqual([16, 16]);
    const fuenf = merkDirDas.start(
      { spieler: spielerListe(5), modus: 'einHandy' },
      [],
      new Zufall(1),
    );
    expect(anzahlAufgaben(fuenf)).toBe(3);
    const lobby = merkDirDas.start({ spieler: sechs, modus: 'lobby' }, [], new Zufall(1));
    expect(anzahlAufgaben(lobby)).toBe(3);
  });
});

describe('Merk dir das: Schwierigkeit (DECISIONS.md „Schwierigkeit: Spielstart, 18+-Schalter und Skill-Spiele“)', () => {
  it('zeigt bei Leicht weniger und bei Schwer mehr Symbole als bei Mittel', () => {
    const anzahl = (schwierigkeit?: 1 | 2 | 3) => {
      const z = merkDirDas.start(
        { spieler, modus: 'einHandy', ...(schwierigkeit ? { schwierigkeit } : {}) },
        [],
        new Zufall(3),
      );
      return z.aufgaben[spieler[0]!.id]!.map((a) => a.vorher.length);
    };
    expect(anzahl(1)).toEqual([12, 12, 12]);
    expect(anzahl(2)).toEqual([16, 16, 16]);
    expect(anzahl(3)).toEqual([20, 20, 20]);
    expect(anzahl()).toEqual([16, 16, 16]);
  });
});
