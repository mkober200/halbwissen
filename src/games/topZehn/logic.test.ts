import type { BasisAktion } from '../../engine/minispiel';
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
    // Drei Fehler bei 10 Zeichen: knapp außerhalb, die Runde entscheidet.
    expect(ordneZu('Duseldorff', liste)).toEqual({ rang: 6, sicher: false });
    expect(ordneZu('Paris', liste)).toBeNull();
    expect(ordneZu('  ', liste)).toBeNull();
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

  it('lässt die Runde bei unsicheren Eingaben entscheiden; ohne Entscheidung zählt es', () => {
    let z = neu();
    const a = dran(z);
    z = nenne(z, 'Duseldorff').zustand;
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

  it('endet, wenn alle 10 gefunden sind, und deckelt bei 300 pro Spieler', () => {
    let z = neu();
    for (const name of namen) z = nenne(z, name).zustand;
    expect(z.schritt).toBe('aufloesung');
    const summe = Object.values(z.ergebnis!.chips).reduce((s, x) => s + x, 0);
    expect(summe).toBeLessThanOrEqual(3 * TOP_ZEHN.max);
    expect(Math.max(...Object.values(z.ergebnis!.chips))).toBeLessThanOrEqual(TOP_ZEHN.max);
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
