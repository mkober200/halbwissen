import type { BasisAktion } from '../../engine/minispiel';
import { FUENF_HINWEISE } from '../../engine/scoring';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import type { Modus } from '../../engine/typen';
import { Zufall } from '../../engine/zufall';
import type { Raetsel } from './inhalt';
import {
  ansicht,
  chipsFuerVersuch,
  fuenfHinweise,
  type FuenfHinweiseAktion,
  type FuenfHinweiseZustand,
  istLoesung,
} from './logic';

type Aktion = FuenfHinweiseAktion | BasisAktion;
const goethe: Raetsel = {
  id: 'fh-000001',
  art: 'person',
  loesung: 'Johann Wolfgang von Goethe',
  aliase: ['Goethe'],
  hinweise: [
    'Hinweis A eins',
    'Hinweis B zwei',
    'Hinweis C drei',
    'Hinweis D vier',
    'Hinweis E fünf',
  ],
};
const paris: Raetsel = {
  id: 'fh-000002',
  art: 'ort',
  loesung: 'Paris',
  aliase: [],
  hinweise: ['Ort A eins', 'Ort B zwei', 'Ort C drei', 'Ort D vier', 'Ort E fünf'],
};
const leute = spielerListe(4);
const ids = leute.map((s) => s.id);
const [a, b, c, d] = ids as [string, string, string, string];
const neu = (modus: Modus = 'einHandy') =>
  fuenfHinweise.start({ spieler: leute, modus }, [goethe, paris], new Zufall(1));
const k = kontext(leute);
const versuch = (z: FuenfHinweiseZustand, x: Aktion) => fuenfHinweise.reduce(z, x, k);
const tu = (z: FuenfHinweiseZustand, x: Aktion) => ok(versuch(z, x));
/** Ein Handy: Stopp rufen und eintippen. */
const rate = (z: FuenfHinweiseZustand, spieler: string, text: string) =>
  tu(tu(z, { typ: 'stopp', spieler }).zustand, { typ: 'raten', spieler, text });

describe('Fünf Hinweise: Lösung erkennen', () => {
  it('nimmt Lösung, Alias, Groß/klein und einen Tippfehler', () => {
    expect(istLoesung('Goethe', goethe)).toBe(true);
    expect(istLoesung('goethe', goethe)).toBe(true);
    expect(istLoesung('Göthe', goethe)).toBe(true);
    expect(istLoesung('johann wolfgang von goethe', goethe)).toBe(true);
    expect(istLoesung('Paris', paris)).toBe(true);
  });

  it('bei Personen reicht der Nachname, auch mit Tippfehler; bei Orten nicht', () => {
    const gagarin = { loesung: 'Juri Gagarin', aliase: [], art: 'person' as const };
    expect(istLoesung('Gagarin', gagarin)).toBe(true);
    expect(istLoesung('Gagarinn', gagarin)).toBe(true);
    expect(istLoesung('Jury Gagarin', gagarin)).toBe(true);
    expect(istLoesung('Tor', { loesung: 'Brandenburger Tor', aliase: [], art: 'ort' })).toBe(false);
  });

  it('lehnt anderes und Leeres ab', () => {
    expect(istLoesung('Schiller', goethe)).toBe(false);
    expect(istLoesung('', goethe)).toBe(false);
    expect(istLoesung('Rom', paris)).toBe(false);
    expect(istLoesung('Mars', paris)).toBe(false);
  });

  it('Chips: je früher, desto mehr; falsch kostet nichts', () => {
    expect(
      [0, 1, 2, 3, 4].map((h) => chipsFuerVersuch({ text: 'x', hinweis: h, richtig: true })),
    ).toEqual([150, 125, 100, 75, 50]);
    expect(chipsFuerVersuch({ text: 'x', hinweis: 0, richtig: false })).toBe(0);
  });
});

