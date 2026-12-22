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

describe('Emoji-Rätsel in der Lobby (DECISIONS.md „Emoji-Rätsel in der Lobby: eintippen“)', () => {
  const fuenf = spielerListe(5);
  const raetsel: EmojiRaetsel[] = [
    {
      id: 'em-000001',
      emojis: '🐷🍀',
      loesung: 'Schwein gehabt',
      aliase: ['Schweineglück', 'Sau Glück'],
      art: 'sprichwort',
    },
    { id: 'em-000002', emojis: '🚢🧊', loesung: 'Titanic', art: 'film' },
    { id: 'em-000003', emojis: '🦁👑', loesung: 'König der Löwen', art: 'film' },
    { id: 'em-000004', emojis: '🕷️🧑', loesung: 'Spider-Man', art: 'film' },
    { id: 'em-000005', emojis: '⭐⚔️', loesung: 'Star Wars', art: 'film' },
  ];
  const lobby = (liste = raetsel, mit = fuenf) =>
    emojiRaetsel.start({ spieler: mit, modus: 'lobby' }, liste, new Zufall(1));
  const kl = kontext(fuenf);
  const los = (z: EmojiRaetselZustand, a: Aktion) => ok(emojiRaetsel.reduce(z, a, kl));
  const tipp = (spieler: string, text: string, zeitMs: number): Aktion => ({
    typ: 'tipp',
    spieler,
    text,
    zeitMs,
  });
  const loesung = (z: EmojiRaetselZustand) => z.raetsel[z.index]!.loesung;

  it('hat 4 Rätsel, jeder tippt für sich und hat 30 Sekunden', () => {
    const z = lobby();
    expect(emojiRaetsel.inhaltsbedarf?.(5, 'lobby')).toBe(4);
    expect(emojiRaetsel.inhaltsbedarf?.(5, 'einHandy')).toBe(5);
    expect(z.raetsel).toHaveLength(EMOJI_RAETSEL.lobbyRaetsel);
    expect(emojiRaetsel.schritt(z)).toEqual({
      name: 'raten-0',
      offen: ['s1', 's2', 's3', 's4', 's5'],
      geheim: true,
      timerMs: 30_000,
    });
    expect(emojiRaetsel.zug?.(z, 's2')).toEqual({
      name: 'raten-0',
      timerMs: 30_000,
      festeZeit: true,
    });
    expect(emojiRaetsel.ablauf?.(z)).toBeNull();
  });

  it('lässt nach einer falschen Antwort weiter raten und merkt sich die Versuche', () => {
    let z = lobby();
    z = los(z, tipp('s1', 'Keine Ahnung', 3_000)).zustand;
    z = los(z, tipp('s1', '  Vielleicht ein Hund ', 6_000)).zustand;
    expect(z.versuche.s1).toEqual(['Keine Ahnung', 'Vielleicht ein Hund']);
    expect(z.zeiten).toEqual({});
    expect(emojiRaetsel.schritt(z).offen).toContain('s1');
    z = los(z, tipp('s1', loesung(z), 9_400)).zustand;
    expect(z.zeiten).toEqual({ s1: 9_400 });
    expect(emojiRaetsel.schritt(z).offen).toEqual(['s2', 's3', 's4', 's5']);
    expect(emojiRaetsel.zug?.(z, 's1')).toBeNull();
    // Wer richtig war, darf nicht noch einmal.
    expect(emojiRaetsel.reduce(z, tipp('s1', loesung(z), 1_000), kl)).toEqual({
      ok: false,
      grund: 'nicht-offen',
    });
  });

  it('merkt sich höchstens die letzten 5 falschen Versuche', () => {
    let z = lobby();
    for (let i = 1; i <= 7; i += 1) z = los(z, tipp('s1', `Falsch ${i}`, 1_000)).zustand;
    expect(z.versuche.s1).toEqual(['Falsch 3', 'Falsch 4', 'Falsch 5', 'Falsch 6', 'Falsch 7']);
  });

  it('gibt dem Schnellsten +80, den Nächsten weniger, und zeigt dann die Lösung', () => {
    let z = lobby();
    const richtig = loesung(z);
    z = los(z, tipp('s1', richtig, 9_000)).zustand;
    z = los(z, tipp('s2', richtig, 4_000)).zustand;
    z = los(z, tipp('s3', richtig, 15_000)).zustand;
    z = los(z, tipp('s4', 'Irgendwas', 5_000)).zustand;
    z = los(z, { typ: 'zeitAbgelaufen', spieler: 's4' }).zustand;
    expect(z.schritt).toBe('raten');
    const ende = los(z, { typ: 'zeitAbgelaufen', spieler: 's5' });
    z = ende.zustand;
    // 5 Spieler: 100 / 60 / 30 % von 80, auf 5 gerundet.
    expect(ende.chips).toEqual({ s2: 80, s1: 50, s3: 25 });
    expect(z.schritt).toBe('loesung');
    expect(z.runden).toEqual([
      {
        zeiten: { s1: 9_000, s2: 4_000, s3: 15_000, s4: null, s5: null },
        daneben: { s4: 'Irgendwas' },
        platz: { s2: 1, s1: 2, s3: 3 },
        chips: { s2: 80, s1: 50, s3: 25 },
        posten: {
          s2: [{ art: 'platz', betrag: 80, anzahl: 1 }],
          s1: [{ art: 'platz', betrag: 50, anzahl: 2 }],
          s3: [{ art: 'platz', betrag: 25, anzahl: 3 }],
        },
      },
    ]);
    expect(z.treffer).toEqual(['s2']);
    expect(emojiRaetsel.schritt(z)).toEqual({
      name: 'loesung-0',
      offen: [],
      geheim: false,
      timerMs: null,
    });
    expect(emojiRaetsel.ablauf?.(z)).toEqual({ name: 'loesung-0', timerMs: 10_000 });
    const sicht = emojiRaetsel.oeffentlich(z) as { aktuell: { loesung: string | null } };
    expect(sicht.aktuell.loesung).toBe(richtig);
  });

  it('teilt bei gleicher Zeit und gibt nichts, wenn es keiner löst', () => {
    let z = lobby(raetsel, fuenf.slice(0, 3));
    z = los(z, tipp('s1', loesung(z), 5_000)).zustand;
    const gleich = los(z, tipp('s2', loesung(z), 5_000));
    expect(gleich.zustand.schritt).toBe('raten');
    const ende = los(gleich.zustand, { typ: 'zeitAbgelaufen', spieler: 's3' });
    // Gleich schnell: Die beiden teilen sich die 80 für Platz 1.
    expect(ende.chips).toEqual({ s1: 40, s2: 40 });
    expect(ende.zustand.treffer).toEqual([null]);
    z = los(ende.zustand, { typ: 'weiter' }).zustand;
    expect([z.schritt, z.index, z.zeiten, z.versuche]).toEqual(['raten', 1, {}, {}]);
    for (const id of ['s1', 's2']) z = los(z, { typ: 'zeitAbgelaufen', spieler: id }).zustand;
    const keiner = los(z, { typ: 'zeitAbgelaufen', spieler: 's3' });
    expect(keiner.chips).toEqual({});
    expect(keiner.zustand.schritt).toBe('loesung');
  });

  it('lässt die Zeit nie über 30 Sekunden gelten und lehnt Unsinn ab', () => {
    let z = lobby();
    z = los(z, tipp('s1', loesung(z), 99_000)).zustand;
    expect(z.zeiten.s1).toBe(30_000);
    const nein = (a: Aktion) => emojiRaetsel.reduce(z, a, kl);
    expect(nein(tipp('s2', '   ', 1_000))).toEqual({ ok: false, grund: 'text-ungueltig' });
    expect(nein(tipp('s2', 'x'.repeat(61), 1_000))).toEqual({ ok: false, grund: 'text-zu-lang' });
    expect(nein(tipp('s2', 'Titanic', -1))).toEqual({ ok: false, grund: 'zeit-ungueltig' });
    expect(nein(tipp('s2', 'Titanic', Number.NaN))).toEqual({ ok: false, grund: 'zeit-ungueltig' });
    expect(nein(tipp('x', 'Titanic', 1_000))).toEqual({ ok: false, grund: 'nicht-offen' });
    // Der Ruf-Modus gehört zu Ein Handy.
    expect(nein({ typ: 'aufdecken' })).toEqual({ ok: false, grund: 'falscher-schritt' });
    expect(nein({ typ: 'treffer', rater: 's1' })).toEqual({ ok: false, grund: 'falscher-schritt' });
    expect(nein({ typ: 'weiter' })).toEqual({ ok: false, grund: 'falscher-schritt' });
  });

  it('lässt auch eine andere richtige Antwort und Tippfehler gelten', () => {
    const z = lobby([raetsel[0]!]);
    for (const text of ['schweine glück', 'Sau Glück', 'Sauglück', 'schwein gehapt']) {
      expect([text, los(z, tipp('s1', text, 2_000)).zustand.zeiten.s1]).toEqual([text, 2_000]);
    }
    expect(los(z, tipp('s1', 'Pech gehabt', 2_000)).zustand.zeiten.s1).toBeUndefined();
  });

  it('spielt alle Rätsel und zählt am Ende die Chips zusammen', () => {
    let z = lobby();
    const gesamt: Record<string, number> = {};
    for (let i = 0; i < EMOJI_RAETSEL.lobbyRaetsel; i += 1) {
      expect(emojiRaetsel.schritt(z).name).toBe(`raten-${i}`);
      const schnell = i % 2 === 0 ? 's1' : 's2';
      for (const s of fuenf) {
        const e =
          s.id === schnell
            ? los(z, tipp(s.id, loesung(z), 3_000))
            : los(z, { typ: 'zeitAbgelaufen', spieler: s.id });
        z = e.zustand;
        for (const [id, c] of Object.entries(e.chips ?? {})) gesamt[id] = (gesamt[id] ?? 0) + c;
      }
      expect(emojiRaetsel.fertig(z)).toBe(false);
      z = los(z, { typ: 'weiter' }).zustand;
    }
    expect(emojiRaetsel.fertig(z)).toBe(true);
    expect(gesamt).toEqual({ s1: 160, s2: 160 });
    expect(z.ergebnis).toEqual({
      chips: { s1: 160, s2: 160 },
      posten: {
        s1: [{ art: 'platz', betrag: 160, anzahl: 1, mal: 2 }],
        s2: [{ art: 'platz', betrag: 160, anzahl: 1, mal: 2 }],
      },
    });
    expect(emojiRaetsel.statistik(z)).toEqual({ s1: { skillSiege: 2 }, s2: { skillSiege: 2 } });
  });

  it('löst auf, wenn der Letzte, der noch tippt, die Partie verlässt', () => {
    let z = lobby();
    for (const id of ['s1', 's2', 's3', 's4']) {
      z = los(z, tipp(id, loesung(z), id === 's1' ? 2_000 : 8_000)).zustand;
    }
    z = los(z, tipp('s5', 'Falsch', 3_000)).zustand;
    const e = emojiRaetsel.spielerEntfernt(z, 's5', kl);
    expect(e.zustand.schritt).toBe('loesung');
    expect(e.zustand.teilnehmer).toEqual(['s1', 's2', 's3', 's4']);
    expect(e.chips?.s1).toBe(80);
    expect(e.zustand.runden[0]!.zeiten).not.toHaveProperty('s5');
    expect(e.zustand.runden[0]!.daneben).toEqual({});
  });

  it('verrät dem Handy weder die Lösung noch die Eingaben der anderen, bis das Rätsel vorbei ist', () => {
    let z = lobby();
    const richtig = loesung(z);
    z = los(z, tipp('s1', richtig, 4_000)).zustand;
    z = los(z, tipp('s2', 'Mein falscher Versuch', 5_000)).zustand;
    const meins = emojiRaetsel.lokal!(z, 's2');
    expect(meins.teilnehmer[0]).toBe('s2');
    expect(meins.raetsel[0]).toMatchObject({
      emojis: z.raetsel[0]!.emojis,
      loesung: '',
      aliase: [],
    });
    expect(meins.zeiten).toEqual({});
    expect(meins.versuche).toEqual({ s2: ['Mein falscher Versuch'] });
    const text = JSON.stringify([meins, emojiRaetsel.oeffentlich(z)]);
    for (const r of z.raetsel) expect(text).not.toContain(r.loesung);
    expect(JSON.stringify(emojiRaetsel.lokal!(z, 's3'))).not.toContain('Mein falscher Versuch');
    expect(JSON.stringify(emojiRaetsel.oeffentlich(z))).not.toContain('Mein falscher Versuch');
    // Wer schon richtig war, sieht seine eigene Zeit.
    expect(emojiRaetsel.lokal!(z, 's1').zeiten).toEqual({ s1: 4_000 });
    for (const id of ['s2', 's3', 's4', 's5']) {
      z = los(z, { typ: 'zeitAbgelaufen', spieler: id }).zustand;
    }
    // Mit der Lösung sehen alle alles von diesem Rätsel, aber nichts von den nächsten.
    const danach = emojiRaetsel.lokal!(z, null);
    expect(danach.raetsel[0]!.loesung).toBe(richtig);
    expect(danach.zeiten).toEqual(z.zeiten);
    const spaeter = JSON.stringify(danach.raetsel.slice(1));
    for (const r of z.raetsel.slice(1)) expect(spaeter).not.toContain(r.loesung);
  });

  it('kommt mit wenig oder keinem Inhalt aus', () => {
    expect(lobby(raetsel.slice(0, 2)).raetsel).toHaveLength(2);
    expect(emojiRaetsel.fertig(lobby([]))).toBe(true);
  });
});
