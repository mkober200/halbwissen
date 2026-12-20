import type { BasisAktion } from '../../engine/minispiel';
import { EMOJI_RAETSEL } from '../../engine/scoring';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { EmojiRaetsel } from './inhalt';
import { emojiRaetsel, type EmojiRaetselAktion, type EmojiRaetselZustand } from './logic';

type Aktion = EmojiRaetselAktion | BasisAktion;
const spieler = spielerListe(3);
const k = kontext(spieler);
const inhalte: EmojiRaetsel[] = Array.from({ length: 8 }, (_, i) => ({
  id: `em-${String(i + 1).padStart(6, '0')}`,
  emojis: '🦁👑',
  loesung: `Lösung ${i + 1}`,
  art: 'film',
}));
const neu = (liste = inhalte) =>
  emojiRaetsel.start({ spieler, modus: 'einHandy' }, liste, new Zufall(1));
const versuch = (z: EmojiRaetselZustand, a: Aktion) => emojiRaetsel.reduce(z, a, k);
const tu = (z: EmojiRaetselZustand, a: Aktion) => ok(versuch(z, a));

describe('Emoji-Rätsel (SPEC 6.17, Ruf-Modus 3.4)', () => {
  it('hat 5 Rätsel, alle raten zugleich, die Lösung bleibt bis zum Aufdecken geheim', () => {
    let z = neu();
    expect(z.raetsel).toHaveLength(EMOJI_RAETSEL.raetsel);
    expect(emojiRaetsel.schritt(z)).toEqual({
      name: 'raten-0',
      offen: [],
      geheim: false,
      timerMs: EMOJI_RAETSEL.ratenMs,
    });
    const vorher = emojiRaetsel.oeffentlich(z) as { aktuell: { loesung: string | null } };
    expect(vorher.aktuell.loesung).toBeNull();
    expect(JSON.stringify(vorher)).not.toContain('Lösung');
    z = tu(z, { typ: 'aufdecken' }).zustand;
    const nachher = emojiRaetsel.oeffentlich(z) as { aktuell: { loesung: string | null } };
    expect(nachher.aktuell.loesung).toBe(z.raetsel[0]!.loesung);
    expect(emojiRaetsel.schritt(z).name).toBe('wer-0');
  });

  it('gibt +80 pro erstem Treffer, Keiner bringt nichts', () => {
    let z = neu();
    const treffer: (string | null)[] = ['s1', 's1', null, 's2', 's1'];
    let chips: Record<string, number> | undefined;
    for (const rater of treffer) {
      z = tu(z, { typ: 'aufdecken' }).zustand;
      const e = tu(z, { typ: 'treffer', rater });
      z = e.zustand;
      chips = e.chips;
    }
    expect(z.schritt).toBe('aufloesung');
    expect(chips).toEqual({ s1: 240, s2: 80 });
    expect(emojiRaetsel.statistik(z)).toEqual({ s1: { skillSiege: 3 }, s2: { skillSiege: 1 } });
    z = tu(z, { typ: 'weiter' }).zustand;
    expect(emojiRaetsel.fertig(z)).toBe(true);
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
    z = emojiRaetsel.spielerEntfernt(z, 's1', k).zustand;
    expect(z.treffer).toEqual([null]);
  });

  it('kommt mit wenig Inhalt aus', () => {
    expect(neu(inhalte.slice(0, 2)).raetsel).toHaveLength(2);
    expect(neu([]).schritt).toBe('aufloesung');
  });
});
