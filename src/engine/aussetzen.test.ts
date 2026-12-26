/**
 * Lobby: Wer offline ist, setzt aus und kommt mit seinen Chips zurück (DECISIONS.md „Lobby: Wer
 * offline ist, setzt aus“).
 */
import {
  aktuellerSchritt,
  endeNachFinale,
  neuePartie,
  nochNichtBereit,
  oeffentlicherZustand,
  type PartieAktion,
  type PartieZustand,
  reducePartie,
  veraenderung,
} from './partie';
import { finaleAenderung } from '../games/finale/logic';
import { darfSenden } from './sicht';
import { NACHRUECKEN_MINDESTENS } from './scoring';
import { testInhalte } from './simulation';
import { ok } from './testhilfen';
import type { NeuerSpieler } from './typen';

const namen = ['Ana', 'Ben', 'Cem', 'Dan', 'Eva'];
const spieler = (anzahl: number): NeuerSpieler[] =>
  namen.slice(0, anzahl).map((name, i) => ({ id: `s${i + 1}`, name, avatar: null }));

function partie(anzahl = 4, joker = false): PartieZustand {
  const neu = ok(
    neuePartie({
      modus: 'lobby',
      laenge: 'kurz',
      spieler: spieler(anzahl),
      seed: 5,
      inhalte: testInhalte(),
      nurSpiele: ['schaetzWette'],
      joker,
    }),
  );
  // In der Lobby läuft erst die Walze; der Host schaltet zur Spielkarte.
  return joker ? neu : ok(reducePartie(neu, { typ: 'gelost' }));
}

const tu = (z: PartieZustand, ...aktionen: PartieAktion[]) =>
  aktionen.reduce((s, a) => ok(reducePartie(s, a)), z);
const aus = (id: string): PartieAktion => ({ typ: 'spielerAussetzen', spieler: id });
const zurueck = (id: string): PartieAktion => ({ typ: 'spielerZurueck', spieler: id });
const mitChips = (z: PartieZustand, chips: number[]): PartieZustand => ({
  ...z,
  spieler: z.spieler.map((s, i) => ({ ...s, chips: chips[i] ?? s.chips })),
});
const ids = (z: PartieZustand) => z.spieler.map((s) => s.id);

