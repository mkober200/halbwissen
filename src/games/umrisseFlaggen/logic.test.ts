import type { BasisAktion } from '../../engine/minispiel';
import { UMRISSE_FLAGGEN, umrisseLobbyChips } from '../../engine/scoring';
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

  it('gibt +75 pro erstem Treffer und +50 für den mit den meisten, Keiner bringt nichts', () => {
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
    expect(chips).toEqual({ s1: 275, s2: 75 });
    expect(z.ergebnis?.posten?.s1).toEqual([
      { art: 'treffer', betrag: 225, anzahl: 3 },
      { art: 'platz', betrag: 50, anzahl: 1 },
    ]);
    expect(umrisseFlaggen.statistik(z)).toEqual({
      s1: { richtigWissen: 3 },
      s2: { richtigWissen: 1 },
    });
    z = tu(z, { typ: 'weiter' }).zustand;
    expect(umrisseFlaggen.fertig(z)).toBe(true);
  });

  it('teilt die +50 bei Gleichstand und gibt sie niemandem ohne Treffer', () => {
    const spiele = (raterListe: (string | null)[]) => {
      let z = neu();
      let chips: Record<string, number> | undefined;
      for (const rater of raterListe) {
        z = tu(z, { typ: 'aufdecken' }).zustand;
        const e = tu(z, { typ: 'treffer', rater });
        z = e.zustand;
        chips = e.chips;
      }
      return chips;
    };
    expect(spiele(['s1', 's2', 's1', 's2', null, null, null, null])).toEqual({
      s1: 175,
      s2: 175,
    });
    expect(spiele([null, null, null, null, null, null, null, null])).toEqual({});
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

describe('Umrisse & Flaggen in der Lobby (SPEC 6.7, DECISIONS.md „Umrisse & Flaggen in der Lobby“)', () => {
  const vier = spielerListe(4);
  const kl = kontext(vier);
  const mitFalschen: Bild[] = inhalte.map((b, i) => ({
    ...b,
    falsch: [`Falsch ${i}a`, `Falsch ${i}b`, `Falsch ${i}c`, `Falsch ${i}d`, `Falsch ${i}e`],
  }));
  const lobby = (liste = mitFalschen) =>
    umrisseFlaggen.start({ spieler: vier, modus: 'lobby' }, liste, new Zufall(2));
  const los = (z: UmrisseFlaggenZustand, a: Aktion) => ok(umrisseFlaggen.reduce(z, a, kl));
  const richtig = (z: UmrisseFlaggenZustand) =>
    z.optionen[z.index]!.indexOf(z.bilder[z.index]!.loesung);
  const falsch = (z: UmrisseFlaggenZustand) => (richtig(z) + 1) % 4;
  const tipp = (spieler: string, option: number, zeitMs: number): Aktion => ({
    typ: 'antwort',
    spieler,
    option,
    zeitMs,
  });

  it('gibt +20 und für Tempo bis zu +20 dazu, linear und auf 5 gerundet', () => {
    expect([0, 1_000, 2_500, 5_000, 7_400, 9_900, 10_000, 60_000].map(umrisseLobbyChips)).toEqual([
      40, 40, 35, 35, 30, 25, 25, 20,
    ]);
  });

  it('zeigt 6 Bilder mit je vier Antworten, eine davon richtig, und jeder hat 15 Sekunden', () => {
    const z = lobby();
    expect(umrisseFlaggen.inhaltsbedarf(4, 'lobby')).toBe(6);
    expect(umrisseFlaggen.inhaltsbedarf(4, 'einHandy')).toBe(8);
    expect(z.bilder).toHaveLength(UMRISSE_FLAGGEN.lobbyBilder);
    expect(z.bilder.map((b) => b.schwierigkeit)).toEqual(
      [...z.bilder.map((b) => b.schwierigkeit)].sort(),
    );
    z.bilder.forEach((b, i) => {
      const optionen = z.optionen[i]!;
      expect(optionen).toHaveLength(4);
      expect(new Set(optionen).size).toBe(4);
      expect(optionen).toContain(b.loesung);
      for (const o of optionen) if (o !== b.loesung) expect(b.falsch).toContain(o);
    });
    // Die richtige Antwort steht nicht immer an derselben Stelle.
    expect(new Set(z.bilder.map((b, i) => z.optionen[i]!.indexOf(b.loesung))).size).toBeGreaterThan(
      1,
    );
    expect(umrisseFlaggen.schritt(z)).toEqual({
      name: 'raten-0',
      offen: ['s1', 's2', 's3', 's4'],
      geheim: true,
      timerMs: 15_000,
    });
    expect(umrisseFlaggen.zug?.(z, 's3')).toEqual({
      name: 'raten-0',
      timerMs: 15_000,
      festeZeit: true,
    });
    expect(umrisseFlaggen.ablauf?.(z)).toBeNull();
  });

  it('lässt jeden nur einmal tippen', () => {
    let z = lobby();
    z = los(z, tipp('s1', falsch(z), 2_000)).zustand;
    expect(umrisseFlaggen.reduce(z, tipp('s1', richtig(z), 3_000), kl)).toEqual({
      ok: false,
      grund: 'nicht-offen',
    });
    expect(umrisseFlaggen.schritt(z).offen).toEqual(['s2', 's3', 's4']);
    expect(umrisseFlaggen.zug?.(z, 's1')).toBeNull();
  });

  it('gibt +20 und den Tempobonus für jede richtige Antwort, dann die Lösung', () => {
    let z = lobby();
    const r = richtig(z);
    z = los(z, tipp('s1', r, 5_000)).zustand;
    z = los(z, tipp('s2', r, 1_000)).zustand;
    z = los(z, tipp('s3', falsch(z), 500)).zustand;
    expect(z.schritt).toBe('raten');
    const ende = los(z, { typ: 'zeitAbgelaufen', spieler: 's4' });
    z = ende.zustand;
    expect(ende.chips).toEqual({ s1: 35, s2: 40 });
    expect(z.schritt).toBe('loesung');
    expect(z.runden).toEqual([
      {
        getippt: {
          s1: { option: r, zeitMs: 5_000 },
          s2: { option: r, zeitMs: 1_000 },
          s3: { option: (r + 1) % 4, zeitMs: 500 },
          s4: { option: null, zeitMs: 15_000 },
        },
        richtig: r,
        chips: { s1: 35, s2: 40 },
        posten: {
          s1: [
            { art: 'treffer', betrag: 20, anzahl: 1 },
            { art: 'tempo', betrag: 15 },
          ],
          s2: [
            { art: 'treffer', betrag: 20, anzahl: 1 },
            { art: 'tempo', betrag: 20 },
          ],
        },
      },
    ]);
    // Der Schnellste unter den Richtigen.
    expect(z.treffer).toEqual(['s2']);
    expect(umrisseFlaggen.schritt(z)).toEqual({
      name: 'loesung-0',
      offen: [],
      geheim: false,
      timerMs: null,
    });
    expect(umrisseFlaggen.ablauf?.(z)).toEqual({ name: 'loesung-0', timerMs: 8_000 });
    const sicht = umrisseFlaggen.oeffentlich(z) as { aktuell: { loesung: string | null } };
    expect(sicht.aktuell.loesung).toBe(z.bilder[0]!.loesung);
  });

  it('lehnt Unsinn ab und lässt die Zeit nie über 15 Sekunden gelten', () => {
    let z = lobby();
    const nein = (a: Aktion) => umrisseFlaggen.reduce(z, a, kl);
    expect(nein(tipp('s1', 4, 1_000))).toEqual({ ok: false, grund: 'option-ungueltig' });
    expect(nein(tipp('s1', -1, 1_000))).toEqual({ ok: false, grund: 'option-ungueltig' });
    expect(nein(tipp('s1', 1.5, 1_000))).toEqual({ ok: false, grund: 'option-ungueltig' });
    expect(nein(tipp('s1', 0, -5))).toEqual({ ok: false, grund: 'zeit-ungueltig' });
    expect(nein(tipp('x', 0, 1_000))).toEqual({ ok: false, grund: 'nicht-offen' });
    expect(nein({ typ: 'aufdecken' })).toEqual({ ok: false, grund: 'falscher-schritt' });
    expect(nein({ typ: 'treffer', rater: 's1' })).toEqual({ ok: false, grund: 'falscher-schritt' });
    expect(nein({ typ: 'weiter' })).toEqual({ ok: false, grund: 'falscher-schritt' });
    z = los(z, tipp('s1', richtig(z), 99_000)).zustand;
    expect(z.tipps.s1).toEqual({ option: richtig(z), zeitMs: 15_000 });
  });

  it('spielt alle Bilder und zählt am Ende die Chips zusammen', () => {
    let z = lobby();
    const gesamt: Record<string, number> = {};
    for (let i = 0; i < UMRISSE_FLAGGEN.lobbyBilder; i += 1) {
      expect(umrisseFlaggen.schritt(z).name).toBe(`raten-${i}`);
      for (const s of vier) {
        const e = los(z, tipp(s.id, s.id === 's1' ? richtig(z) : falsch(z), 2_500));
        z = e.zustand;
        for (const [id, c] of Object.entries(e.chips ?? {})) gesamt[id] = (gesamt[id] ?? 0) + c;
      }
      expect(umrisseFlaggen.fertig(z)).toBe(false);
      z = los(z, { typ: 'weiter' }).zustand;
    }
    expect(umrisseFlaggen.fertig(z)).toBe(true);
    // 6 × 35 = 210, dazu mit dem letzten Bild +50 für den Besten.
    expect(gesamt).toEqual({ s1: 260 });
    expect(z.runden.at(-1)?.chips).toEqual({ s1: 85 });
    expect(z.runden.at(-1)?.posten?.s1?.at(-1)).toEqual({ art: 'platz', betrag: 50, anzahl: 1 });
    // Übersicht: alle Treffer zusammen, dazu der Tempobonus aller Bilder und der Platz.
    expect(z.ergebnis?.chips).toEqual({ s1: 260 });
    expect(z.ergebnis?.posten?.s1?.[0]).toEqual({ art: 'treffer', betrag: 120, anzahl: 6 });
    expect(z.ergebnis?.posten?.s1?.at(-1)).toEqual({ art: 'platz', betrag: 50, anzahl: 1 });
    expect(z.ergebnis?.posten?.s1?.reduce((s, p) => s + p.betrag, 0)).toBe(260);
    // Für die Ehrung „Lexikon“ zählt jede richtige Antwort.
    expect(umrisseFlaggen.statistik(z)).toEqual({ s1: { richtigWissen: 6 } });
  });

  it('gibt die +50 am Ende dem Besten der Übrigen, wenn der Beste gegangen ist', () => {
    let z = lobby();
    for (let i = 0; i < UMRISSE_FLAGGEN.lobbyBilder - 1; i += 1) {
      for (const s of vier) {
        // s1 immer richtig, s2 nur beim ersten Bild.
        const gut = s.id === 's1' || (s.id === 's2' && i === 0);
        z = los(z, tipp(s.id, gut ? richtig(z) : falsch(z), 2_500)).zustand;
      }
      z = los(z, { typ: 'weiter' }).zustand;
    }
    z = umrisseFlaggen.spielerEntfernt(z, 's1', kl).zustand;
    let chips: Record<string, number> = {};
    for (const id of ['s2', 's3', 's4']) {
      const e = los(z, tipp(id, falsch(z), 2_500));
      z = e.zustand;
      chips = { ...chips, ...e.chips };
    }
    expect(z.schritt).toBe('loesung');
    expect(chips).toEqual({ s2: 50 });
    expect(z.runden.at(-1)?.posten?.s2).toEqual([{ art: 'platz', betrag: 50, anzahl: 1 }]);
  });

  it('löst auf, wenn der Letzte, der noch tippt, die Partie verlässt', () => {
    let z = lobby();
    for (const id of ['s1', 's2', 's3']) z = los(z, tipp(id, richtig(z), 5_000)).zustand;
    const e = umrisseFlaggen.spielerEntfernt(z, 's4', kl);
    expect(e.zustand.schritt).toBe('loesung');
    expect(e.chips).toEqual({ s1: 35, s2: 35, s3: 35 });
    expect(e.zustand.runden[0]!.getippt).not.toHaveProperty('s4');
    // Mehrere gleich schnell: Der Erste in der Reihe gilt als Schnellster für die Statistik.
    expect(e.zustand.treffer).toEqual(['s1']);
  });

  it('verrät dem Handy nicht, welche Antwort stimmt, und nichts von den anderen', () => {
    let z = lobby();
    z = los(z, tipp('s1', richtig(z), 4_000)).zustand;
    const meins = umrisseFlaggen.lokal!(z, 's2');
    expect(meins.teilnehmer[0]).toBe('s2');
    expect(meins.bilder[0]).toMatchObject({ pfad: z.bilder[0]!.pfad, loesung: '', falsch: [] });
    expect(meins.optionen[0]).toEqual(z.optionen[0]);
    expect(meins.optionen.slice(1)).toEqual([[], [], [], [], []]);
    expect(meins.tipps).toEqual({});
    expect(umrisseFlaggen.lokal!(z, 's1').tipps).toEqual({
      s1: { option: richtig(z), zeitMs: 4_000 },
    });
    // Weder Handy noch öffentliche Sicht nennen die Lösung oder ein späteres Bild.
    const text = JSON.stringify([meins, umrisseFlaggen.oeffentlich(z)]);
    expect(text).not.toContain('"loesung":"L');
    for (const b of z.bilder.slice(1)) expect(text).not.toContain(b.loesung);
    for (const id of ['s2', 's3', 's4']) z = los(z, { typ: 'zeitAbgelaufen', spieler: id }).zustand;
    const danach = umrisseFlaggen.lokal!(z, null);
    expect(danach.bilder[0]!.loesung).toBe(z.bilder[0]!.loesung);
    expect(danach.tipps).toEqual(z.tipps);
    expect(danach.optionen.slice(1)).toEqual([[], [], [], [], []]);
  });

  it('schickt keine Felder mit, die die Lösung verraten (Kürzel, Schreibweisen, Quelle; Vorschlag 40)', () => {
    const voll = mitFalschen.map((b) => ({
      ...b,
      code: 'DE-SN',
      aliase: ['Freistaat X'],
      quelle: 'Natural Earth',
    }));
    const z = lobby(voll);
    for (const wer of ['s1', null]) {
      const text = JSON.stringify(umrisseFlaggen.lokal!(z, wer));
      expect(text).not.toContain('DE-SN');
      expect(text).not.toContain('Freistaat X');
      expect(text).not.toContain('Natural Earth');
    }
  });

  it('kommt mit wenig oder keinem Inhalt aus', () => {
    expect(lobby(mitFalschen.slice(0, 2)).bilder).toHaveLength(2);
    expect(umrisseFlaggen.fertig(lobby([]))).toBe(true);
    // Ohne falsche Antworten bleibt nur die richtige stehen.
    expect(lobby(inhalte).optionen[0]).toHaveLength(1);
  });
});
