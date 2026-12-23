import type { BasisAktion } from '../../engine/minispiel';
import { EMOJI_BOTSCHAFT } from '../../engine/scoring';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import { GRUPPEN, inAuswahl } from './auswahl';
import type { Begriff } from './inhalt';
import {
  botschafterAnzahl,
  emojiBotschaft,
  type EmojiBotschaftAktion,
  type EmojiBotschaftZustand,
  gueltigeEmojis,
  neueMoeglich,
  vorschlaege,
} from './logic';
import { TWEMOJI } from './twemoji';

type Aktion = EmojiBotschaftAktion | BasisAktion;
const wort = (n: number): Begriff => ({
  id: `eb-${String(n).padStart(6, '0')}`,
  begriff: `Wort ${n}`,
});
const inhalte = Array.from({ length: 40 }, (_, i) => wort(i + 1));
const neu = (anzahl = 4, begriffe = inhalte, modus: 'einHandy' | 'lobby' = 'einHandy', serie = 1) =>
  emojiBotschaft.start({ spieler: spielerListe(anzahl), modus, serie }, begriffe, new Zufall(1));
const k = kontext(spielerListe(4));
const versuch = (z: EmojiBotschaftZustand, a: Aktion) => emojiBotschaft.reduce(z, a, k);
const tu = (z: EmojiBotschaftZustand, a: Aktion) => ok(versuch(z, a));
const dran = (z: EmojiBotschaftZustand) => emojiBotschaft.schritt(z).offen[0]!;
const anderer = (z: EmojiBotschaftZustand) => z.teilnehmer.find((id) => id !== dran(z))!;
/** Eine Botschaft: wählen, Emojis zeigen, dann `rater` (oder keiner). */
function botschaft(z: EmojiBotschaftZustand, rater: string | null, emojis = ['🎢', '😱']) {
  const wer = dran(z);
  let x = tu(z, { typ: 'waehle', spieler: wer, wahl: 0 }).zustand;
  x = tu(x, { typ: 'zeigen', spieler: wer, emojis }).zustand;
  return tu(x, { typ: 'erraten', spieler: wer, rater });
}

