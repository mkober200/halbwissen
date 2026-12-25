import type { BasisAktion } from '../../engine/minispiel';
import { postenAbweichung } from '../../engine/posten';
import { TOP_ZEHN } from '../../engine/scoring';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { Liste } from './inhalt';
import {
  ansicht,
  chipsFuerRang,
  ordneZu,
  topZehn,
  type TopZehnAktion,
  type TopZehnZustand,
} from './logic';

type Aktion = TopZehnAktion | BasisAktion;
const namen = [
  'Berlin',
  'Hamburg',
  'München',
  'Köln',
  'Frankfurt',
  'Düsseldorf',
  'Stuttgart',
  'Leipzig',
  'Dortmund',
  'Bremen',
];
const liste: Liste = {
  id: 'top-000001',
  titel: 'Die 10 größten Städte Deutschlands',
  stand: 2023,
  eintraege: namen.map((antwort, i) => ({
    rang: i + 1,
    antwort,
    aliase: antwort === 'Frankfurt' ? ['Frankfurt am Main'] : [],
  })),
};
const leute = spielerListe(3);
const neu = () => topZehn.start({ spieler: leute, modus: 'einHandy' }, [liste], new Zufall(1));
const k = kontext(leute);
const versuch = (z: TopZehnZustand, a: Aktion) => topZehn.reduce(z, a, k);
const tu = (z: TopZehnZustand, a: Aktion) => ok(versuch(z, a));
const dran = (z: TopZehnZustand) => topZehn.schritt(z).offen[0]!;
const nenne = (z: TopZehnZustand, text: string) => tu(z, { typ: 'nennen', spieler: dran(z), text });

