import type { BasisAktion } from '../../engine/minispiel';
import { SUMMEN } from '../../engine/scoring';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { Song } from './inhalt';
import {
  neueMoeglich,
  summen,
  summerAnzahl,
  type SummenAktion,
  type SummenZustand,
  vorschlaege,
} from './logic';

type Aktion = SummenAktion | BasisAktion;
const lied = (n: number): Song => ({
  id: `sm-${String(n).padStart(6, '0')}`,
  titel: `Lied ${n}`,
  interpret: `Band ${n}`,
});
const inhalte = Array.from({ length: 40 }, (_, i) => lied(i + 1));
const neu = (anzahl = 4, songs = inhalte) => {
  const leute = spielerListe(anzahl);
  return summen.start({ spieler: leute, modus: 'einHandy' }, songs, new Zufall(1));
};
const k = kontext(spielerListe(4));
const versuch = (z: SummenZustand, a: Aktion) => summen.reduce(z, a, k);
const tu = (z: SummenZustand, a: Aktion) => ok(versuch(z, a));
const dran = (z: SummenZustand) => summen.schritt(z).offen[0]!;
/** Ein Auftritt: wählen, dann `rater` (oder keiner). */
function auftritt(z: SummenZustand, rater: string | null) {
  const summer = dran(z);
  const gewaehlt = tu(z, { typ: 'waehle', spieler: summer, wahl: 0 }).zustand;
  return tu(gewaehlt, { typ: 'erraten', spieler: summer, rater });
}
const anderer = (z: SummenZustand) => z.teilnehmer.find((id) => id !== dran(z))!;

