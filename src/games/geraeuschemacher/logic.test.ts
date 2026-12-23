import type { BasisAktion } from '../../engine/minispiel';
import { GERAEUSCHEMACHER } from '../../engine/scoring';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { Begriff } from './inhalt';
import {
  macherAnzahl,
  geraeuschemacher,
  type GeraeuschemacherAktion,
  type GeraeuschemacherZustand,
  neueMoeglich,
  vorschlaege,
} from './logic';

type Aktion = GeraeuschemacherAktion | BasisAktion;
const wort = (n: number): Begriff => ({
  id: `gm-${String(n).padStart(6, '0')}`,
  begriff: `Wort ${n}`,
});
const inhalte = Array.from({ length: 40 }, (_, i) => wort(i + 1));
const neu = (anzahl = 4, begriffe = inhalte, modus: 'einHandy' | 'lobby' = 'einHandy', serie = 1) =>
  geraeuschemacher.start({ spieler: spielerListe(anzahl), modus, serie }, begriffe, new Zufall(1));
const k = kontext(spielerListe(4));
const versuch = (z: GeraeuschemacherZustand, a: Aktion) => geraeuschemacher.reduce(z, a, k);
const tu = (z: GeraeuschemacherZustand, a: Aktion) => ok(versuch(z, a));
const dran = (z: GeraeuschemacherZustand) => geraeuschemacher.schritt(z).offen[0]!;
const anderer = (z: GeraeuschemacherZustand) => z.teilnehmer.find((id) => id !== dran(z))!;
/** Ein Auftritt: wählen, nachmachen, dann `rater` (oder keiner). */
function auftritt(z: GeraeuschemacherZustand, rater: string | null) {
  const wer = dran(z);
  const x = tu(z, { typ: 'waehle', spieler: wer, wahl: 0 }).zustand;
  return tu(x, { typ: 'erraten', spieler: wer, rater });
}