describe('Top-10-Liste (SPEC 6.4)', () => {
  it('ordnet Eingaben zu: genau, Alias, Tippfehler, unsicher und falsch', () => {
    expect(ordneZu('münchen', liste)).toEqual({ rang: 3, sicher: true });
    expect(ordneZu('Muenchen', liste)).toEqual({ rang: 3, sicher: true });
    expect(ordneZu('Frankfurt am Main', liste)).toEqual({ rang: 5, sicher: true });
    expect(ordneZu('Dusseldorf', liste)).toEqual({ rang: 6, sicher: true });
    // Ein Buchstabe über der Toleranz: die App korrigiert selbst.
    expect(ordneZu('Duseldorff', liste)).toEqual({ rang: 6, sicher: true });
    // Noch einer mehr: die Runde entscheidet.
    expect(ordneZu('Duselldorrf', liste)).toEqual({ rang: 6, sicher: false });
    expect(ordneZu('Paris', liste)).toBeNull();
    expect(ordneZu('  ', liste)).toBeNull();
    // Anderer Anfangsbuchstabe: Die App verbessert nicht selbst, die Runde entscheidet.
    expect(ordneZu('Tüsseldorf', liste)).toEqual({ rang: 6, sicher: false });
  });

  it('bevorzugt den genauen Treffer vor einem ähnlichen Platz', () => {
    const sprachen: Liste = {
      ...liste,
      eintraege: liste.eintraege.map((p, i) =>
        i === 0 ? { ...p, antwort: 'Englisch' } : i === 1 ? { ...p, antwort: 'Bengalisch' } : p,
      ),
    };
    expect(ordneZu('Englisch', sprachen)).toEqual({ rang: 1, sicher: true });
    expect(ordneZu('Bengalisch', sprachen)).toEqual({ rang: 2, sicher: true });
  });

  it('Treffer bleibt drin und gibt Chips nach Platz, falsch/passen/Zeit ist raus', () => {
    let z = neu();
    const [a, b, c] = z.reihe;
    z = nenne(z, 'Bremen').zustand; // a: Platz 10
    expect(z.gefunden[10]).toBe(a);
    expect(z.reihe).toEqual([b, c, a]);
    z = nenne(z, 'Paris').zustand; // b raus
    expect(z.reihe).toEqual([c, a]);
    z = tu(z, { typ: 'passen', spieler: c! }).zustand; // c raus
    z = nenne(z, 'Berlin').zustand; // a: Platz 1
    const ende = tu(z, { typ: 'zeitAbgelaufen', spieler: a! }); // a raus → Ende
    expect(ende.zustand.schritt).toBe('aufloesung');
    expect(ende.chips).toEqual({ [a!]: chipsFuerRang(10) + chipsFuerRang(1) });
    expect(ende.zustand.zuege.map((x) => x.ausgang)).toEqual([
      'treffer',
      'falsch',
      'passen',
      'treffer',
      'zeit',
    ]);
  });

  it('schon genannt ist raus', () => {
    let z = neu();
    z = nenne(z, 'Köln').zustand;
    const b = dran(z);
    z = nenne(z, 'koeln').zustand;
    expect(z.reihe).not.toContain(b);
    expect(z.zuege[1]?.ausgang).toBe('doppelt');
  });

  it('„schon genannt“ nur bei genau demselben Eintrag, nicht bei einem ähnlich geschriebenen', () => {
    // Gefunden ist Köln; „Kiel“ steht nicht auf der Liste und ist darum falsch, nicht „doppelt“
    // (Meldung des Nutzers 22.12.2026).
    const gefunden = { 4: 's1' };
    expect(ordneZu('Köln', liste, gefunden)).toEqual({ rang: 4, sicher: true });
    expect(ordneZu('Kolm', liste, gefunden)).toBeNull();
    expect(ordneZu('Kolm', liste)).toEqual({ rang: 4, sicher: true });
    let z = neu();
    z = nenne(z, 'Köln').zustand;
    z = nenne(z, 'Kolm').zustand;
    expect(z.zuege[1]?.ausgang).toBe('falsch');
  });

  it('wenn zwei raus sind, spielt der Letzte weiter, bis er falsch liegt', () => {
    let z = neu();
    z = nenne(z, 'Paris').zustand;
    z = nenne(z, 'Rom').zustand;
    expect(z.reihe).toEqual(['s3']);
    z = nenne(z, 'Berlin').zustand;
    z = nenne(z, 'Hamburg').zustand;
    expect(z.schritt).toBe('nennen');
    expect(dran(z)).toBe('s3');
    const ende = nenne(z, 'Wien');
    expect(ende.zustand.schritt).toBe('aufloesung');
    expect(ende.chips).toEqual({ s3: chipsFuerRang(1) + chipsFuerRang(2) });
  });

  it('lässt die Runde bei unsicheren Eingaben entscheiden; ohne Entscheidung zählt es', () => {
    let z = neu();
    const a = dran(z);
    z = nenne(z, 'Duselldorrf').zustand;
    expect(z.schritt).toBe('pruefen');
    expect(topZehn.schritt(z)).toMatchObject({ offen: [], timerMs: TOP_ZEHN.pruefenMs });
    expect(ansicht(z).pruefung?.vermutet).toBe('Düsseldorf');
    const nein = tu(z, { typ: 'urteil', zaehlt: false }).zustand;
    expect(nein.reihe).not.toContain(a);
    expect(nein.zuege[0]?.ausgang).toBe('abgelehnt');
    const ja = tu(z, { typ: 'urteil', zaehlt: true }).zustand;
    expect(ja.gefunden[6]).toBe(a);
    const zeit = tu(z, { typ: 'zeitAbgelaufen', spieler: a }).zustand;
    expect(zeit.gefunden[6]).toBe(a);
  });

  it('endet, wenn alle 10 gefunden sind, und zahlt jeden Treffer ohne Obergrenze', () => {
    let z = neu();
    for (const name of namen) z = nenne(z, name).zustand;
    expect(z.schritt).toBe('aufloesung');
    const summe = Object.values(z.ergebnis!.chips).reduce((s, x) => s + x, 0);
    // Alle 10 Plätze zusammen, nichts abgezogen.
    expect(summe).toBe(TOP_ZEHN.proRang.reduce((s, x) => s + x, 0));
    expect(postenAbweichung(z.ergebnis!.chips, z.ergebnis!.posten)).toBeNull();
    for (const posten of Object.values(z.ergebnis!.posten ?? {})) {
      expect(posten.some((p) => p.art === 'hoechstens')).toBe(false);
    }
  });

  it('ein Spieler allein bekommt auch über 300 Chips', () => {
    let z = nenne(neu(), 'Bremen').zustand;
    const allein = z.zuege[0]!.spieler;
    z = tu(z, { typ: 'passen', spieler: dran(z) }).zustand;
    z = tu(z, { typ: 'passen', spieler: dran(z) }).zustand;
    for (const name of ['Dortmund', 'Leipzig', 'Stuttgart']) z = nenne(z, name).zustand;
    z = tu(z, { typ: 'passen', spieler: dran(z) }).zustand;
    expect(z.schritt).toBe('aufloesung');
    expect(z.ergebnis!.chips).toEqual({ [allein]: 120 + 120 + 90 + 90 });
    expect(z.ergebnis!.posten).toEqual({
      [allein]: [{ art: 'gefunden', betrag: 420, anzahl: 4 }],
    });
  });

  it('verrät nur gefundene Plätze, in der Auflösung alle', () => {
    let z = neu();
    z = nenne(z, 'Hamburg').zustand;
    const offen = ansicht(z);
    expect(offen.plaetze.filter((p) => p.antwort).map((p) => p.antwort)).toEqual(['Hamburg']);
    expect(JSON.stringify(offen)).not.toContain('Bremen');
    for (let i = 0; i < leute.length; i += 1) {
      z = tu(z, { typ: 'passen', spieler: dran(z) }).zustand;
    }
    expect(z.schritt).toBe('aufloesung');
    expect(JSON.stringify(ansicht(z))).toContain('Bremen');
  });

  it('nimmt nur Eingaben vom Spieler am Zug und überspringt Spieler, die gehen', () => {
    let z = neu();
    const [a, b] = z.reihe;
    expect(versuch(z, { typ: 'nennen', spieler: b!, text: 'Berlin' }).ok).toBe(false);
    z = topZehn.spielerEntfernt(z, a!, k).zustand;
    expect(dran(z)).toBe(b);
  });
});