describe('Emoji-Botschaft', () => {
  it('hat 6 Gruppen mit je 24 verschiedenen Emojis, alle mit Bild', () => {
    expect(GRUPPEN.map((g) => g.id)).toEqual([
      'menschen',
      'natur',
      'essen',
      'dinge',
      'orte',
      'zeichen',
    ]);
    for (const g of GRUPPEN) expect(g.emojis).toHaveLength(24);
    const alle = GRUPPEN.flatMap((g) => g.emojis);
    expect(new Set(alle).size).toBe(144);
    for (const e of alle) expect(TWEMOJI[e]).toMatch(/^<svg /);
    expect(Object.keys(TWEMOJI)).toHaveLength(144);
  });

  it('hat bis zu 3 Botschafter (Lobby 2) mit je 2 Vorschlägen und 3-mal 2 Ersatz', () => {
    const z = neu(5);
    expect(z.botschafter).toHaveLength(EMOJI_BOTSCHAFT.botschafterMax);
    expect(new Set(z.botschafter).size).toBe(3);
    for (const id of z.botschafter) expect(z.begriffe[id]).toHaveLength(8);
    const alle = z.botschafter.flatMap((id) => z.begriffe[id]!.map((b) => b.id));
    expect(new Set(alle).size).toBe(alle.length);
    expect(emojiBotschaft.schritt(z)).toEqual({
      name: 'waehlen-0',
      offen: [z.botschafter[0]],
      geheim: true,
      timerMs: EMOJI_BOTSCHAFT.waehlenMs,
    });
    expect(emojiBotschaft.inhaltsbedarf(5, 'einHandy')).toBe(24);
    expect(emojiBotschaft.inhaltsbedarf(5, 'lobby')).toBe(16);
    expect(botschafterAnzahl(3, 'lobby')).toBe(2);
    expect(neu(5, inhalte, 'lobby').botschafter).toHaveLength(2);
  });

  it('merkt nur die Begriffe als gezeigt, die ein Botschafter wirklich gesehen hat', () => {
    let z = neu(4);
    expect(emojiBotschaft.gezeigt!(z)).toEqual(vorschlaege(z).map((b) => b.id));
    z = tu(z, { typ: 'neueVorschlaege', spieler: dran(z) }).zustand;
    expect(emojiBotschaft.gezeigt!(z)).toHaveLength(4);
    z = botschaft(z, null).zustand;
    expect(emojiBotschaft.gezeigt!(z)).toHaveLength(6);
  });

  it('erlaubt neue Vorschläge bis zu 3-mal, jedes Mal andere', () => {
    let z = neu();
    const gesehen = new Set(vorschlaege(z).map((b) => b.id));
    for (let i = 0; i < EMOJI_BOTSCHAFT.neueMax; i += 1) {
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
    expect(emojiBotschaft.schritt(z)).toEqual({
      name: 'legen-0',
      offen: [z.botschafter[0]],
      geheim: true,
      timerMs: EMOJI_BOTSCHAFT.legenMs,
    });
  });

  it('nimmt nur 1 bis 3 Emojis aus der Auswahl, gleiche dürfen doppelt sein', () => {
    expect(gueltigeEmojis([])).toBe(false);
    expect(gueltigeEmojis(['🎢'])).toBe(true);
    expect(gueltigeEmojis(['🐶', '🐶', '🐶'])).toBe(true);
    expect(gueltigeEmojis(['🐶', '🐱', '🐭', '🐰'])).toBe(false);
    expect(inAuswahl('🦄')).toBe(false);
    expect(gueltigeEmojis(['🦄'])).toBe(false);
    expect(gueltigeEmojis(['A'])).toBe(false);
    let z = neu();
    const wer = dran(z);
    expect(versuch(z, { typ: 'zeigen', spieler: wer, emojis: ['🎢'] })).toEqual({
      ok: false,
      grund: 'falscher-schritt',
    });
    z = tu(z, { typ: 'waehle', spieler: wer, wahl: 0 }).zustand;
    expect(versuch(z, { typ: 'zeigen', spieler: wer, emojis: ['🦄'] })).toEqual({
      ok: false,
      grund: 'emojis-ungueltig',
    });
    expect(versuch(z, { typ: 'zeigen', spieler: anderer(z), emojis: ['🎢'] })).toEqual({
      ok: false,
      grund: 'nicht-offen',
    });
    z = tu(z, { typ: 'zeigen', spieler: wer, emojis: ['🐶', '🐶'] }).zustand;
    expect(z.emojis).toEqual(['🐶', '🐶']);
    expect(emojiBotschaft.schritt(z)).toEqual({
      name: 'raten-0',
      offen: [wer],
      geheim: false,
      timerMs: EMOJI_BOTSCHAFT.ratenMs,
      festeZeit: true,
    });
  });

  it('gibt Rater und Botschafter je +100, wenn erraten, sonst nichts', () => {
    let z = neu(4);
    const [a, b, c] = z.botschafter;
    const raterA = z.teilnehmer.find((id) => id !== a)!;
    z = botschaft(z, raterA).zustand;
    z = botschaft(z, null).zustand;
    const raterC = z.teilnehmer.find((id) => id !== c)!;
    const ende = botschaft(z, raterC);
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
    const posten = emojiBotschaft.posten!(ende.zustand)!;
    for (const [id, betrag] of Object.entries(ende.chips!)) {
      expect(posten[id]!.reduce((s, p) => s + p.betrag, 0)).toBe(betrag);
    }
    expect(posten[a!]).toEqual(
      expect.arrayContaining([expect.objectContaining({ art: 'botschaftErraten', betrag: 100 })]),
    );
    expect(emojiBotschaft.statistik(ende.zustand)[raterA]?.skillSiege).toBeGreaterThan(0);
    const fertig = tu(ende.zustand, { typ: 'weiter' }).zustand;
    expect(emojiBotschaft.fertig(fertig)).toBe(true);
  });

  it('lässt den Botschafter nicht sich selbst wählen und Antippen schon beim Raten zu', () => {
    let z = neu();
    const wer = dran(z);
    expect(versuch(z, { typ: 'erraten', spieler: wer, rater: null })).toEqual({
      ok: false,
      grund: 'falscher-schritt',
    });
    z = tu(z, { typ: 'waehle', spieler: wer, wahl: 0 }).zustand;
    z = tu(z, { typ: 'zeigen', spieler: wer, emojis: ['🎢'] }).zustand;
    expect(versuch(z, { typ: 'erraten', spieler: wer, rater: wer })).toEqual({
      ok: false,
      grund: 'botschafter-raet-nicht',
    });
    expect(versuch(z, { typ: 'erraten', spieler: wer, rater: 'fremd' })).toEqual({
      ok: false,
      grund: 'unbekannter-spieler',
    });
    z = tu(z, { typ: 'erraten', spieler: wer, rater: anderer(z) }).zustand;
    expect(z.index).toBe(1);
    expect(emojiBotschaft.schritt(z).name).toBe('waehlen-1');
    expect(emojiBotschaft.durchgang!(z)).toEqual({ art: 'botschaften', nummer: 2, anzahl: 3 });
  });

  it('nimmt bei abgelaufener Zeit den ersten Vorschlag, dann Zeit zum Antippen, dann keiner', () => {
    let z = neu();
    const wer = dran(z);
    const erster = vorschlaege(z)[0];
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: wer }).zustand;
    expect(z.gewaehlt).toEqual(erster);
    z = tu(z, { typ: 'zeigen', spieler: wer, emojis: ['🎢'] }).zustand;
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: wer }).zustand;
    expect(emojiBotschaft.schritt(z)).toEqual({
      name: 'wer-0',
      offen: [wer],
      geheim: false,
      timerMs: EMOJI_BOTSCHAFT.werMs,
    });
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: wer }).zustand;
    expect(z.botschaften).toEqual([
      { botschafter: wer, begriff: erster, emojis: ['🎢'], rater: null },
    ]);
  });

  it('zählt eine Botschaft ohne Emojis beim Zeitende als nicht erraten', () => {
    let z = neu();
    const wer = dran(z);
    z = tu(z, { typ: 'waehle', spieler: wer, wahl: 0 }).zustand;
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: wer }).zustand;
    expect(z.botschaften[0]).toEqual(expect.objectContaining({ emojis: [], rater: null }));
    expect(emojiBotschaft.schritt(z).name).toBe('waehlen-1');
  });

  it('überspringt einen Botschafter, der die Partie verlässt', () => {
    let z = neu();
    const [a, b] = z.botschafter;
    z = emojiBotschaft.spielerEntfernt(z, a!, k).zustand;
    expect(dran(z)).toBe(b);
    const c = z.botschafter[2]!;
    z = emojiBotschaft.spielerEntfernt(z, c, k).zustand;
    const ende = botschaft(z, null);
    expect(ende.zustand.schritt).toBe('aufloesung');
  });

  it('zeigt die Emojis allen, den Begriff erst in der Auflösung', () => {
    let z = neu();
    const wer = dran(z);
    z = tu(z, { typ: 'waehle', spieler: wer, wahl: 0 }).zustand;
    expect(JSON.stringify(emojiBotschaft.oeffentlich(z))).not.toContain('Wort');
    z = tu(z, { typ: 'zeigen', spieler: wer, emojis: ['🎢', '😱'] }).zustand;
    const offen = emojiBotschaft.oeffentlich(z) as { emojis: string[] };
    expect(offen.emojis).toEqual(['🎢', '😱']);
    expect(JSON.stringify(offen)).not.toContain('Wort');
    for (const s of emojiBotschaft.geheimeSchluessel)
      expect(JSON.stringify(offen)).not.toContain(`"${s}"`);
    expect(emojiBotschaft.privat(z, wer)).toEqual(
      expect.objectContaining({ gewaehlt: z.gewaehlt }),
    );
    expect(emojiBotschaft.privat(z, anderer(z))).toEqual({});
  });

  it('zeigt auf fremden Handys der Lobby weder Vorschläge noch Begriff', () => {
    let z = neu(4, inhalte, 'lobby');
    const wer = dran(z);
    z = tu(z, { typ: 'waehle', spieler: wer, wahl: 0 }).zustand;
    const fremd = emojiBotschaft.lokal!(z, anderer(z));
    expect(fremd.begriffe).toEqual({});
    expect(fremd.gewaehlt).toBeNull();
    expect(fremd.gezeigt).toEqual([]);
    const eigen = emojiBotschaft.lokal!(z, wer);
    expect(eigen.gewaehlt).toEqual(z.gewaehlt);
    expect(eigen.begriffe[wer]).toEqual(z.begriffe[wer]);
    // Die erste Botschaft läuft ohne Emojis ab; ihr Begriff bleibt bis zur Auflösung verborgen.
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: wer }).zustand;
    expect(JSON.stringify(emojiBotschaft.lokal!(z, null).botschaften)).not.toContain('Wort');
    z = botschaft(z, null).zustand;
    expect(z.schritt).toBe('aufloesung');
    expect(JSON.stringify(emojiBotschaft.lokal!(z, null))).toContain('Wort');
  });

  it('spielt am Stück mehrere Blöcke, jeder mit eigenen Begriffen', () => {
    const z = neu(3, inhalte, 'einHandy', 2);
    expect(z.botschafter).toHaveLength(6);
    expect(z.botschafter[2]).not.toBe(z.botschafter[3]);
    const ids = Object.values(z.begriffe).flatMap((l) => l.map((b) => b.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(z.begriffe)).toHaveLength(6);
    let x = z;
    for (let i = 0; i < 6; i += 1) {
      expect(vorschlaege(x)).toHaveLength(2);
      x = botschaft(x, null).zustand;
    }
    expect(x.schritt).toBe('aufloesung');
  });

  it('kommt mit wenig Inhalt aus: nur wer einen Begriff hat, ist Botschafter', () => {
    const z = neu(4, inhalte.slice(0, 2));
    expect(z.botschaften).toEqual([]);
    expect(botschaft(botschaft(z, null).zustand, null).zustand.schritt).toBe('aufloesung');
    expect(neu(4, []).schritt).toBe('aufloesung');
  });

  it('läuft mit Zufallsaktionen immer zu Ende', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const zufall = new Zufall(seed);
      let z = emojiBotschaft.start(
        { spieler: spielerListe(5), modus: 'einHandy' },
        inhalte,
        zufall,
      );
      for (let n = 0; n < 200 && !emojiBotschaft.fertig(z); n += 1) {
        const r = versuch(z, emojiBotschaft.zufallsAktion(z, k, zufall));
        if (r.ok) z = r.wert.zustand;
      }
      expect(emojiBotschaft.fertig(z)).toBe(true);
    }
  });
});