describe('Fünf Hinweise am einen Handy', () => {
  it('startet mit dem ersten Hinweis und 10 s Uhr, ohne die Lösung zu zeigen', () => {
    const z = neu();
    const s = fuenfHinweise.schritt(z);
    expect(s.timerMs).toBe(FUENF_HINWEISE.hinweisMs);
    expect(s.offen).toEqual([]);
    const o = ansicht(z);
    expect(o.hinweise).toEqual(['Hinweis A eins']);
    expect(o.loesung).toBeNull();
    expect(o.jetzt).toBe(150);
    expect(JSON.stringify(o)).not.toContain('Goethe');
  });

  it('Zeit um zeigt den nächsten Hinweis, nach dem fünften kommt die Auflösung', () => {
    let z = neu();
    for (let i = 1; i < 5; i += 1) {
      z = tu(z, { typ: 'zeitAbgelaufen', spieler: a }).zustand;
      expect(ansicht(z).hinweise).toHaveLength(i + 1);
    }
    const r = tu(z, { typ: 'zeitAbgelaufen', spieler: a });
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(r.chips).toEqual({});
    expect(ansicht(r.zustand).loesung).toBe('Johann Wolfgang von Goethe');
  });

  it('„Nächster Hinweis“ geht sofort weiter', () => {
    const z = tu(neu(), { typ: 'naechsterHinweis' }).zustand;
    expect(z.hinweis).toBe(1);
    expect(ansicht(z).jetzt).toBe(125);
  });

  it('Stopp: Eingabe verdeckt mit 20 s, die Hinweis-Uhr steht', () => {
    const z = tu(neu(), { typ: 'stopp', spieler: b }).zustand;
    expect(z.schritt).toBe('eingabe');
    const s = fuenfHinweise.schritt(z);
    expect(s).toMatchObject({ offen: [b], geheim: true, timerMs: FUENF_HINWEISE.eingabeMs });
    expect(versuch(z, { typ: 'naechsterHinweis' }).ok).toBe(false);
  });

  it('richtig nach Hinweis 2 merkt +125, sichtbar nur „richtig“, nicht der Text', () => {
    let z = tu(neu(), { typ: 'naechsterHinweis' }).zustand;
    z = rate(z, a, 'Goethe').zustand;
    expect(z.schritt).toBe('raten');
    const o = ansicht(z);
    expect(o.geraten).toEqual({ [a]: 'richtig' });
    expect(JSON.stringify(o)).not.toContain('Goethe');
    expect(fuenfHinweise.privat(z, a)).toEqual({ meinVersuch: 'Goethe' });
  });

  it('jeder rät nur einmal', () => {
    const z = rate(neu(), a, 'Schiller').zustand;
    expect(versuch(z, { typ: 'stopp', spieler: a }).ok).toBe(false);
  });

  it('haben alle geraten, wird aufgelöst: richtig nach Hinweis, falsch kostet nichts', () => {
    let z = neu();
    z = rate(z, a, 'Goethe').zustand; // Hinweis 1: +150
    z = tu(z, { typ: 'naechsterHinweis' }).zustand;
    z = tu(z, { typ: 'naechsterHinweis' }).zustand;
    z = rate(z, b, 'goethe').zustand; // Hinweis 3: +100
    z = rate(z, c, 'Schiller').zustand; // falsch: 0
    const r = rate(z, d, 'Göthe'); // Hinweis 3, Tippfehler: +100
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(r.chips).toEqual({ [a]: 150, [b]: 100, [c]: 0, [d]: 100 });
    const o = ansicht(r.zustand);
    expect(o.auflistung.find((x) => x.spieler === c)?.versuch?.text).toBe('Schiller');
  });

  it('„Doch nicht“ und zu langsames Eintippen: darf später noch raten', () => {
    let z = tu(neu(), { typ: 'stopp', spieler: a }).zustand;
    z = tu(z, { typ: 'abbrechen' }).zustand;
    expect(z.schritt).toBe('raten');
    z = tu(z, { typ: 'stopp', spieler: a }).zustand;
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: a }).zustand;
    expect(z.schritt).toBe('raten');
    expect(z.hinweis).toBe(0);
    expect(tu(z, { typ: 'stopp', spieler: a }).zustand.schritt).toBe('eingabe');
  });

  it('leere Eingabe zählt nicht', () => {
    const z = tu(neu(), { typ: 'stopp', spieler: a }).zustand;
    expect(versuch(z, { typ: 'raten', spieler: a, text: '   ' }).ok).toBe(false);
  });

  it('nur wer dran ist, darf eintippen', () => {
    const z = tu(neu(), { typ: 'stopp', spieler: a }).zustand;
    expect(versuch(z, { typ: 'raten', spieler: b, text: 'Goethe' }).ok).toBe(false);
  });

  it('nach dem Weiter kommt Rätsel 2 frisch, danach ist Schluss', () => {
    let z = neu();
    for (let i = 0; i < 5; i += 1) z = tu(z, { typ: 'naechsterHinweis' }).zustand;
    z = tu(z, { typ: 'weiter' }).zustand;
    expect(z).toMatchObject({ index: 1, hinweis: 0, schritt: 'raten', versuche: {} });
    expect(ansicht(z).art).toBe('ort');
    for (let i = 0; i < 5; i += 1) z = tu(z, { typ: 'naechsterHinweis' }).zustand;
    z = tu(z, { typ: 'weiter' }).zustand;
    expect(fuenfHinweise.fertig(z)).toBe(true);
  });

  it('wer geht, während er eintippt: es geht weiter', () => {
    let z = rate(neu(), a, 'Goethe').zustand;
    z = rate(z, b, 'Goethe').zustand;
    z = rate(z, c, 'Goethe').zustand;
    z = tu(z, { typ: 'stopp', spieler: d }).zustand;
    const r = fuenfHinweise.spielerEntfernt(z, d, k);
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(r.chips).toEqual({ [a]: 150, [b]: 150, [c]: 150 });
  });

  it('zählt richtige Lösungen für die Ehrungen', () => {
    let z = neu();
    z = rate(z, a, 'Goethe').zustand;
    z = rate(z, b, 'Rom').zustand;
    z = rate(z, c, 'Goethe').zustand;
    z = rate(z, d, 'Goethe').zustand;
    expect(fuenfHinweise.statistik(z)).toEqual({
      [a]: { richtigWissen: 1 },
      [c]: { richtigWissen: 1 },
      [d]: { richtigWissen: 1 },
    });
  });
});