describe('Top-10-Liste in der Lobby (SPEC 6.4, DECISIONS.md „Top-10-Liste in der Lobby“)', () => {
  const vier = spielerListe(4);
  const kl = kontext(vier);
  /** Fast „Düsseldorf“, aber zu weit weg, um sicher zu sein. */
  const UNSICHER = 'Duselldorrf';
  const lobby = () => topZehn.start({ spieler: vier, modus: 'lobby' }, [liste], new Zufall(1));
  const los = (z: TopZehnZustand, a: Aktion) => ok(topZehn.reduce(z, a, kl));
  /** s1 tippt „Düsseldorff“-artig daneben, sodass die anderen abstimmen müssen. */
  const unsicher = () => {
    const z = los(lobby(), { typ: 'nennen', spieler: 's1', text: UNSICHER }).zustand;
    expect(z.schritt).toBe('pruefen');
    return z;
  };

  it('lässt nur den Spieler am Zug tippen, mit 40 Sekunden', () => {
    const z = lobby();
    expect(topZehn.schritt(z)).toMatchObject({ name: 'nennen-0', offen: ['s1'], timerMs: 40_000 });
    expect(topZehn.zug?.(z, 's1')).toEqual({ name: 'nennen-0', timerMs: 40_000 });
    expect(topZehn.zug?.(z, 's2')).toBeNull();
    expect(ansicht(z).offen).toEqual(['s1']);
    expect(topZehn.reduce(z, { typ: 'nennen', spieler: 's2', text: 'Berlin' }, kl)).toEqual({
      ok: false,
      grund: 'nicht-offen',
    });
  });

  it('lässt bei „Zählt das?“ alle anderen mit Daumen abstimmen, nicht den Tipper', () => {
    const z = unsicher();
    expect(topZehn.schritt(z)).toEqual({
      name: 'pruefen-0',
      offen: ['s2', 's3', 's4'],
      geheim: true,
      timerMs: TOP_ZEHN.pruefenMs,
    });
    expect(topZehn.zug?.(z, 's1')).toBeNull();
    expect(topZehn.zug?.(z, 's3')).toEqual({ name: 'pruefen-0', timerMs: TOP_ZEHN.pruefenMs });
    const nein = (a: Aktion) => topZehn.reduce(z, a, kl);
    expect(nein({ typ: 'daumen', spieler: 's1', zaehlt: true })).toEqual({
      ok: false,
      grund: 'nicht-offen',
    });
    // Allein entscheiden wie auf einem Handy geht in der Lobby nicht.
    expect(nein({ typ: 'urteil', zaehlt: true })).toEqual({ ok: false, grund: 'falscher-schritt' });
    const einer = los(z, { typ: 'daumen', spieler: 's2', zaehlt: true }).zustand;
    expect(einer.schritt).toBe('pruefen');
    expect(topZehn.reduce(einer, { typ: 'daumen', spieler: 's2', zaehlt: false }, kl)).toEqual({
      ok: false,
      grund: 'nicht-offen',
    });
  });

  it.each([
    ['Mehrheit dafür', [true, true, false], 'treffer'],
    ['Mehrheit dagegen', [false, true, false], 'abgelehnt'],
    ['Gleichstand zählt', [true, false, null], 'treffer'],
    ['niemand stimmt ab: zählt', [null, null, null], 'treffer'],
    ['eine Stimme dagegen', [null, false, null], 'abgelehnt'],
  ] as const)('entscheidet nach Daumen: %s', (_name, stimmen, ausgang) => {
    let z = unsicher();
    ['s2', 's3', 's4'].forEach((id, i) => {
      const d = stimmen[i]!;
      z = los(
        z,
        d === null
          ? { typ: 'zeitAbgelaufen', spieler: id }
          : { typ: 'daumen', spieler: id, zaehlt: d },
      ).zustand;
    });
    expect(z.schritt).toBe('nennen');
    expect(z.zuege.at(-1)).toMatchObject({ spieler: 's1', ausgang });
    expect(z.daumen).toEqual({});
    // Treffer: bleibt drin und stellt sich hinten an. Abgelehnt: raus.
    expect(z.reihe).toEqual(ausgang === 'treffer' ? ['s2', 's3', 's4', 's1'] : ['s2', 's3', 's4']);
  });

  it('beendet die Abstimmung, wenn der Letzte, der noch fehlt, die Partie verlässt', () => {
    let z = unsicher();
    z = los(z, { typ: 'daumen', spieler: 's2', zaehlt: false }).zustand;
    z = los(z, { typ: 'daumen', spieler: 's3', zaehlt: false }).zustand;
    const e = topZehn.spielerEntfernt(z, 's4', kl);
    expect(e.zustand.schritt).toBe('nennen');
    expect(e.zustand.zuege.at(-1)).toMatchObject({ ausgang: 'abgelehnt' });
    // Geht der Tipper selbst, ist die Frage erledigt.
    const ohneTipper = topZehn.spielerEntfernt(unsicher(), 's1', kl).zustand;
    expect([ohneTipper.schritt, ohneTipper.pruefung, ohneTipper.reihe]).toEqual([
      'nennen',
      null,
      ['s2', 's3', 's4'],
    ]);
  });

  it('schickt den Handys nur gefundene Einträge, die ganze Liste erst mit der Auflösung', () => {
    let z = lobby();
    z = los(z, { typ: 'nennen', spieler: 's1', text: 'Köln' }).zustand;
    const meins = topZehn.lokal!(z, 's3');
    expect(meins.teilnehmer[0]).toBe('s3');
    expect(meins.liste?.eintraege.map((p) => p.antwort)).toEqual([
      '',
      '',
      '',
      'Köln',
      '',
      '',
      '',
      '',
      '',
      '',
    ]);
    expect(meins.liste?.eintraege.every((p) => p.aliase.length === 0)).toBe(true);
    expect(JSON.stringify([meins, ansicht(z)])).not.toMatch(/Berlin|Frankfurt|Bremen/);
    expect(ansicht(meins).plaetze[3]).toMatchObject({ antwort: 'Köln', von: 's1' });

    // Bei „Zählt das?“ sehen alle, was gemeint sein könnte, aber nicht die Daumen der anderen.
    z = los(z, { typ: 'nennen', spieler: 's2', text: UNSICHER }).zustand;
    expect(z.schritt).toBe('pruefen');
    z = los(z, { typ: 'daumen', spieler: 's3', zaehlt: false }).zustand;
    expect(ansicht(topZehn.lokal!(z, 's4')).pruefung?.vermutet).toBe(ansicht(z).pruefung?.vermutet);
    expect(topZehn.lokal!(z, 's4').daumen).toEqual({});
    expect(topZehn.lokal!(z, 's3').daumen).toEqual({ s3: false });
    expect(JSON.stringify(ansicht(z))).not.toContain('daumen');

    // Auflösung: alles.
    let ende = z;
    for (let i = 0; i < 40 && ende.schritt !== 'aufloesung'; i += 1) {
      const wer = topZehn.schritt(ende).offen[0]!;
      ende = los(ende, {
        typ: ende.schritt === 'pruefen' ? 'zeitAbgelaufen' : 'passen',
        spieler: wer,
      }).zustand;
    }
    expect(ende.schritt).toBe('aufloesung');
    expect(topZehn.lokal!(ende, null).liste?.eintraege.map((p) => p.antwort)).toEqual(namen);
  });
});
