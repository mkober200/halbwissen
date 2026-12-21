import type { BasisAktion } from '../../engine/minispiel';
import { postenAbweichung } from '../../engine/posten';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import type { Modus } from '../../engine/typen';
import { DER_TOPF } from '../../engine/scoring';
import { Zufall } from '../../engine/zufall';
import {
  anteil,
  ansicht,
  derTopf as spiel,
  type DerTopfAktion,
  type DerTopfZustand,
  hoechstens,
} from './logic';

type Aktion = DerTopfAktion | BasisAktion;
const k4 = kontext(spielerListe(4));
const neu = (n = 4, modus: Modus = 'einHandy') =>
  spiel.start({ spieler: spielerListe(n), modus }, [], new Zufall(3));
const tu = (z: DerTopfZustand, x: Aktion, k = k4) => ok(spiel.reduce(z, x, k));
/** Alle zahlen reihum ein; Betrag pro Spieler aus der Tabelle, sonst 50. */
const runde = (z: DerTopfZustand, betraege: Record<string, number> = {}, k = k4) => {
  let r: { zustand: DerTopfZustand; chips?: Record<string, number> } = { zustand: z };
  for (let i = 0; i < 20 && r.zustand.schritt === 'einzahlen'; i += 1) {
    const id = spiel.schritt(r.zustand).offen[0]!;
    r = tu(r.zustand, { typ: 'einzahlen', spieler: id, betrag: betraege[id] ?? 50 }, k);
  }
  return r.zustand;
};
/** Alle Runden (seit 21.12. nur eine) mit denselben Beträgen bis zur Auflösung. */
const alleRunden = (betraege: Record<string, number>, n = 4) => {
  let z = neu(n);
  let chips: Record<string, number> | undefined;
  for (let r = 0; r < DER_TOPF.runden; r += 1) {
    z = runde(z, betraege);
    const w = tu(z, { typ: 'weiter' });
    z = w.zustand;
    chips = w.chips;
  }
  return { z, chips: chips ?? {} };
};

describe('Der Topf: Anteil', () => {
  it('verdoppelt den Topf und verteilt ihn gleich', () => {
    expect(anteil(480, 6)).toBe(160);
    expect(anteil(200, 4)).toBe(100);
    expect(anteil(0, 4)).toBe(0);
  });

  it('rundet auf die nächste Zehnerzahl auf, wenn es nicht aufgeht', () => {
    // 100 × 2 = 200 durch 3 = 66,7 → 70
    expect(anteil(100, 3)).toBe(70);
    // 10 × 2 = 20 durch 3 = 6,7 → 10
    expect(anteil(10, 3)).toBe(10);
    // 70 × 2 = 140 durch 4 = 35 → 40
    expect(anteil(70, 4)).toBe(40);
  });
});

