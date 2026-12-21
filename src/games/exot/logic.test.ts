import type { BasisAktion } from '../../engine/minispiel';
import { EXOT } from '../../engine/scoring';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { Aufgabe } from './inhalt';
import {
  ansicht,
  aufgabenAnzahl,
  chipsFuer,
  exot,
  type ExotAktion,
  type ExotZustand,
  findeInListe,
  gruppiere,
  passtBuchstabe,
} from './logic';

type Aktion = ExotAktion | BasisAktion;
const tiere = [
  'Katze',
  'Kuh',
  'Känguru',
  'Koala',
  'Krokodil',
  'Kamel',
  'Kakadu',
  'Kranich',
  'Krähe',
  'Kröte',
  'Käfer',
  'Kolibri',
  'Kobra',
  'Krake',
  'Kaninchen',
];
const tier: Aufgabe = {
  id: 'ex-000001',
  thema: 'Tier',
  buchstabe: 'K',
  antworten: tiere.map((antwort) => ({
    antwort,
    aliase: antwort === 'Känguru' ? ['Kängurus'] : antwort === 'Katze' ? ['Kater'] : [],
  })),
};
const band: Aufgabe = {
  id: 'ex-000002',
  thema: 'Band',
  buchstabe: 'B',
  antworten: [
    { antwort: 'Beatles', aliase: ['The Beatles'] },
    ...tiere.map((a) => ({ antwort: `B${a}`, aliase: [] })),
  ],
};
const leute = spielerListe(4);
const ids = leute.map((s) => s.id);
const neu = (aufgaben: Aufgabe[] = [tier, band, tier]) =>
  exot.start({ spieler: leute, modus: 'einHandy' }, aufgaben, new Zufall(1));
const k = kontext(leute);
const versuch = (z: ExotZustand, a: Aktion) => exot.reduce(z, a, k);
const tu = (z: ExotZustand, a: Aktion) => ok(versuch(z, a)).zustand;
/** Alle schreiben nacheinander; null = „Weiß nichts“. */
const alleSchreiben = (z: ExotZustand, texte: (string | null)[]) => {
  let r: { zustand: ExotZustand; chips?: Record<string, number> } = { zustand: z };
  texte.forEach((text, i) => {
    const spieler = ids[i]!;
    r = ok(
      versuch(
        r.zustand,
        text === null ? { typ: 'zeitAbgelaufen', spieler } : { typ: 'schreiben', spieler, text },
      ),
    );
  });
  return r;
};