describe('Summen (SPEC 6.18)', () => {
  it('merkt nur die Songs als gezeigt, die ein Summer wirklich gesehen hat', () => {
    let z = neu(4);
    const ids = () => summen.gezeigt!(z);
    expect(ids()).toEqual(vorschlaege(z).map((s) => s.id));
    z = tu(z, { typ: 'neueVorschlaege', spieler: dran(z) }).zustand;
    expect(ids()).toHaveLength(4);
    z = auftritt(z, null).zustand;
    // Der zweite Summer sieht seine ersten 2 Vorschläge.
    expect(ids()).toHaveLength(6);
    expect(ids()).toEqual(expect.arrayContaining(vorschlaege(z).map((s) => s.id)));
    z = auftritt(z, null).zustand;
    z = auftritt(z, null).zustand;
    expect(ids()).toHaveLength(8);
    // Von 36 gezogenen Songs gelten nur 8 als gespielt.
    expect(new Set(ids()).size).toBe(8);
  });

  it('verrät die gezeigten Songs nicht an andere Handys', () => {
    const z = neu(4);
    expect(summen.lokal!(z, null).gezeigt).toEqual([]);
    expect(JSON.stringify(summen.oeffentlich(z))).not.toContain('gezeigt');
  });

  it('lässt etwa die Hälfte summen: am einen Handy mindestens 3, in der Lobby 2, höchstens 5', () => {
    const einHandy = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => summerAnzahl(n, 'einHandy'));
    expect(einHandy).toEqual([3, 3, 3, 3, 4, 4, 5, 5, 5, 5]);
    const lobby = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => summerAnzahl(n, 'lobby'));
    expect(lobby).toEqual([2, 2, 3, 3, 4, 4, 5, 5, 5, 5]);
    expect(summen.inhaltsbedarf(12, 'einHandy')).toBe(5 * 6 * 2);
  });

  it('hat bei 5 Spielern 3 Summer mit je 2 Vorschlägen und 5-mal 2 Ersatz-Vorschlägen', () => {
    const z = neu(5);
    expect(z.summer).toHaveLength(3);
    expect(new Set(z.summer).size).toBe(3);
    for (const id of z.summer) expect(z.songs[id]).toHaveLength(12);
    const alle = z.summer.flatMap((id) => z.songs[id]!.map((s) => s.id));
    expect(new Set(alle).size).toBe(alle.length);
    expect(summen.schritt(z)).toEqual({
      name: 'waehlen-0',
      offen: [z.summer[0]],
      geheim: true,
      timerMs: SUMMEN.waehlenMs,
    });
    expect(summen.inhaltsbedarf(5, 'einHandy')).toBe(36);
    expect(summen.inhaltsbedarf(3, 'einHandy')).toBe(36);
  });

  it('erlaubt neue Vorschläge bis zu 5-mal, jedes Mal andere', () => {
    let z = neu();
    const gesehen = new Set(vorschlaege(z).map((s) => s.id));
    for (let i = 0; i < SUMMEN.neueMax; i += 1) {
      expect(neueMoeglich(z)).toBe(true);
      z = tu(z, { typ: 'neueVorschlaege', spieler: dran(z) }).zustand;
      expect(vorschlaege(z)).toHaveLength(2);
      for (const s of vorschlaege(z)) {
        expect(gesehen.has(s.id)).toBe(false);
        gesehen.add(s.id);
      }
    }
    expect(neueMoeglich(z)).toBe(false);
    expect(versuch(z, { typ: 'neueVorschlaege', spieler: dran(z) })).toEqual({
      ok: false,
      grund: 'keine-neuen',
    });
    const song = vorschlaege(z)[1]!;
    z = tu(z, { typ: 'waehle', spieler: dran(z), wahl: 1 }).zustand;
    expect(z.gewaehlt).toEqual(song);
    expect(summen.schritt(z).name).toBe('summen-0');
    expect(summen.schritt(z).timerMs).toBe(SUMMEN.summenMs);
  });

  it('gibt Rater und Summer je +100, wenn erraten, sonst nichts', () => {
    let z = neu(4);
    const [a, b, c] = z.summer;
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
    expect(summen.statistik(ende.zustand)[raterA]?.skillSiege).toBeGreaterThan(0);
  });

  it('gibt bei „fast richtig“ Rater und Summer je die Hälfte', () => {
    let z = neu(4);
    const summer = dran(z);
    const rater = anderer(z);
    z = tu(z, { typ: 'waehle', spieler: summer, wahl: 0 }).zustand;
    z = tu(z, { typ: 'erraten', spieler: summer, rater, halb: true }).zustand;
    expect(z.auftritte[0]?.halb).toBe(true);
    z = auftritt(z, null).zustand;
    const ende = auftritt(z, null);
    expect(ende.chips).toEqual({ [rater]: SUMMEN.rater / 2, [summer]: SUMMEN.summer / 2 });
  });

  it('lässt den Summer nicht sich selbst wählen und Erraten schon beim Summen zu', () => {
    let z = neu();
    const summer = dran(z);
    expect(versuch(z, { typ: 'erraten', spieler: summer, rater: null })).toEqual({
      ok: false,
      grund: 'falscher-schritt',
    });
    z = tu(z, { typ: 'waehle', spieler: summer, wahl: 0 }).zustand;
    expect(versuch(z, { typ: 'erraten', spieler: summer, rater: summer })).toEqual({
      ok: false,
      grund: 'summer-raet-nicht',
    });
    z = tu(z, { typ: 'erraten', spieler: summer, rater: anderer(z) }).zustand;
    expect(z.index).toBe(1);
    expect(summen.schritt(z).name).toBe('waehlen-1');
  });

  it('nimmt bei abgelaufener Zeit den ersten Vorschlag, dann Zeit zum Antippen, dann keiner', () => {
    let z = neu();
    const summer = dran(z);
    const erster = vorschlaege(z)[0];
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: summer }).zustand;
    expect(z.gewaehlt).toEqual(erster);
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: summer }).zustand;
    expect(summen.schritt(z)).toEqual({
      name: 'wer-0',
      offen: [summer],
      geheim: false,
      timerMs: SUMMEN.werMs,
    });
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: summer }).zustand;
    expect(z.auftritte).toEqual([{ summer, song: erster, rater: null }]);
  });

  it('überspringt einen Summer, der die Partie verlässt', () => {
    let z = neu();
    const [a, b] = z.summer;
    z = summen.spielerEntfernt(z, a!, k).zustand;
    expect(dran(z)).toBe(b);
    // Ein späterer Summer, der geht, wird später übersprungen.
    const c = z.summer[2]!;
    z = summen.spielerEntfernt(z, c, k).zustand;
    const ende = auftritt(z, null);
    expect(ende.zustand.schritt).toBe('aufloesung');
  });

  it('verrät die Songs nicht öffentlich, bevor aufgelöst ist', () => {
    let z = neu();
    z = tu(z, { typ: 'waehle', spieler: dran(z), wahl: 0 }).zustand;
    const text = JSON.stringify(summen.oeffentlich(z));
    expect(text).not.toContain('Lied');
    expect(summen.privat(z, dran(z))).toEqual(expect.objectContaining({ gewaehlt: z.gewaehlt }));
  });

  it('kommt mit wenig Inhalt aus: nur wer einen Song hat, summt', () => {
    const z = neu(4, inhalte.slice(0, 2));
    expect(z.summer).toHaveLength(2);
    expect(neu(4, []).schritt).toBe('aufloesung');
  });
});