describe('Fünf Hinweise in der Lobby', () => {
  it('jeder tippt direkt, offen sind alle, die noch nicht geraten haben', () => {
    let z = neu('lobby');
    expect(fuenfHinweise.schritt(z).offen).toEqual(ids);
    expect(versuch(z, { typ: 'stopp', spieler: a }).ok).toBe(false);
    z = tu(z, { typ: 'raten', spieler: a, text: 'Goethe' }).zustand;
    expect(fuenfHinweise.schritt(z).offen).toEqual([b, c, d]);
  });

  it('das eigene Handy sieht vor dem eigenen Tipp weder Lösung noch spätere Hinweise noch fremde Texte', () => {
    let z = neu('lobby');
    z = tu(z, { typ: 'raten', spieler: a, text: 'Goethe' }).zustand;
    const fuerB = JSON.stringify(fuenfHinweise.lokal!(z, b));
    expect(fuerB).not.toContain('Goethe');
    expect(fuerB).not.toContain('Hinweis B zwei');
    expect(fuerB).not.toContain('Paris');
    const fuerA = JSON.stringify(fuenfHinweise.lokal!(z, a));
    expect(fuerA).toContain('"text":"Goethe"');
    // Die Lösung kommt erst mit der Auflösung, auch für den, der schon geraten hat (Lars 24.12.2026).
    expect(fuerA).not.toContain('Wolfgang');
    expect(fuerB).not.toContain('Wolfgang');
  });

  it('gibt jedem Offenen einen Zug ohne eigene Frist, der über alle Hinweise gleich heißt', () => {
    let z = neu('lobby');
    for (const id of ids) {
      expect(fuenfHinweise.zug!(z, id)).toEqual({ name: 'raten-0', timerMs: null });
    }
    z = tu(z, { typ: 'weiter' }).zustand;
    expect(fuenfHinweise.zug!(z, a)).toEqual({ name: 'raten-0', timerMs: null });
    z = tu(z, { typ: 'raten', spieler: a, text: 'Schiller' }).zustand;
    expect(fuenfHinweise.zug!(z, a)).toBeNull();
    expect(fuenfHinweise.zug!(z, b)).not.toBeNull();
  });

  it('zählt die Hinweise beim Host: Countdown für alle, danach „weiter“', () => {
    let z = neu('lobby');
    expect(fuenfHinweise.ablauf!(z)).toEqual({
      name: 'hinweis-0-0',
      timerMs: FUENF_HINWEISE.hinweisMs,
    });
    z = tu(z, { typ: 'weiter' }).zustand;
    expect(ansicht(z).hinweise).toHaveLength(2);
    expect(fuenfHinweise.ablauf!(z)?.name).toBe('hinweis-0-1');
    // Richtig nach dem zweiten Hinweis: +125.
    const r = tu(z, { typ: 'raten', spieler: b, text: 'Goethe' });
    expect(ansicht(r.zustand).geraten).toEqual({ [b]: 'richtig' });
    z = r.zustand;
    for (let i = 0; i < 3; i += 1) z = tu(z, { typ: 'weiter' }).zustand;
    expect(ansicht(z).hinweise).toHaveLength(5);
    // Nach dem fünften Hinweis löst „weiter“ auf.
    const aus = tu(z, { typ: 'weiter' });
    expect(aus.zustand.schritt).toBe('aufloesung');
    expect(aus.chips).toEqual({ [b]: 125 });
    expect(fuenfHinweise.ablauf!(aus.zustand)).toBeNull();
    expect(fuenfHinweise.zug!(aus.zustand, a)).toBeNull();
  });

  it('lässt kein Handy mit „Zeit abgelaufen“ den nächsten Hinweis für alle auslösen', () => {
    const z = neu('lobby');
    expect(versuch(z, { typ: 'zeitAbgelaufen', spieler: a })).toEqual({
      ok: false,
      grund: 'falscher-schritt',
    });
  });

  it('am einen Handy gibt es keinen Countdown beim Host und keinen Zug', () => {
    const z = neu();
    expect(fuenfHinweise.ablauf!(z)).toBeNull();
    expect(fuenfHinweise.zug!(z, a)).toBeNull();
    expect(versuch(z, { typ: 'weiter' }).ok).toBe(false);
  });

  it('rät als Bot am eigenen Handy nur für sich, auch ohne Lösung', () => {
    const z = neu('lobby');
    const lokal = fuenfHinweise.lokal!(z, c);
    for (let seed = 1; seed <= 30; seed += 1) {
      const aktion = fuenfHinweise.zufallsAktion(lokal, k, new Zufall(seed)) as {
        typ: string;
        spieler?: string;
        text?: string;
      };
      if (aktion.typ === 'raten') {
        expect(aktion.spieler).toBe(c);
        expect(aktion.text).toBe('Quatsch');
      } else {
        expect(['weiter', 'naechsterHinweis']).toContain(aktion.typ);
      }
    }
  });
});

