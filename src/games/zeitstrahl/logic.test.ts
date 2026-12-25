import type { BasisAktion } from '../../engine/minispiel';
import { postenAbweichung } from '../../engine/posten';
import { kontext, ok, spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { Ereignis } from './inhalt';
import {
  aktuellesEreignis,
  letztesEreignis,
  passt,
  zeitstrahl,
  type ZeitstrahlAktion,
  type ZeitstrahlZustand,
  zuegeProSpieler,
} from './logic';

type Aktion = ZeitstrahlAktion | BasisAktion;
const spieler = spielerListe(3);
const k = kontext(spieler);
const ereignis = (n: number, jahr: number): Ereignis => ({
  id: `zs-${String(n).padStart(6, '0')}`,
  ereignis: `Ereignis ${n}`,
  jahr,
});
// Genug Ereignisse mit lauter verschiedenen Jahren.
const inhalte = Array.from({ length: 60 }, (_, i) => ereignis(i + 1, 1000 + i * 17));
const neu = (modus: 'einHandy' | 'lobby' = 'einHandy', leute = spieler, seed = 1) =>
  zeitstrahl.start({ spieler: leute, modus }, inhalte, new Zufall(seed));
const ohneWette = (id: string): Aktion => ({ typ: 'wette', spieler: id, auf: null, einsatz: 0 });
const tu = (z: ZeitstrahlZustand, a: Aktion) => ok(zeitstrahl.reduce(z, a, k)).zustand;
const gewettet = (modus: 'einHandy' | 'lobby' = 'einHandy') =>
  spieleRunde(
    zeitstrahl,
    neu(modus),
    spieler,
    spieler.map((s) => ohneWette(s.id)),
  ).zustand;

/** Die richtige bzw. eine falsche Lücke für das aktuelle Ereignis dieses Spielers. */
const luecke = (z: ZeitstrahlZustand, id: string, richtig: boolean) => {
  const e = aktuellesEreignis(z, id)!;
  const leiste = z.leisten[id]!;
  const gut = leiste.findIndex((x) => x.jahr > e.jahr);
  const richtigeLuecke = gut < 0 ? leiste.length : gut;
  if (richtig) return richtigeLuecke;
  return richtigeLuecke === 0 ? leiste.length : 0;
};
const lege = (z: ZeitstrahlZustand, id: string, richtig: boolean) =>
  tu(z, { typ: 'legen', spieler: id, luecke: luecke(z, id, richtig) });

describe('Zeitstrahl (SPEC 6.2, DECISIONS.md)', () => {
  it('prüft die Lücke; bei gleichem Jahr ist jede angrenzende Lücke richtig', () => {
    const leiste = [ereignis(1, 1900), ereignis(2, 1950), ereignis(3, 2000)];
    expect(passt(leiste, 1800, 0)).toBe(true);
    expect(passt(leiste, 1800, 1)).toBe(false);
    expect(passt(leiste, 1960, 2)).toBe(true);
    expect(passt(leiste, 1960, 1)).toBe(false);
    expect(passt(leiste, 2020, 3)).toBe(true);
    expect(passt(leiste, 1950, 1)).toBe(true);
    expect(passt(leiste, 1950, 2)).toBe(true);
    expect(passt(leiste, 1950, 0)).toBe(false);
    expect(passt(leiste, 1950, 4)).toBe(false);
    expect(passt(leiste, 1950, 1.5)).toBe(false);
  });

  it('Ein Handy: eigenes Start-Ereignis pro Spieler, Inhaltsbedarf nach Spielerzahl', () => {
    const z = neu();
    const starts = spieler.map((s) => z.leisten[s.id]![0]!.id);
    expect(new Set(starts).size).toBe(3);
    expect(zuegeProSpieler(6)).toBe(5);
    expect(zuegeProSpieler(7)).toBe(5);
    expect(zuegeProSpieler(12)).toBe(5);
    expect(zeitstrahl.inhaltsbedarf(3, 'einHandy')).toBe(18);
    expect(zeitstrahl.inhaltsbedarf(8, 'einHandy')).toBe(48);
    expect(zeitstrahl.inhaltsbedarf(12, 'einHandy')).toBe(72);
    // Lobby: ein Start-Ereignis und höchstens 7 gemeinsame.
    expect(zeitstrahl.inhaltsbedarf(8, 'lobby')).toBe(8);
  });

  it('beginnt mit geheimen Siegerwetten, das Jahr des neuen Ereignisses bleibt geheim', () => {
    let z = neu();
    expect(zeitstrahl.schritt(z)).toMatchObject({ name: 'wetten', geheim: true });
    z = tu(z, { typ: 'wette', spieler: 's1', auf: 's2', einsatz: 100 });
    expect(JSON.stringify(zeitstrahl.oeffentlich(z))).not.toContain('"wetten":');
    z = tu(z, ohneWette('s2'));
    z = tu(z, ohneWette('s3'));
    expect(zeitstrahl.schritt(z)).toMatchObject({
      name: 'legen-0',
      offen: ['s1'],
      timerMs: 40_000,
    });
    const oeffentlich = zeitstrahl.oeffentlich(z) as { aktuell: Record<string, object> };
    const e = aktuellesEreignis(z, 's1')!;
    expect(oeffentlich.aktuell['s1']).toEqual({ id: e.id, ereignis: e.ereignis });
    expect(JSON.stringify(oeffentlich)).not.toContain('"stapel"');
    expect(JSON.stringify(oeffentlich)).not.toContain(`"jahr":${e.jahr}`);
  });

  /** Ein Spieler macht seine Züge am Stück; `richtig(i)` sagt, ob Zug i richtig liegt. */
  const serie = (z: ZeitstrahlZustand, id: string, richtig: (i: number) => boolean) => {
    let i = 0;
    while (z.schritt === 'legen' && zeitstrahl.schritt(z).offen[0] === id) {
      z = lege(z, id, richtig(i));
      i += 1;
    }
    return z;
  };

  it('richtig bleibt liegen, falsch und Zeit um fliegen raus; jeder macht seine Züge am Stück', () => {
    let z = gewettet();
    z = lege(z, 's1', true);
    expect(z.leisten['s1']).toHaveLength(2);
    // s1 bleibt dran, bis seine Züge vorbei sind (Wunsch des Nutzers 22.12.2026).
    expect(zeitstrahl.schritt(z).offen).toEqual(['s1']);
    z = lege(z, 's1', false);
    expect(z.leisten['s1']).toHaveLength(2);
    z = serie(z, 's1', () => true);
    expect(z.wuerfe['s1']).toHaveLength(zuegeProSpieler(3));
    expect(zeitstrahl.schritt(z).offen).toEqual(['s2']);
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: 's2' });
    expect(z.leisten['s2']).toHaveLength(1);
    expect(z.wuerfe['s2']![0]).toMatchObject({ luecke: null, richtig: false });
    expect(zeitstrahl.schritt(z).offen).toEqual(['s2']);
    // Leiste bleibt nach Jahr sortiert.
    const jahre = z.leisten['s1']!.map((e) => e.jahr);
    expect([...jahre].sort((a, b) => a - b)).toEqual(jahre);
  });

  it('jeder spielt seine Serie; Chips nach Platz (3 Spieler: +300, +150), Wetten doppelt', () => {
    let z = spieleRunde(zeitstrahl, neu(), spieler, [
      { typ: 'wette', spieler: 's1', auf: 's1', einsatz: 100 },
      { typ: 'wette', spieler: 's2', auf: 's3', einsatz: 50 },
      ohneWette('s3'),
    ]).zustand;
    // s1 legt immer richtig, s2 jedes zweite Mal, s3 nie.
    z = serie(z, 's1', () => true);
    expect(z.leisten['s1']).toHaveLength(6); // Start-Ereignis und 5 richtige
    z = serie(z, 's2', (i) => i % 2 === 0);
    expect(z.schritt).toBe('legen');
    z = serie(z, 's3', () => false);
    expect(z.schritt).toBe('aufloesung');
    expect(z.ergebnis).toMatchObject({
      anzahl: { s1: 5, s2: 3, s3: 0 },
      erste: ['s1'],
      // s2 ist Zweiter: +150, Wette auf s3 (50) verloren. s3 hat nichts richtig: kein Platz.
      chips: { s1: 300 + 100, s2: 150 - 50 },
    });
    expect(zeitstrahl.statistik(z)).toEqual({
      s1: { richtigWissen: 5, einsatzSumme: 100 },
      s2: { richtigWissen: 3, einsatzSumme: 50 },
    });
    expect(zeitstrahl.fertig(tu(z, { typ: 'weiter' }))).toBe(true);
  });

  it('endet, wenn alle ihre Züge gemacht haben; Gleichstand teilt Platz 1 und 2', () => {
    let z = gewettet();
    z = serie(z, 's1', (i) => i < 2);
    z = serie(z, 's2', (i) => i < 2);
    z = serie(z, 's3', () => false);
    expect(z.schritt).toBe('aufloesung');
    expect(z.ergebnis).toMatchObject({ anzahl: { s1: 2, s2: 2, s3: 0 }, erste: ['s1', 's2'] });
    // (300 + 150) : 2 = 225 je.
    expect(z.ergebnis!.chips).toEqual({ s1: 225, s2: 225 });
  });

  it('liegt niemand richtig, gibt es keinen Sieger, keine Chips, und alle Wetten sind verloren', () => {
    let z = spieleRunde(zeitstrahl, neu(), spieler, [
      { typ: 'wette', spieler: 's1', auf: 's2', einsatz: 100 },
      ohneWette('s2'),
      ohneWette('s3'),
    ]).zustand;
    for (const id of ['s1', 's2', 's3']) z = serie(z, id, () => false);
    expect(z.schritt).toBe('aufloesung');
    expect(z.ergebnis).toMatchObject({ anzahl: { s1: 0, s2: 0, s3: 0 }, erste: [] });
    expect(z.ergebnis!.chips).toEqual({ s1: -100 });
    expect(postenAbweichung(z.ergebnis!.chips, z.ergebnis!.posten)).toBeNull();
  });

  it('nur wer etwas richtig gelegt hat, bekommt einen Platz', () => {
    let z = gewettet();
    z = serie(z, 's1', (i) => i === 0);
    z = serie(z, 's2', () => false);
    z = serie(z, 's3', () => false);
    expect(z.ergebnis).toMatchObject({ erste: ['s1'] });
    expect(z.ergebnis!.chips).toEqual({ s1: 300 });
  });

  it('lehnt ungültige Lücken ab und nimmt nur, wer dran ist', () => {
    const z = gewettet();
    expect(zeitstrahl.reduce(z, { typ: 'legen', spieler: 's1', luecke: 5 }, k)).toEqual({
      ok: false,
      grund: 'luecke-ungueltig',
    });
    expect(zeitstrahl.reduce(z, { typ: 'legen', spieler: 's2', luecke: 0 }, k).ok).toBe(false);
  });

  it('Lobby: alle dasselbe Ereignis gleichzeitig, Ende sobald jemand 6 hat', () => {
    let z = gewettet('lobby');
    expect(new Set(spieler.map((s) => z.leisten[s.id]![0]!.id)).size).toBe(1);
    expect(zeitstrahl.schritt(z).offen).toEqual(['s1', 's2', 's3']);
    for (let i = 0; i < 5; i += 1) {
      z = lege(z, 's2', false);
      z = lege(z, 's3', i < 2);
      z = lege(z, 's1', true);
    }
    expect(z.schritt).toBe('aufloesung');
    expect(z.ergebnis).toMatchObject({ anzahl: { s1: 5, s2: 0, s3: 2 }, erste: ['s1'] });
  });

  it('lässt einen entfernten Spieler weg und macht weiter', () => {
    let z = gewettet();
    z = serie(z, 's1', () => true);
    expect(zeitstrahl.schritt(z).offen).toEqual(['s2']);
    const nach = zeitstrahl.spielerEntfernt(z, 's2', k);
    expect(zeitstrahl.schritt(nach.zustand).offen).toEqual(['s3']);
    z = serie(nach.zustand, 's3', () => true);
    expect(z.schritt).toBe('aufloesung');
  });

  it('läuft mit Zufallsaktionen von Bots immer bis zum Ende', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const leute = spielerListe(3 + (seed % 10));
      const zufall = new Zufall(seed);
      const viel = Array.from({ length: 200 }, (_, i) => ereignis(i + 1, 1000 + (i % 90) * 11));
      let z = zeitstrahl.start(
        { spieler: leute, modus: seed % 2 ? 'einHandy' : 'lobby' },
        viel,
        zufall,
      );
      for (let i = 0; i < 3000 && !zeitstrahl.fertig(z); i += 1) {
        const e = zeitstrahl.reduce(
          z,
          zeitstrahl.zufallsAktion(z, kontext(leute), zufall),
          kontext(leute),
        );
        if (e.ok) z = e.wert.zustand;
      }
      expect(zeitstrahl.fertig(z)).toBe(true);
    }
  });
});