describe('Lobby: Wer offline ist, setzt aus', () => {
  it('nimmt ihn aus dem laufenden Spiel und merkt sich seine Chips', () => {
    const imSpiel = tu(mitChips(partie(), [1000, 1000, 1000, 730]), { typ: 'losGehts' });
    expect(aktuellerSchritt(imSpiel)?.offen).toContain('s4');
    const z = tu(imSpiel, aus('s4'));
    expect(ids(z)).toEqual(['s1', 's2', 's3']);
    expect(z.abwesend).toEqual([{ id: 's4', name: 'Dan', avatar: null, chips: 730 }]);
    // Niemand wartet mehr auf ihn, und er ist nicht für immer entfernt.
    expect(aktuellerSchritt(z)?.offen).toEqual(['s1', 's2', 's3']);
    expect(z.entfernt).toEqual([]);
    // Alle Handys erfahren, wer aussetzt.
    expect(oeffentlicherZustand(z).abwesend?.map((s) => s.name)).toEqual(['Dan']);
  });

  it('geht nicht, wenn sonst weniger als 3 Spieler übrig wären', () => {
    expect(reducePartie(partie(3), aus('s3'))).toEqual({ ok: false, grund: 'zu-wenige-spieler' });
  });

  it('startet die Runde, wenn nur noch er bei „Ich bin bereit“ fehlt', () => {
    const karte = tu(
      partie(),
      { typ: 'bereit', spieler: 's1' },
      { typ: 'bereit', spieler: 's2' },
      { typ: 'bereit', spieler: 's3' },
    );
    expect(nochNichtBereit(karte)).toEqual(['s4']);
    expect(tu(karte, aus('s4')).phase).toBe('spiel');
  });

  it('wer zurückkommt, wartet und steigt beim nächsten Spiel mit seinen Chips wieder ein', () => {
    const imSpiel = tu(mitChips(partie(), [200, 1000, 1000, 1730]), { typ: 'losGehts' });
    const wartet = tu(imSpiel, aus('s4'), zurueck('s4'));
    // Im laufenden Spiel ist er noch nicht wieder dabei.
    expect(ids(wartet)).toEqual(['s1', 's2', 's3']);
    expect(wartet.abwesend).toEqual([]);
    expect(wartet.wartend).toEqual([{ id: 's4', name: 'Dan', avatar: null, chips: 1730 }]);

    const naechstes = tu(
      { ...wartet, phase: 'zwischenstand', runde: null },
      { typ: 'weiter' },
      { typ: 'gelost' },
      { typ: 'losGehts' },
    );
    expect(naechstes.phase).toBe('spiel');
    // Seine 1.730 Chips, nicht der niedrigste Stand der anderen.
    expect(naechstes.spieler.find((s) => s.id === 's4')?.chips).toBe(1730);
    expect(naechstes.wartend).toEqual([]);
    expect(naechstes.chipsVorRunde.s4).toBe(1730);
  });

  it('steht nach dem verpassten Spiel wieder im Zwischenstand, mit seinen Chips', () => {
    const imSpiel = tu(mitChips(partie(5), [1000, 1000, 1000, 1000, 640]), { typ: 'losGehts' });
    let z = tu(imSpiel, aus('s5'), zurueck('s5'));
    // Das Spiel läuft ohne Eingaben zu Ende.
    for (let i = 0; z.phase === 'spiel' && i < 200; i += 1) {
      const offen = aktuellerSchritt(z)?.offen[0];
      const aktion: { typ: string; spieler?: string } = offen
        ? { typ: 'zeitAbgelaufen', spieler: offen }
        : { typ: 'weiter' };
      z = tu(z, { typ: 'runde', aktion });
    }
    expect(z.phase).toBe('zwischenstand');
    expect(z.spieler.map((s) => [s.id, s.chips])).toEqual([
      ['s1', 1000],
      ['s2', 1000],
      ['s3', 1000],
      ['s4', 1000],
      ['s5', 640],
    ]);
    expect(z.wartend).toEqual([]);
    expect(veraenderung(z).s5).toBe(0);
  });

  it('wer im Zwischenstand zurückkommt, ist sofort wieder dabei', () => {
    const imSpiel = tu(mitChips(partie(5), [1000, 1000, 1000, 1000, 640]), { typ: 'losGehts' });
    const zwischen: PartieZustand = {
      ...tu(imSpiel, aus('s5')),
      phase: 'zwischenstand',
      runde: null,
    };
    const z = tu(zwischen, zurueck('s5'));
    expect(z.spieler.find((s) => s.id === 's5')?.chips).toBe(640);
    expect(z.wartend).toEqual([]);
    // Auf der nächsten Spielkarte gehört er zu denen, die bereit sein müssen.
    expect(nochNichtBereit(tu(z, { typ: 'weiter' }, { typ: 'gelost' }))).toContain('s5');
  });

  it('wer länger weg ist, überspringt auch mehrere Spiele', () => {
    const imSpiel = tu(partie(5), { typ: 'losGehts' }, aus('s5'));
    const naechstes = tu(
      { ...imSpiel, phase: 'zwischenstand', runde: null },
      { typ: 'weiter' },
      { typ: 'gelost' },
    );
    // Auf der Spielkarte müssen nur die vier bereit sein, die da sind.
    expect(nochNichtBereit(naechstes)).toEqual(['s1', 's2', 's3', 's4']);
    expect(tu(naechstes, { typ: 'losGehts' }).abwesend?.map((s) => s.id)).toEqual(['s5']);
  });

  it('behält seine Joker-Karte, auch eine benutzte', () => {
    let z = tu(partie(4, true), { typ: 'jokerVorgestellt' });
    for (const id of ['s1', 's2', 's3', 's4']) {
      z = tu(z, { typ: 'jokerZiehen', spieler: id, index: 0 } as PartieAktion);
    }
    const karte = { ...z.joker.karten.s4!, benutzt: true };
    z = { ...z, joker: { ...z.joker, karten: { ...z.joker.karten, s4: karte } } };
    z = tu(z, aus('s4'), zurueck('s4'), { typ: 'losGehts' });
    expect(z.spieler.some((s) => s.id === 's4')).toBe(true);
    expect(z.joker.karten.s4).toEqual(karte);
  });

  it('ein Neuer, der noch nie mitgespielt hat, steigt weiter mit dem niedrigsten Stand ein', () => {
    const neu = { id: 'n', name: 'Neu', avatar: null };
    const z = tu(
      mitChips(partie(), [900, 200, 700, 800]),
      { typ: 'spielerHinzufuegen', spieler: neu },
      aus('n'),
    );
    expect(z.wartend).toEqual([]);
    expect(z.abwesend).toEqual([neu]);
    const dabei = tu(z, zurueck('n'), { typ: 'losGehts' });
    expect(dabei.spieler.find((s) => s.id === 'n')?.chips).toBe(NACHRUECKEN_MINDESTENS);
  });

  it('wer wieder da ist, steht am Ende mit seinen Chips in der Rangliste', () => {
    const imSpiel = tu(mitChips(partie(5), [900, 800, 700, 600, 850]), { typ: 'losGehts' });
    // s5 ist zurück und wartet, s4 ist noch offline.
    const z = tu(imSpiel, aus('s5'), zurueck('s5'), aus('s4'));
    const ende = endeNachFinale(z);
    expect(ende.phase).toBe('endstand');
    expect(ende.endstand?.map((p) => [p.spieler, p.platz, p.chips])).toEqual([
      ['s1', 1, 900],
      ['s5', 2, 850],
      ['s2', 3, 800],
      ['s3', 4, 700],
    ]);
    // Dasselbe, wenn der Host die Partie vorzeitig beendet.
    expect(tu(z, { typ: 'beenden' }).endstand?.map((p) => p.spieler)).toEqual([
      's1',
      's5',
      's2',
      's3',
    ]);
  });

  it('im Stechen: Wer offline geht, kann es nicht mehr gewinnen', () => {
    const stechen = endeNachFinale(mitChips(partie(5), [900, 900, 900, 100, 50]));
    expect(stechen.stechen?.beteiligte).toEqual(['s1', 's2', 's3']);
    const weiter = tu(stechen, aus('s1'), zurueck('s1'));
    expect(weiter.phase).toBe('stechen');
    expect(weiter.stechen?.beteiligte).toEqual(['s2', 's3']);
    // s3 geht auch: s2 gewinnt. s1 ist wieder da und steht mit seinen Chips dahinter.
    const ende = tu(weiter, aus('s3'));
    expect(ende.phase).toBe('endstand');
    expect(ende.endstand?.map((p) => p.spieler)).toEqual(['s2', 's1', 's4', 's5']);
  });

  it('nimmt niemanden doppelt an und lässt Ausgesetzte nicht als Neue beitreten', () => {
    const z = tu(partie(5), aus('s5'));
    expect(reducePartie(z, aus('s5'))).toEqual({ ok: false, grund: 'unbekannter-spieler' });
    expect(reducePartie(z, zurueck('s4'))).toEqual({ ok: false, grund: 'unbekannter-spieler' });
    expect(
      reducePartie(z, {
        typ: 'spielerHinzufuegen',
        spieler: { id: 's5', name: 'Eva', avatar: null },
      }),
    ).toEqual({ ok: false, grund: 'setzt-aus' });
    // Sein Name bleibt vergeben.
    expect(
      reducePartie(z, {
        typ: 'spielerHinzufuegen',
        spieler: { id: 'x', name: 'Eva', avatar: null },
      }),
    ).toEqual({ ok: false, grund: 'name-doppelt' });
  });

  it('der Host kann einen Ausgesetzten ganz entfernen: dann kommt er nicht zurück', () => {
    const z = tu(partie(5), aus('s5'), { typ: 'spielerEntfernen', spieler: 's5' });
    expect(z.abwesend).toEqual([]);
    expect(z.entfernt).toEqual(['s5']);
    expect(reducePartie(z, zurueck('s5')).ok).toBe(false);
  });

  it('geht nach dem Ende nicht mehr und nur vom Host aus', () => {
    const ende = tu(partie(5), aus('s5'), { typ: 'beenden' });
    expect(reducePartie(ende, zurueck('s5'))).toEqual({ ok: false, grund: 'falsche-phase' });
    expect(reducePartie(ende, aus('s4'))).toEqual({ ok: false, grund: 'falsche-phase' });
    expect(darfSenden(aus('s2'), 's2', 's1')).toBe(false);
    expect(darfSenden(zurueck('s2'), 's2', 's1')).toBe(false);
    expect(darfSenden(aus('s2'), 's1', 's1')).toBe(true);
  });
});

