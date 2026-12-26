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
  exotWerte,
  type ExotZustand,
  findeInListe,
  type Gruppe,
  gruppiere,
  istEinzigartig,
  artikelZaehlt,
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
    // Ein Buchstabe über der Toleranz: die App korrigiert selbst.
    expect(findeInListe('Krokkodiel', tier)).toBe(4);
    expect(findeInListe('Kiwi', tier)).toBeNull();
    expect(findeInListe('The Beatles', band)).toBe(0);
    expect(findeInListe('Beatles', band)).toBe(0);
  });

  it('macht aus zwei falschen Buchstaben in einem kurzen Wort keinen Treffer (Apfel ist nicht Ariel)', () => {
    const auto: Aufgabe = {
      ...tier,
      buchstabe: 'A',
      antworten: [{ antwort: 'Ariel', aliase: [] }],
    };
    expect(findeInListe('Apfel', auto)).toBeNull();
    // Ein Tippfehler und ein fehlender oder zusätzlicher Buchstabe bleiben erlaubt.
    expect(findeInListe('Ariell', auto)).toBe(0);
    expect(findeInListe('Arel', auto)).toBe(0);
    expect(findeInListe('Arial', auto)).toBe(0);
  });

  it('verbessert nichts, das mit einem anderen Buchstaben beginnt (Zugspitze ist nicht Alpspitze)', () => {
    const berg: Aufgabe = {
      ...tier,
      buchstabe: 'A',
      antworten: [{ antwort: 'Alpspitze', aliase: [] }],
    };
    expect(findeInListe('Alpspize', berg)).toBe(0);
    expect(findeInListe('Zugspitze', berg)).toBeNull();
    expect(passtBuchstabe('Zugspitze', 'A')).toBe(false);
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

  it('lässt bei Titel-Listen mit Artikel („Film mit D“) auch neue Titel mit Artikel zur Abstimmung zu', () => {
    const film: Aufgabe = {
      id: 'ex-000003',
      thema: 'Film',
      buchstabe: 'D',
      antworten: [
        { antwort: 'Der Pate', aliase: [] },
        { antwort: 'Das Boot', aliase: [] },
        ...tiere.map((a) => ({ antwort: `D${a}`, aliase: [] })),
      ],
    };
    expect(artikelZaehlt(film)).toBe(true);
    expect(artikelZaehlt(tier)).toBe(false);
    const gruppen = gruppiere(
      { s1: 'Der Pate', s2: 'Der Medicus', s3: 'Die Nanny', s4: 'Matrix' },
      ['s1', 's2', 's3', 's4'],
      film,
    );
    expect(gruppen).toEqual([
      { anzeige: 'Der Pate', spieler: ['s1'], quelle: 'liste', zaehlt: true },
      { anzeige: 'Der Medicus', spieler: ['s2'], quelle: 'neu', zaehlt: null },
      { anzeige: 'Die Nanny', spieler: ['s3'], quelle: 'neu', zaehlt: null },
      { anzeige: 'Matrix', spieler: ['s4'], quelle: 'buchstabe', zaehlt: false },
    ]);
    // Bei gewöhnlichen Listen zählt der Artikel weiter nicht: „Der Kakadu“ passt zu K, nicht zu D.
    expect(passtBuchstabe('Der Hund', 'D')).toBe(false);
    expect(passtBuchstabe('Der Kakadu', 'K')).toBe(true);
    expect(passtBuchstabe('Der Medicus', 'D', true)).toBe(true);
  });

  it('gibt einzigartigen richtigen Antworten +70, doppelten richtigen +20, falschen nichts', () => {
    expect(
      chipsFuer([
        { anzeige: 'Katze', spieler: ['s1', 's2'], quelle: 'liste', zaehlt: true },
        { anzeige: 'Koala', spieler: ['s3'], quelle: 'liste', zaehlt: true },
        { anzeige: 'Kiwi', spieler: ['s4'], quelle: 'neu', zaehlt: false },
      ]),
    ).toEqual({ s1: EXOT.doppelt, s2: EXOT.doppelt, s3: EXOT.einzigartig });
    expect(EXOT.einzigartig).toBe(70);
    expect(EXOT.doppelt).toBe(20);
  });

  it('zählt bei nur 2 Aufgaben jede mehr (+100 / +30)', () => {
    const gruppen: Gruppe[] = [
      { anzeige: 'Katze', spieler: ['s1', 's2'], quelle: 'liste', zaehlt: true },
      { anzeige: 'Koala', spieler: ['s3'], quelle: 'liste', zaehlt: true },
    ];
    expect(chipsFuer(gruppen, 2)).toEqual({ s1: 30, s2: 30, s3: 100 });
    expect(chipsFuer(gruppen, 3)).toEqual({ s1: 20, s2: 20, s3: 70 });
    expect(exotWerte(2).einzigartig).toBe(100);
    // Am einen Handy ab 6 Spielern: 2 Aufgaben, also die höheren Werte im Ablauf.
    const sechs = spielerListe(6);
    const k6 = kontext(sechs);
    let r: { zustand: ExotZustand; chips?: Record<string, number> } = {
      zustand: exot.start({ spieler: sechs, modus: 'einHandy' }, [tier, band], new Zufall(1)),
    };
    ['Koala', 'Katze', 'Katze', null, null, null].forEach((text, i) => {
      const spieler = sechs[i]!.id;
      const aktion: Aktion =
        text === null ? { typ: 'zeitAbgelaufen', spieler } : { typ: 'schreiben', spieler, text };
      r = ok(exot.reduce(r.zustand, aktion, k6));
    });
    expect(r.chips).toEqual({ [sechs[0]!.id]: 100, [sechs[1]!.id]: 30, [sechs[2]!.id]: 30 });
  });

  it('zeigt im Info-Fenster, ob eine Antwort einzigartig oder doppelt war', () => {
    const r = alleSchreiben(neu(), ['Katze', 'Kater', 'Koala', null]);
    expect(exot.posten!(r.zustand)).toEqual({
      s1: [{ art: 'richtigDoppelt', betrag: 20 }],
      s2: [{ art: 'richtigDoppelt', betrag: 20 }],
      s3: [{ art: 'einzigartig', betrag: 70 }],
    });
    expect(istEinzigartig(100)).toBe(true);
    expect(istEinzigartig(30)).toBe(false);
  });

  it('läuft ab: geheim schreiben, aufdecken mit Chips, nächste Aufgabe', () => {
    const z = neu();
    expect(exot.schritt(z)).toMatchObject({ geheim: true, timerMs: EXOT.schreibenMs });
    expect(exot.schritt(z).offen).toEqual(ids);
    const r = alleSchreiben(z, ['Katze', 'Kater', 'Koala', null]);
    expect(r.zustand.schritt).toBe('aufdecken');
    expect(r.chips).toEqual({ s1: 20, s2: 20, s3: 70 });
    expect(ansicht(r.zustand).antwortGruppen).toHaveLength(2);
    const weiter = tu(r.zustand, { typ: 'weiter' });
    expect(weiter).toMatchObject({ schritt: 'schreiben', index: 1, eingaben: {} });
    expect(ansicht(weiter).buchstabe).toBe('B');
  });

  it('lässt die Runde über Antworten außerhalb der Liste entscheiden, ohne Entscheidung zählt es nicht', () => {
    const r = alleSchreiben(neu(), ['Kiwi', 'Kolkrabe', 'Koala', 'Koala']);
    expect(r.zustand.schritt).toBe('pruefen');
    expect(ansicht(r.zustand).pruefung?.anzeige).toBe('Kiwi');
    expect(exot.schritt(r.zustand).timerMs).toBe(EXOT.pruefenMs);
    const nachKiwi = ok(versuch(r.zustand, { typ: 'urteil', zaehlt: false }));
    expect(nachKiwi.zustand.schritt).toBe('pruefen');
    expect(ansicht(nachKiwi.zustand).pruefung?.anzeige).toBe('Kolkrabe');
    const ende = ok(versuch(nachKiwi.zustand, { typ: 'zeitAbgelaufen', spieler: 's2' }));
    expect(ende.zustand.schritt).toBe('aufdecken');
    // Kiwi abgelehnt, Kolkrabe zählt nicht (Zeit um, Lars 24.12.), Koala doppelt.
    expect(ende.chips).toEqual({ s3: 20, s4: 20 });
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
    expect(ohneKiwi.chips).toEqual({ s1: 70, s3: 70 });
  });

  it('hat am einen Handy ab 6 Spielern nur 2 Aufgaben', () => {
    expect(aufgabenAnzahl(5, 'einHandy')).toBe(3);
    expect(aufgabenAnzahl(6, 'einHandy')).toBe(2);
    expect(aufgabenAnzahl(10, 'lobby')).toBe(3);
  });
});