describe('Zeitstrahl: Gut zu wissen (DECISIONS.md „Gut zu wissen nach der Auflösung“)', () => {
  const mitZusatz = inhalte.map((e) => ({ ...e, zusatz: `Zusatz zu ${e.id}` }));
  const start = () =>
    spieleRunde(
      zeitstrahl,
      zeitstrahl.start({ spieler, modus: 'lobby' }, mitZusatz, new Zufall(1)),
      spieler,
      spieler.map((s) => ohneWette(s.id)),
    ).zustand;

  it('verlässt den Host erst, wenn das Jahr für alle aufgedeckt ist', () => {
    let z = start();
    const erstes = aktuellesEreignis(z, 's1')!;
    expect(letztesEreignis(z)).toBeUndefined();
    for (const s of spieler) {
      expect(JSON.stringify(zeitstrahl.lokal!(z, s.id))).not.toContain(`Zusatz zu ${erstes.id}`);
    }
    z = lege(z, 's1', true);
    for (const s of spieler) {
      expect(JSON.stringify(zeitstrahl.lokal!(z, s.id))).not.toContain(`Zusatz zu ${erstes.id}`);
    }
    z = lege(lege(z, 's2', false), 's3', true);
    // Alle haben gelegt: Das Jahr ist aufgedeckt, der Zusatz darf mit.
    expect(letztesEreignis(z)?.id).toBe(erstes.id);
    expect(JSON.stringify(zeitstrahl.lokal!(z, 's2'))).toContain(`Zusatz zu ${erstes.id}`);
    expect(JSON.stringify(zeitstrahl.lokal!(z, 's2'))).not.toContain(
      `Zusatz zu ${aktuellesEreignis(z, 's1')!.id}`,
    );
  });
});