describe('Exot (SPEC 6.5)', () => {
  it('findet Antworten genau, per Alias, mit Umlaut-Ersatz und Tippfehler', () => {
    expect(findeInListe('katze', tier)).toBe(0);
    expect(findeInListe('Kater', tier)).toBe(0);
    expect(findeInListe('Kaenguru', tier)).toBe(2);
    expect(findeInListe('Kängurus', tier)).toBe(2);
    expect(findeInListe('Krokodiel', tier)).toBe(4);
    expect(findeInListe('Kiwi', tier)).toBeNull();
    expect(findeInListe('The Beatles', band)).toBe(0);
    expect(findeInListe('Beatles', band)).toBe(0);
  });

  it('bevorzugt den genauen Treffer vor einer ähnlichen Antwort (Krähe/Kröte)', () => {
    expect(findeInListe('Kröte', tier)).toBe(9);
    expect(findeInListe('Krähe', tier)).toBe(8);
  });

  it('prüft den Anfangsbuchstaben: Umlaut zählt als Grundbuchstabe, „The“ fällt weg', () => {
    expect(passtBuchstabe('Kiwi', 'K')).toBe(true);
    expect(passtBuchstabe('  kiwi', 'K')).toBe(true);
    expect(passtBuchstabe('Öl', 'O')).toBe(true);
    expect(passtBuchstabe('The Kinks', 'K')).toBe(true);
    expect(passtBuchstabe('Hund', 'K')).toBe(false);
  });

  it('fasst gleiche Antworten zusammen und trennt Liste, Neues und falschen Buchstaben', () => {
    const gruppen = gruppiere(
      { s1: 'Katze', s2: 'Kater', s3: 'Kiwi', s4: 'Hund' },
      ['s1', 's2', 's3', 's4'],
      tier,
    );
    expect(gruppen).toEqual([
      { anzeige: 'Katze', spieler: ['s1', 's2'], quelle: 'liste', zaehlt: true },
      { anzeige: 'Kiwi', spieler: ['s3'], quelle: 'neu', zaehlt: null },
      { anzeige: 'Hund', spieler: ['s4'], quelle: 'buchstabe', zaehlt: false },
    ]);
    // Zwei gleiche neue Antworten (mit Tippfehler) sind eine Gruppe.
    const zwei = gruppiere({ s1: 'Kiwivogel', s2: 'Kiwi-Vogel' }, ['s1', 's2'], tier);
    expect(zwei).toHaveLength(1);
    expect(zwei[0]!.spieler).toEqual(['s1', 's2']);
  });

  it('gibt nur einzigartigen richtigen Antworten Chips', () => {
    expect(
      chipsFuer([
        { anzeige: 'Katze', spieler: ['s1', 's2'], quelle: 'liste', zaehlt: true },
        { anzeige: 'Koala', spieler: ['s3'], quelle: 'liste', zaehlt: true },
        { anzeige: 'Kiwi', spieler: ['s4'], quelle: 'neu', zaehlt: false },
      ]),
    ).toEqual({ s3: EXOT.einzigartig });
  });

  it('läuft ab: geheim schreiben, aufdecken mit Chips, nächste Aufgabe', () => {
    const z = neu();
    expect(exot.schritt(z)).toMatchObject({ geheim: true, timerMs: EXOT.schreibenMs });
    expect(exot.schritt(z).offen).toEqual(ids);
    const r = alleSchreiben(z, ['Katze', 'Kater', 'Koala', null]);
    expect(r.zustand.schritt).toBe('aufdecken');
    expect(r.chips).toEqual({ s3: 100 });
    expect(ansicht(r.zustand).antwortGruppen).toHaveLength(2);
    const weiter = tu(r.zustand, { typ: 'weiter' });
    expect(weiter).toMatchObject({ schritt: 'schreiben', index: 1, eingaben: {} });
    expect(ansicht(weiter).buchstabe).toBe('B');
  });

  it('lässt die Runde über Antworten außerhalb der Liste entscheiden, ohne Entscheidung zählt es', () => {
    const r = alleSchreiben(neu(), ['Kiwi', 'Kolkrabe', 'Koala', 'Koala']);
    expect(r.zustand.schritt).toBe('pruefen');
    expect(ansicht(r.zustand).pruefung?.anzeige).toBe('Kiwi');
    expect(exot.schritt(r.zustand).timerMs).toBe(EXOT.pruefenMs);
    const nachKiwi = ok(versuch(r.zustand, { typ: 'urteil', zaehlt: false }));
    expect(nachKiwi.zustand.schritt).toBe('pruefen');
    expect(ansicht(nachKiwi.zustand).pruefung?.anzeige).toBe('Kolkrabe');
    const ende = ok(versuch(nachKiwi.zustand, { typ: 'zeitAbgelaufen', spieler: 's2' }));
    expect(ende.zustand.schritt).toBe('aufdecken');
    // Kiwi abgelehnt, Kolkrabe zählt (Zeit um), Koala doppelt.
    expect(ende.chips).toEqual({ s2: 100 });
  });

  it('verrät Liste und fremde Eingaben nicht vor dem Aufdecken', () => {
    const z = tu(neu(), { typ: 'schreiben', spieler: 's1', text: 'Koala' });
    const offen = JSON.stringify(exot.oeffentlich(z));
    expect(offen).not.toContain('Koala');
    expect(offen).not.toContain('Katze');
    for (const schluessel of exot.geheimeSchluessel) expect(offen).not.toContain(`"${schluessel}"`);
    expect(exot.privat(z, 's1')).toEqual({ meine: 'Koala' });
    expect(exot.privat(z, 's2')).toEqual({});
  });

  it('weist doppelte, leere und falsche Eingaben ab', () => {
    const z = tu(neu(), { typ: 'schreiben', spieler: 's1', text: 'Koala' });
    expect(versuch(z, { typ: 'schreiben', spieler: 's1', text: 'Kuh' }).ok).toBe(false);
    expect(versuch(z, { typ: 'schreiben', spieler: 's2', text: '   ' }).ok).toBe(false);
    expect(versuch(z, { typ: 'urteil', zaehlt: true }).ok).toBe(false);
    expect(versuch(z, { typ: 'weiter' }).ok).toBe(false);
  });

  it('endet nach der letzten Aufgabe und zählt einzigartige Treffer für die Statistik', () => {
    let z = neu([tier]);
    z = alleSchreiben(z, ['Koala', 'Kuh', 'Kuh', null]).zustand;
    z = tu(z, { typ: 'weiter' });
    expect(exot.fertig(z)).toBe(true);
    expect(exot.statistik(z)).toEqual({ s1: { richtigWissen: 1 } });
  });

  it('wertet aus, wenn der letzte Offene entfernt wird; seine Antwort fällt weg', () => {
    let z = tu(neu(), { typ: 'schreiben', spieler: 's1', text: 'Koala' });
    z = tu(z, { typ: 'schreiben', spieler: 's2', text: 'Kiwi' });
    z = tu(z, { typ: 'schreiben', spieler: 's3', text: 'Kuh' });
    const r = exot.spielerEntfernt(z, 's4', k);
    expect(r.zustand.schritt).toBe('pruefen');
    const ohneKiwi = exot.spielerEntfernt(r.zustand, 's2', k);
    expect(ohneKiwi.zustand.schritt).toBe('aufdecken');
    expect(ohneKiwi.chips).toEqual({ s1: 100, s3: 100 });
  });

  it('hat am einen Handy ab 6 Spielern nur 2 Aufgaben', () => {
    expect(aufgabenAnzahl(5, 'einHandy')).toBe(3);
    expect(aufgabenAnzahl(6, 'einHandy')).toBe(2);
    expect(aufgabenAnzahl(10, 'lobby')).toBe(3);
  });
});
