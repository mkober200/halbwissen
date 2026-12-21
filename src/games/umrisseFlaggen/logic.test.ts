import type { BasisAktion } from '../../engine/minispiel';
import { UMRISSE_FLAGGEN } from '../../engine/scoring';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { Bild } from './inhalt';
import { umrisseFlaggen, type UmrisseFlaggenAktion, type UmrisseFlaggenZustand } from './logic';

type Aktion = UmrisseFlaggenAktion | BasisAktion;
const spieler = spielerListe(3);
const k = kontext(spieler);
const inhalte: Bild[] = Array.from({ length: 12 }, (_, i) => ({
  id: `uf-${String(i + 1).padStart(6, '0')}`,
  motiv: 'land',
  pfad: 'M0 0L10 0L10 10Z',
  loesung: `Lösung ${i + 1}`,
  schwierigkeit: ((i % 3) + 1) as 1 | 2 | 3,
}));
const neu = (liste = inhalte) =>
  umrisseFlaggen.start({ spieler, modus: 'einHandy' }, liste, new Zufall(1));
const versuch = (z: UmrisseFlaggenZustand, a: Aktion) => umrisseFlaggen.reduce(z, a, k);
const tu = (z: UmrisseFlaggenZustand, a: Aktion) => ok(versuch(z, a));

describe('Umrisse & Flaggen (SPEC 6.7, Ruf-Modus 3.4)', () => {
  it('hat 8 Bilder, leicht zuerst, alle raten zugleich, die Lösung bleibt bis zum Aufdecken geheim', () => {
    let z = neu();
    expect(z.bilder).toHaveLength(UMRISSE_FLAGGEN.bilder);
    const stufen = z.bilder.map((b) => b.schwierigkeit);
    expect(stufen).toEqual([...stufen].sort());
    expect(umrisseFlaggen.schritt(z)).toEqual({
      name: 'raten-0',
      offen: [],
      geheim: false,
      timerMs: UMRISSE_FLAGGEN.ratenMs,
    });
    const vorher = umrisseFlaggen.oeffentlich(z) as { aktuell: { loesung: string | null } };
    expect(vorher.aktuell.loesung).toBeNull();
    expect(JSON.stringify(vorher)).not.toContain('Lösung');
    z = tu(z, { typ: 'aufdecken' }).zustand;
    const nachher = umrisseFlaggen.oeffentlich(z) as { aktuell: { loesung: string | null } };
    expect(nachher.aktuell.loesung).toBe(z.bilder[0]!.loesung);
    expect(umrisseFlaggen.schritt(z).name).toBe('wer-0');
  });

  it('gibt +75 pro erstem Treffer, Keiner bringt nichts', () => {
    let z = neu();
    const treffer: (string | null)[] = ['s1', 's1', null, 's2', 's1', null, null, null];
    let chips: Record<string, number> | undefined;
    for (const rater of treffer) {
      z = tu(z, { typ: 'aufdecken' }).zustand;
      const e = tu(z, { typ: 'treffer', rater });
      z = e.zustand;
      chips = e.chips;
    }
    expect(z.schritt).toBe('aufloesung');
    expect(chips).toEqual({ s1: 225, s2: 75 });
    expect(umrisseFlaggen.statistik(z)).toEqual({
      s1: { richtigWissen: 3 },
      s2: { richtigWissen: 1 },
    });
    z = tu(z, { typ: 'weiter' }).zustand;
    expect(umrisseFlaggen.fertig(z)).toBe(true);
  });

  it('deckt nach Ablauf der Zeit selbst auf und zählt danach als keiner', () => {
    let z = neu();
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: 's1' }).zustand;
    expect(z.schritt).toBe('wer');
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: 's1' }).zustand;
    expect(z.treffer).toEqual([null]);
    expect(z.index).toBe(1);
  });

  it('lehnt Treffer vor dem Aufdecken und unbekannte Rater ab', () => {
    let z = neu();
    expect(versuch(z, { typ: 'treffer', rater: 's1' })).toEqual({
      ok: false,
      grund: 'falscher-schritt',
    });
    z = tu(z, { typ: 'aufdecken' }).zustand;
    expect(versuch(z, { typ: 'treffer', rater: 'x' })).toEqual({
      ok: false,
      grund: 'unbekannter-spieler',
    });
  });

  it('streicht die Treffer eines Spielers, der geht', () => {
    let z = neu();
    z = tu(tu(z, { typ: 'aufdecken' }).zustand, { typ: 'treffer', rater: 's1' }).zustand;
    z = umrisseFlaggen.spielerEntfernt(z, 's1', k).zustand;
    expect(z.treffer).toEqual([null]);
  });

  it('kommt mit wenig Inhalt aus', () => {
    expect(neu(inhalte.slice(0, 2)).bilder).toHaveLength(2);
    expect(neu([]).schritt).toBe('aufloesung');
  });
});