describe('Fünf Hinweise: falsch raten kostet nichts (DECISIONS.md „Fünf Hinweise ohne Abzug“)', () => {
  it('zieht für falsches Raten nichts ab, auch nicht bei wenig Chips, und zeigt keinen Posten', () => {
    const arm = leute.map((s, i) => ({ ...s, chips: [10, 0, 1000, 1000][i]! }));
    const ka = kontext(arm);
    let z = neu('lobby');
    for (const spieler of [a, b, c]) {
      z = ok(fuenfHinweise.reduce(z, { typ: 'raten', spieler, text: 'Schiller' }, ka)).zustand;
    }
    const e = ok(fuenfHinweise.reduce(z, { typ: 'raten', spieler: d, text: 'Goethe' }, ka));
    expect(e.chips?.[a] ?? 0).toBe(0);
    expect(e.chips?.[c] ?? 0).toBe(0);
    expect(e.chips?.[d]).toBe(150);
    const posten = fuenfHinweise.posten!(e.zustand)!;
    expect(posten[a]).toBeUndefined();
    expect(posten[c]).toBeUndefined();
  });
});

describe('Fünf Hinweise: Gut zu wissen (DECISIONS.md „Gut zu wissen nach der Auflösung“)', () => {
  const mitZusatz: Raetsel = { ...goethe, zusatz: 'Er schrieb den Faust.' };

  it('kommt erst mit der Auflösung, öffentlich und auf die Handys', () => {
    let z = fuenfHinweise.start({ spieler: leute, modus: 'lobby' }, [mitZusatz], new Zufall(1));
    expect(ansicht(z).zusatz).toBeNull();
    for (const id of ids)
      expect(JSON.stringify(fuenfHinweise.lokal!(z, id))).not.toContain('Faust');
    for (const id of [a, b, c]) z = tu(z, { typ: 'raten', spieler: id, text: 'Goethe' }).zustand;
    expect(JSON.stringify(fuenfHinweise.lokal!(z, d))).not.toContain('Faust');
    z = tu(z, { typ: 'raten', spieler: d, text: 'Schiller' }).zustand;
    expect(z.schritt).toBe('aufloesung');
    expect(ansicht(z).zusatz).toBe('Er schrieb den Faust.');
    expect(JSON.stringify(fuenfHinweise.lokal!(z, d))).toContain('Er schrieb den Faust.');
  });
});