describe('Exot in der Lobby (DECISIONS „Exot in der Lobby“)', () => {
  const lobby = (aufgaben: Aufgabe[] = [tier, band, tier]) =>
    exot.start({ spieler: leute, modus: 'lobby' }, aufgaben, new Zufall(1));
  const kl = kontext(leute);
  const vl = (z: ExotZustand, a: Aktion) => exot.reduce(z, a, kl);
  const schreibe = (z: ExotZustand, texte: (string | null)[]) => {
    let r: { zustand: ExotZustand; chips?: Record<string, number> } = { zustand: z };
    texte.forEach((text, i) => {
      const spieler = ids[i]!;
      r = ok(
        vl(
          r.zustand,
          text === null ? { typ: 'zeitAbgelaufen', spieler } : { typ: 'schreiben', spieler, text },
        ),
      );
    });
    return r;
  };

  it('lässt alle gleichzeitig am eigenen Handy schreiben, jeder mit eigener Frist', () => {
    const z = lobby();
    for (const id of ids) {
      expect(exot.zug?.(z, id)).toEqual({ name: 'schreiben-0', timerMs: EXOT.schreibenMs });
    }
    expect(ansicht(z).offen).toEqual(ids);
    const nach = ok(vl(z, { typ: 'schreiben', spieler: 's3', text: 'Koala' })).zustand;
    expect(exot.zug?.(nach, 's3')).toBeNull();
    expect(ansicht(nach).offen).toEqual(['s1', 's2', 's4']);
  });

  it('stimmt bei „Zählt das?“ ab: Mehrheit entscheidet, der Autor stimmt nicht mit', () => {
    const r = schreibe(lobby(), ['Kiwi', 'Koala', 'Kuh', 'Kamel']);
    expect(r.zustand.schritt).toBe('pruefen');
    expect(exot.zug?.(r.zustand, 's1')).toBeNull();
    expect(exot.schritt(r.zustand).offen).toEqual(['s2', 's3', 's4']);
    expect(exot.zug?.(r.zustand, 's2')).toEqual({ name: 'pruefen-0-3', timerMs: EXOT.pruefenMs });
    // Der Autor und ein einzelnes „Urteil“ entscheiden nichts.
    expect(vl(r.zustand, { typ: 'stimme', spieler: 's1', zaehlt: true }).ok).toBe(false);
    expect(vl(r.zustand, { typ: 'urteil', zaehlt: true }).ok).toBe(false);
    let z = ok(vl(r.zustand, { typ: 'stimme', spieler: 's2', zaehlt: false })).zustand;
    expect(z.schritt).toBe('pruefen');
    // Zweimal abstimmen geht nicht.
    expect(vl(z, { typ: 'stimme', spieler: 's2', zaehlt: true }).ok).toBe(false);
    z = ok(vl(z, { typ: 'stimme', spieler: 's3', zaehlt: false })).zustand;
    const ende = ok(vl(z, { typ: 'stimme', spieler: 's4', zaehlt: true }));
    expect(ende.zustand.schritt).toBe('aufdecken');
    // Kiwi mit 1:2 abgelehnt; die drei aus der Liste sind einzigartig.
    expect(ende.chips).toEqual({ s2: 70, s3: 70, s4: 70 });
  });

  it('zählt bei Gleichstand als richtig; wer die Zeit verstreichen lässt, enthält sich', () => {
    const r = schreibe(lobby(), ['Kiwi', 'Koala', 'Koala', 'Koala']);
    let z = ok(vl(r.zustand, { typ: 'stimme', spieler: 's2', zaehlt: true })).zustand;
    z = ok(vl(z, { typ: 'stimme', spieler: 's3', zaehlt: false })).zustand;
    const ende = ok(vl(z, { typ: 'zeitAbgelaufen', spieler: 's4' }));
    expect(ende.zustand.schritt).toBe('aufdecken');
    expect(ende.chips).toEqual({ s1: 70, s2: 20, s3: 20, s4: 20 });
    // Niemand stimmt ab: zählt nicht (Lars 24.12.).
    let leer = r.zustand;
    for (const id of ['s2', 's3', 's4']) {
      leer = ok(vl(leer, { typ: 'zeitAbgelaufen', spieler: id })).zustand;
    }
    expect(ansicht(leer).antwortGruppen.find((g) => g.anzeige === 'Kiwi')?.zaehlt).toBe(false);
  });

  it('fragt nacheinander nach jeder Antwort außerhalb der Liste, mit frischen Stimmen', () => {
    const r = schreibe(lobby(), ['Kiwi', 'Kolkrabe', 'Koala', 'Kuh']);
    let z = r.zustand;
    for (const id of ['s2', 's3', 's4']) {
      z = ok(vl(z, { typ: 'stimme', spieler: id, zaehlt: false })).zustand;
    }
    expect(z.schritt).toBe('pruefen');
    expect(ansicht(z).pruefung?.anzeige).toBe('Kolkrabe');
    expect(z.stimmen).toEqual({});
    expect(exot.schritt(z).offen).toEqual(['s1', 's3', 's4']);
  });

  it('zählt eine Antwort ohne Abstimmung, wenn alle sie geschrieben haben', () => {
    const r = schreibe(lobby(), ['Kiwi', 'Kiwi', 'Kiwi', 'Kiwi']);
    expect(r.zustand.schritt).toBe('aufdecken');
    // Richtig, aber doppelt: jeder +20, also für alle gleich.
    expect(r.chips).toEqual({ s1: 20, s2: 20, s3: 20, s4: 20 });
    expect(ansicht(r.zustand).antwortGruppen[0]).toMatchObject({ zaehlt: true, quelle: 'neu' });
  });

  it('entscheidet neu, wenn der letzte fehlende Abstimmer geht', () => {
    const r = schreibe(lobby(), ['Kiwi', 'Koala', 'Kuh', 'Kamel']);
    let z = ok(vl(r.zustand, { typ: 'stimme', spieler: 's2', zaehlt: true })).zustand;
    z = ok(vl(z, { typ: 'stimme', spieler: 's3', zaehlt: true })).zustand;
    const ende = exot.spielerEntfernt(z, 's4', kl);
    expect(ende.zustand.schritt).toBe('aufdecken');
    expect(ende.chips).toEqual({ s1: 70, s2: 70, s3: 70 });
  });

  it('schickt dem Handy weder die Antwortliste noch fremde Eingaben oder Stimmen', () => {
    let z = ok(vl(lobby(), { typ: 'schreiben', spieler: 's1', text: 'Kiwi' })).zustand;
    const mitten = JSON.stringify(exot.lokal?.(z, 's2'));
    expect(mitten).not.toContain('Kiwi');
    expect(mitten).not.toContain('Katze');
    expect(mitten).not.toContain('Beatles');
    expect(JSON.stringify(exot.lokal?.(z, 's1'))).toContain('Kiwi');
    for (const id of ['s2', 's3', 's4']) {
      z = ok(vl(z, { typ: 'schreiben', spieler: id, text: 'Koala' })).zustand;
    }
    z = ok(vl(z, { typ: 'stimme', spieler: 's2', zaehlt: false })).zustand;
    // Bei der Abstimmung sieht jeder nur die eigene Stimme.
    expect((exot.lokal?.(z, 's3') as ExotZustand).stimmen).toEqual({});
    expect((exot.lokal?.(z, 's2') as ExotZustand).stimmen).toEqual({ s2: false });
    const offen = JSON.stringify(exot.oeffentlich(z));
    for (const schluessel of exot.geheimeSchluessel) expect(offen).not.toContain(`"${schluessel}"`);
  });

  it('zeigt beim Aufdecken nur die Beispiele, die niemand hatte', () => {
    let z = lobby();
    z = ok(vl(z, { typ: 'schreiben', spieler: 's1', text: 'Koala' })).zustand;
    z = ok(vl(z, { typ: 'schreiben', spieler: 's2', text: 'Kuh' })).zustand;
    z = ok(vl(z, { typ: 'zeitAbgelaufen', spieler: 's3' })).zustand;
    z = ok(vl(z, { typ: 'schreiben', spieler: 's4', text: 'Kamel' })).zustand;
    expect(z.schritt).toBe('aufdecken');
    const meins = exot.lokal?.(z, 's3') as ExotZustand;
    expect(ansicht(meins).beispiele).toEqual(ansicht(z).beispiele);
    expect(ansicht(meins).beispiele.length).toBeGreaterThan(0);
    expect(JSON.stringify(meins)).not.toContain('Katze');
    // Spätere Aufgaben verlassen den Host nicht.
    expect(JSON.stringify(meins)).not.toContain('Beatles');
    expect(meins.aufgaben).toHaveLength(3);
  });
});