describe('Geräuschemacher', () => {
  it('hat bis zu 3 Geräuschemacher (Lobby 2) mit je 2 Vorschlägen und 3-mal 2 Ersatz', () => {
    const z = neu(5);
    expect(z.macher).toHaveLength(GERAEUSCHEMACHER.macherMax);
    expect(new Set(z.macher).size).toBe(3);
    for (const id of z.macher) expect(z.begriffe[id]).toHaveLength(8);
    const alle = z.macher.flatMap((id) => z.begriffe[id]!.map((b) => b.id));
    expect(new Set(alle).size).toBe(alle.length);
    expect(geraeuschemacher.schritt(z)).toEqual({
      name: 'waehlen-0',
      offen: [z.macher[0]],
      geheim: true,
      timerMs: GERAEUSCHEMACHER.waehlenMs,
    });
    expect(geraeuschemacher.inhaltsbedarf(5, 'einHandy')).toBe(24);
    expect(geraeuschemacher.inhaltsbedarf(5, 'lobby')).toBe(16);
    expect(macherAnzahl(3, 'lobby')).toBe(2);
    expect(neu(5, inhalte, 'lobby').macher).toHaveLength(2);
  });

  it('merkt nur die Geräusche als gezeigt, die ein Geräuschemacher wirklich gesehen hat', () => {
    let z = neu(4);
    expect(geraeuschemacher.gezeigt!(z)).toEqual(vorschlaege(z).map((b) => b.id));
    z = tu(z, { typ: 'neueVorschlaege', spieler: dran(z) }).zustand;
    expect(geraeuschemacher.gezeigt!(z)).toHaveLength(4);
    z = auftritt(z, null).zustand;
    expect(geraeuschemacher.gezeigt!(z)).toHaveLength(6);
  });

  it('erlaubt neue Vorschläge bis zu 3-mal, jedes Mal andere', () => {
    let z = neu();
    const gesehen = new Set(vorschlaege(z).map((b) => b.id));
    for (let i = 0; i < GERAEUSCHEMACHER.neueMax; i += 1) {
      expect(neueMoeglich(z)).toBe(true);
      z = tu(z, { typ: 'neueVorschlaege', spieler: dran(z) }).zustand;
      expect(vorschlaege(z)).toHaveLength(2);
      for (const b of vorschlaege(z)) {
        expect(gesehen.has(b.id)).toBe(false);
        gesehen.add(b.id);
      }
    }
    expect(neueMoeglich(z)).toBe(false);
    expect(versuch(z, { typ: 'neueVorschlaege', spieler: dran(z) })).toEqual({
      ok: false,
      grund: 'keine-neuen',
    });
    const begriff = vorschlaege(z)[1]!;
    z = tu(z, { typ: 'waehle', spieler: dran(z), wahl: 1 }).zustand;
    expect(z.gewaehlt).toEqual(begriff);
    // Nach der Wahl geht es ohne Weitergabe direkt los: 30 s nachmachen, feste Zeit.
    expect(geraeuschemacher.schritt(z)).toEqual({
      name: 'raten-0',
      offen: [z.macher[0]],
      geheim: false,
      timerMs: GERAEUSCHEMACHER.ratenMs,
      festeZeit: true,
    });
    expect(versuch(z, { typ: 'waehle', spieler: dran(z), wahl: 0 })).toEqual({
      ok: false,
      grund: 'falscher-schritt',
    });
  });

  it('gibt Rater und Geräuschemacher je +100, wenn erraten, sonst nichts', () => {
    let z = neu(4);
    const [a, b, c] = z.macher;
    const raterA = z.teilnehmer.find((id) => id !== a)!;
    z = auftritt(z, raterA).zustand;
    z = auftritt(z, null).zustand;
    const raterC = z.teilnehmer.find((id) => id !== c)!;
    const ende = auftritt(z, raterC);
    expect(ende.zustand.schritt).toBe('aufloesung');
    const erwartet: Record<string, number> = {};
    for (const [id, plus] of [
      [raterA, 100],
      [a!, 100],
      [raterC, 100],
      [c!, 100],
    ] as const)
      erwartet[id] = (erwartet[id] ?? 0) + plus;
    expect(ende.chips).toEqual(erwartet);
    expect(ende.chips?.[b!] ?? 0).toBe(raterA === b || raterC === b ? 100 : 0);
    // Die Posten ergeben genau die Chips.
    const posten = geraeuschemacher.posten!(ende.zustand)!;
    for (const [id, betrag] of Object.entries(ende.chips!)) {
      expect(posten[id]!.reduce((s, p) => s + p.betrag, 0)).toBe(betrag);
    }
    expect(posten[a!]).toEqual(
      expect.arrayContaining([expect.objectContaining({ art: 'geraeuschErraten', betrag: 100 })]),
    );
    expect(geraeuschemacher.statistik(ende.zustand)[raterA]?.skillSiege).toBeGreaterThan(0);
    const fertig = tu(ende.zustand, { typ: 'weiter' }).zustand;
    expect(geraeuschemacher.fertig(fertig)).toBe(true);
  });

  it('lässt den Geräuschemacher nicht sich selbst wählen und Antippen schon beim Raten zu', () => {
    let z = neu();
    const wer = dran(z);
    expect(versuch(z, { typ: 'erraten', spieler: wer, rater: null })).toEqual({
      ok: false,
      grund: 'falscher-schritt',
    });
    z = tu(z, { typ: 'waehle', spieler: wer, wahl: 0 }).zustand;
    expect(versuch(z, { typ: 'erraten', spieler: anderer(z), rater: wer })).toEqual({
      ok: false,
      grund: 'nicht-offen',
    });
    expect(versuch(z, { typ: 'erraten', spieler: wer, rater: wer })).toEqual({
      ok: false,
      grund: 'macher-raet-nicht',
    });
    expect(versuch(z, { typ: 'erraten', spieler: wer, rater: 'fremd' })).toEqual({
      ok: false,
      grund: 'unbekannter-spieler',
    });
    z = tu(z, { typ: 'erraten', spieler: wer, rater: anderer(z) }).zustand;
    expect(z.index).toBe(1);
    expect(geraeuschemacher.schritt(z).name).toBe('waehlen-1');
    expect(geraeuschemacher.durchgang!(z)).toEqual({ art: 'geraeusche', nummer: 2, anzahl: 3 });
  });

  it('nimmt bei abgelaufener Zeit den ersten Vorschlag, dann Zeit zum Antippen, dann keiner', () => {
    let z = neu();
    const wer = dran(z);
    const erster = vorschlaege(z)[0];
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: wer }).zustand;
    expect(z.gewaehlt).toEqual(erster);
    expect(z.schritt).toBe('raten');
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: wer }).zustand;
    expect(geraeuschemacher.schritt(z)).toEqual({
      name: 'wer-0',
      offen: [wer],
      geheim: false,
      timerMs: GERAEUSCHEMACHER.werMs,
    });
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: wer }).zustand;
    expect(z.auftritte).toEqual([{ macher: wer, begriff: erster, rater: null }]);
    expect(geraeuschemacher.schritt(z).name).toBe('waehlen-1');
  });

  it('lässt nach Ablauf der 30 s noch antippen, wer es erraten hat', () => {
    let z = neu();
    const wer = dran(z);
    z = tu(z, { typ: 'waehle', spieler: wer, wahl: 0 }).zustand;
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: wer }).zustand;
    expect(z.schritt).toBe('wer');
    const rater = anderer(z);
    z = tu(z, { typ: 'erraten', spieler: wer, rater }).zustand;
    expect(z.auftritte[0]).toEqual(expect.objectContaining({ macher: wer, rater }));
  });

  it('überspringt einen Geräuschemacher, der die Partie verlässt', () => {
    let z = neu();
    const [a, b] = z.macher;
    z = geraeuschemacher.spielerEntfernt(z, a!, k).zustand;
    expect(dran(z)).toBe(b);
    const c = z.macher[2]!;
    z = geraeuschemacher.spielerEntfernt(z, c, k).zustand;
    const ende = auftritt(z, null);
    expect(ende.zustand.schritt).toBe('aufloesung');
  });

  it('zeigt das Geräusch erst in der Auflösung', () => {
    let z = neu();
    const wer = dran(z);
    z = tu(z, { typ: 'waehle', spieler: wer, wahl: 0 }).zustand;
    const offen = geraeuschemacher.oeffentlich(z);
    expect(JSON.stringify(offen)).not.toContain('Wort');
    for (const s of geraeuschemacher.geheimeSchluessel)
      expect(JSON.stringify(offen)).not.toContain(`"${s}"`);
    expect(geraeuschemacher.privat(z, wer)).toEqual(
      expect.objectContaining({ gewaehlt: z.gewaehlt }),
    );
    expect(geraeuschemacher.privat(z, anderer(z))).toEqual({});
  });

  it('zeigt auf fremden Handys der Lobby weder Vorschläge noch Geräusch', () => {
    let z = neu(4, inhalte, 'lobby');
    const wer = dran(z);
    z = tu(z, { typ: 'waehle', spieler: wer, wahl: 0 }).zustand;
    const fremd = geraeuschemacher.lokal!(z, anderer(z));
    expect(fremd.begriffe).toEqual({});
    expect(fremd.gewaehlt).toBeNull();
    expect(fremd.gezeigt).toEqual([]);
    const eigen = geraeuschemacher.lokal!(z, wer);
    expect(eigen.gewaehlt).toEqual(z.gewaehlt);
    expect(eigen.begriffe[wer]).toEqual(z.begriffe[wer]);
    // Das erste Geräusch errät keiner; was es war, bleibt bis zur Auflösung verborgen.
    z = tu(z, { typ: 'erraten', spieler: wer, rater: null }).zustand;
    expect(JSON.stringify(geraeuschemacher.lokal!(z, null).auftritte)).not.toContain('Wort');
    z = auftritt(z, null).zustand;
    expect(z.schritt).toBe('aufloesung');
    expect(JSON.stringify(geraeuschemacher.lokal!(z, null))).toContain('Wort');
  });

  it('spielt am Stück mehrere Blöcke, jeder mit eigenen Geräuschen', () => {
    const z = neu(3, inhalte, 'einHandy', 2);
    expect(z.macher).toHaveLength(6);
    expect(z.macher[2]).not.toBe(z.macher[3]);
    const ids = Object.values(z.begriffe).flatMap((l) => l.map((b) => b.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(z.begriffe)).toHaveLength(6);
    let x = z;
    for (let i = 0; i < 6; i += 1) {
      expect(vorschlaege(x)).toHaveLength(2);
      x = auftritt(x, null).zustand;
    }
    expect(x.schritt).toBe('aufloesung');
  });

  it('kommt mit wenig Inhalt aus: nur wer ein Geräusch hat, ist dran', () => {
    const z = neu(4, inhalte.slice(0, 2));
    expect(z.auftritte).toEqual([]);
    expect(auftritt(auftritt(z, null).zustand, null).zustand.schritt).toBe('aufloesung');
    expect(neu(4, []).schritt).toBe('aufloesung');
  });

  it('läuft mit Zufallsaktionen immer zu Ende', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const zufall = new Zufall(seed);
      let z = geraeuschemacher.start(
        { spieler: spielerListe(5), modus: 'einHandy' },
        inhalte,
        zufall,
      );
      for (let n = 0; n < 200 && !geraeuschemacher.fertig(z); n += 1) {
        const r = versuch(z, geraeuschemacher.zufallsAktion(z, k, zufall));
        if (r.ok) z = r.wert.zustand;
      }
      expect(geraeuschemacher.fertig(z)).toBe(true);
    }
  });
});