describe('Der Topf: Ablauf', () => {
  it('am einen Handy verdeckt reihum, in der Lobby alle gleichzeitig', () => {
    expect(spiel.schritt(neu()).offen).toEqual(['s1']);
    expect(spiel.schritt(neu()).geheim).toBe(true);
    expect(spiel.schritt(neu(4, 'lobby')).offen).toEqual(['s1', 's2', 's3', 's4']);
  });

  it('zeigt nach jeder Runde nur die Summe, noch keine Chips', () => {
    const z = neu();
    const r1 = tu(z, { typ: 'einzahlen', spieler: 's1', betrag: 100 });
    expect(r1.chips).toBeUndefined();
    const nachRunde = runde(r1.zustand, { s2: 0, s3: 50, s4: 50 });
    expect(nachRunde.schritt).toBe('topf');
    const a = ansicht(nachRunde);
    expect(a.runden[0]).toMatchObject({ summe: 200, topf: 400, anteil: 100 });
    expect(a.beitraege).toEqual([]);
    expect(JSON.stringify(a)).not.toContain('einzahlungen');
  });

  it('spielt genau eine Runde', () => {
    expect(DER_TOPF.runden).toBe(1);
    expect(ansicht(neu()).anzahl).toBe(1);
  });

  it('eine Runde, dann Chips: Anteil minus Gegebenes', () => {
    // 300 + 0 + 100 + 100 = 500, verdoppelt 1.000, je 250.
    const { z, chips } = alleRunden({ s1: 300, s2: 0, s3: 100, s4: 100 });
    expect(z.schritt).toBe('aufloesung');
    expect(chips).toEqual({ s1: -50, s2: 250, s3: 150, s4: 150 });
    expect(postenAbweichung(chips, spiel.posten!(z))).toBeNull();
    expect(spiel.posten!(z)!.s2).toEqual([{ art: 'anteil', betrag: 250 }]);
    expect(spiel.posten!(z)!.s1).toEqual([
      { art: 'anteil', betrag: 250 },
      { art: 'eingezahlt', betrag: -300 },
    ]);
    // Erst jetzt sieht man, wer was gab.
    expect(ansicht(z).beitraege[0]).toEqual({ s1: 300, s2: 0, s3: 100, s4: 100 });
    expect(ok(spiel.reduce(z, { typ: 'weiter' }, k4)).zustand.schritt).toBe('fertig');
  });

  it('gibt keiner etwas, gibt es nichts', () => {
    const { chips } = alleRunden({ s1: 0, s2: 0, s3: 0, s4: 0 });
    expect(chips).toEqual({});
  });

  it('geben alle gleich viel, gewinnen alle gleich viel', () => {
    const { chips } = alleRunden({ s1: 50, s2: 50, s3: 50, s4: 50 });
    expect(chips).toEqual({ s1: 50, s2: 50, s3: 50, s4: 50 });
  });

  it('nimmt nur Zehnerschritte von 0 bis 300', () => {
    const z = neu();
    for (const betrag of [-10, 15, 310]) {
      expect(spiel.reduce(z, { typ: 'einzahlen', spieler: 's1', betrag }, k4)).toEqual({
        ok: false,
        grund: 'betrag-ungueltig',
      });
    }
    expect(spiel.reduce(z, { typ: 'einzahlen', spieler: 's2', betrag: 50 }, k4).ok).toBe(false);
  });

  it('niemand gibt mehr, als er hat', () => {
    const arm = kontext(spielerListe(4, 120));
    const z = neu();
    expect(hoechstens(z, 's1', 120)).toBe(120);
    expect(hoechstens(z, 's1', 2000)).toBe(300);
    expect(spiel.reduce(z, { typ: 'einzahlen', spieler: 's1', betrag: 130 }, arm)).toEqual({
      ok: false,
      grund: 'zu-wenig-chips',
    });
    // s1 gibt 120, die anderen 0 → Topf 240, je 60. Nach der einen Runde kommt die Auflösung.
    const r = runde(z, { s1: 120, s2: 0, s3: 0, s4: 0 }, arm);
    const w = tu(r, { typ: 'weiter' }, arm);
    expect(w.zustand.schritt).toBe('aufloesung');
    expect(w.chips).toEqual({ s1: -60, s2: 60, s3: 60, s4: 60 });
  });

  it('wer die Zeit verstreichen lässt, gibt nichts', () => {
    const z = tu(neu(), { typ: 'zeitAbgelaufen', spieler: 's1' }).zustand;
    expect(z.einzahlungen[0]).toEqual({ s1: 0 });
    expect(spiel.reduce(z, { typ: 'zeitAbgelaufen', spieler: 's3' }, k4).ok).toBe(false);
  });

  it('Lobby: jeder läuft nur für sich ab', () => {
    const z = tu(neu(4, 'lobby'), { typ: 'zeitAbgelaufen', spieler: 's3' }).zustand;
    expect(spiel.schritt(z).offen).toEqual(['s1', 's2', 's4']);
  });

  it('wer geht, fällt aus der Runde; die übrigen teilen', () => {
    let z = tu(neu(), { typ: 'einzahlen', spieler: 's1', betrag: 100 }).zustand;
    z = spiel.spielerEntfernt(z, 's1', k4).zustand;
    z = runde(z, { s2: 60, s3: 60, s4: 60 });
    expect(ansicht(z).runden[0]).toMatchObject({
      summe: 180,
      anteil: 120,
      spieler: ['s2', 's3', 's4'],
    });
  });

  it('Lobby: Fremde Beiträge bleiben beim Host', () => {
    let z = neu(4, 'lobby');
    z = tu(z, { typ: 'einzahlen', spieler: 's1', betrag: 100 }).zustand;
    z = tu(z, { typ: 'einzahlen', spieler: 's2', betrag: 200 }).zustand;
    const fuerS2 = spiel.lokal!(z, 's2');
    expect(fuerS2.teilnehmer[0]).toBe('s2');
    expect(fuerS2.einzahlungen[0]).toEqual({ s1: 0, s2: 200 });
    expect(spiel.lokal!(z, 's3').einzahlungen[0]).toEqual({ s1: 0, s2: 0 });
  });

  it('Lobby: Die öffentliche Sicht sagt, wer noch einzahlt, ohne Beträge', () => {
    let z = neu(4, 'lobby');
    expect(ansicht(z).offen).toEqual(['s1', 's2', 's3', 's4']);
    z = tu(z, { typ: 'einzahlen', spieler: 's2', betrag: 170 }).zustand;
    expect(ansicht(z).offen).toEqual(['s1', 's3', 's4']);
    expect(JSON.stringify(ansicht(z))).not.toContain('170');
    // Die Zeit kann jeder nur für sich selbst ablaufen lassen.
    expect(spiel.reduce(z, { typ: 'zeitAbgelaufen', spieler: 's2' }, k4).ok).toBe(false);
    for (const id of ['s1', 's3', 's4']) z = tu(z, { typ: 'zeitAbgelaufen', spieler: id }).zustand;
    expect(z.schritt).toBe('topf');
    expect(ansicht(z).offen).toEqual([]);
  });

  it('Bots spielen ohne Hänger durch', () => {
    const zufall = new Zufall(7);
    for (const modus of ['einHandy', 'lobby'] as const) {
      let z = neu(5, modus);
      const k = kontext(spielerListe(5));
      for (let i = 0; i < 200 && !spiel.fertig(z); i += 1) {
        const a = spiel.zufallsAktion(z, k, zufall);
        const e = spiel.reduce(z, a, k);
        if (e.ok) z = e.wert.zustand;
      }
      expect(spiel.fertig(z)).toBe(true);
    }
  });
});