describe('Finale: Aussetzen nach dem Setzen rettet den Einsatz nicht (Vorschlag 2)', () => {
  function imFinale(): PartieZustand {
    const z = mitChips(partie(4), [1000, 1000, 1000, 1000]);
    return tu({ ...z, rundeIndex: z.plan.length - 1 }, { typ: 'losGehts' });
  }
  const runde = (aktion: unknown): PartieAktion => ({ typ: 'runde', aktion }) as PartieAktion;

  it('zählt die offenen Fragen als „keine Antwort“: 300 gesetzt, nichts beantwortet', () => {
    let z = imFinale();
    expect(z.runde?.id).toBe('finale');
    z = tu(z, runde({ typ: 'einsatz', spieler: 's4', betrag: 300, stufe: 2 }));
    z = tu(z, aus('s4'));
    // Drei falsche Antworten: höchstens der Einsatz ist weg.
    expect(z.abwesend?.find((s) => s.id === 's4')?.chips).toBe(700);
  });

  it('ohne Einsatz bleibt alles, wie es war', () => {
    const z = tu(imFinale(), aus('s4'));
    expect(z.abwesend?.find((s) => s.id === 's4')?.chips).toBe(1000);
  });

  it('kommt mit diesem Stand zur Siegerehrung zurück', () => {
    let z = imFinale();
    z = tu(z, runde({ typ: 'einsatz', spieler: 's4', betrag: 1000, stufe: 1 }), aus('s4'));
    z = tu(z, zurueck('s4'));
    const ende = endeNachFinale(z);
    expect(ende.spieler.find((s) => s.id === 's4')?.chips).toBe(1000 + finaleAenderung(1000, 1, 0));
    expect(finaleAenderung(1000, 1, 0)).toBeLessThan(0);
  });
});
