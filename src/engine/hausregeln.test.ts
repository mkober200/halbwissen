import { MINISPIELE } from '../games';
import { mitWortfilter, neuePartie, type PartieZustand, reducePartie } from './partie';
import { STARTCHIPS } from './scoring';
import { ablaufVon, zugVon } from './sicht';
import { testInhalte } from './simulation';
import { ok } from './testhilfen';
import { mitTempo, TEMPI, TIMER_MS } from './timer';
import type { NeuerSpieler, SpielId } from './typen';
import { filtereText, istGefiltert, nurGefiltert } from './wortfilter';

const spieler: NeuerSpieler[] = ['Ana', 'Ben', 'Cem', 'Dan'].map((name, i) => ({
  id: `s${i + 1}`,
  name,
  avatar: null,
}));

function lobby(nurSpiele: SpielId[], extra: { tempo?: 0.75 | 1 | 1.5 } = {}): PartieZustand {
  return ok(
    neuePartie({
      modus: 'lobby',
      laenge: 'kurz',
      spieler,
      seed: 3,
      inhalte: testInhalte(),
      nurSpiele,
      joker: false,
      ...extra,
    }),
  );
}

/** Startet die erste Runde (Walze und Spielkarte übersprungen). */
const losGehts = (z: PartieZustand) => ok(reducePartie(z, { typ: 'losGehts' }));

describe('Hausregel Tempo (SPEC 4.8, 15.2)', () => {
  it('rechnet die Timer um und rundet auf ganze Sekunden', () => {
    expect(mitTempo(30_000, TEMPI.schnell)).toBe(23_000);
    expect(mitTempo(30_000, TEMPI.gemuetlich)).toBe(45_000);
    expect(mitTempo(15_000, TEMPI.normal)).toBe(15_000);
    expect(mitTempo(6_000, undefined)).toBe(6_000);
  });

  it('ist ohne Angabe normal und steht in der Partie', () => {
    expect(lobby(['schaetzWette']).tempo).toBe(1);
    expect(lobby(['schaetzWette'], { tempo: 1.5 }).tempo).toBe(1.5);
  });

  it('verlängert in der Lobby die Wette, aber nicht die Fragen bei Fachgebiet', () => {
    const z = losGehts(lobby(['fachgebiet'], { tempo: 1.5 }));
    expect(z.runde?.id).toBe('fachgebiet');
    // Erst setzen (Tempo wirkt), …
    expect(zugVon(z, 's1')?.timerMs).toBe(mitTempo(TIMER_MS.wetten, 1.5));
    // … dann die Fragen: Die Antwortzeit zählt für den Besten, sie bleibt gleich.
    const gesetzt = ok(
      reducePartie(z, {
        typ: 'runde',
        aktion: { typ: 'wette', spieler: 's1', auf: null, einsatz: 0 } as never,
      }),
    );
    expect(zugVon(gesetzt, 's1')?.timerMs).toBe(TIMER_MS.fachfrage);
    expect(MINISPIELE.fachgebiet.zug!(gesetzt.runde!.zustand, 's1')?.festeZeit).toBe(true);
  });

  it('lässt Geschicklichkeit gleich: Buchstabensalat in der Lobby', () => {
    const normal = losGehts(lobby(['buchstabensalat']));
    const gemuetlich = losGehts(lobby(['buchstabensalat'], { tempo: 1.5 }));
    // Wette: verlängert
    expect(zugVon(gemuetlich, 's1')?.timerMs).toBe(60_000);
    expect(zugVon(normal, 's1')?.timerMs).toBe(40_000);
  });

  it('rechnet auch gemeinsame Countdowns um (Halbe-halbe: Verhandeln)', () => {
    const normal = losGehts(lobby(['halbeHalbe']));
    const schnell = losGehts(lobby(['halbeHalbe'], { tempo: 0.75 }));
    const a = ablaufVon(normal);
    const b = ablaufVon(schnell);
    expect(a).not.toBeNull();
    expect(b!.timerMs).toBe(mitTempo(a!.timerMs, 0.75));
  });
});

describe('Hausregel Startchips (SPEC 5, 15.2)', () => {
  it('gibt allen die gewählten Startchips, ohne Angabe 1.000', () => {
    expect(lobby(['schaetzWette']).spieler.every((s) => s.chips === STARTCHIPS)).toBe(true);
    for (const startchips of [500, 1500, 2000] as const) {
      const z = ok(
        neuePartie({
          modus: 'einHandy',
          laenge: 'kurz',
          spieler,
          seed: 1,
          inhalte: testInhalte(),
          startchips,
        }),
      );
      expect(z.spieler.map((s) => s.chips)).toEqual([
        startchips,
        startchips,
        startchips,
        startchips,
      ]);
      expect(z.chipsVorRunde.s1).toBe(startchips);
    }
  });
});

describe('Hausregel Wortfilter (SPEC 15.4)', () => {
  it('erkennt, wenn von einer Antwort nur „***“ übrig bleibt', () => {
    expect(nurGefiltert('Arschloch')).toBe(true);
    expect(nurGefiltert(' Wichser! ')).toBe(true);
    expect(nurGefiltert('Du Arschloch')).toBe(false);
    expect(nurGefiltert('Schuhregal')).toBe(false);
    expect(nurGefiltert('')).toBe(false);
  });

  it('ersetzt beleidigende Wörter und Beugungen, sonst nichts', () => {
    expect(filtereText('Du Arschloch!')).toBe('Du ***!');
    expect(filtereText('Wichser und Hurensöhne')).toBe('*** und ***');
    expect(filtereText('Schuhregal, Spaß, Mongolei, Hurrikan')).toBe(
      'Schuhregal, Spaß, Mongolei, Hurrikan',
    );
    expect(istGefiltert('DRECKSAU')).toBe(true);
    // „Scheiß“ und „Scheiss“ gleich (ß wie ss), auch zusammengesetzt.
    expect(istGefiltert('Scheiss')).toBe(true);
    expect(istGefiltert('Scheißkerl')).toBe(true);
    expect(istGefiltert('Scheibe')).toBe(false);
  });

  it('merkt sich für die Walze nur die Spiele, die gelost werden können (Vorschlag 20)', () => {
    const drei = ok(
      neuePartie({
        modus: 'einHandy',
        laenge: 'kurz',
        spieler: spieler.slice(0, 3),
        seed: 3,
        inhalte: testInhalte(),
        nurSpiele: ['schaetzWette', 'fachgebiet', 'zeitstrahl', 'werVonUns'],
      }),
    );
    // „Wer von uns …?“ braucht 4 Spieler: Zu dritt läuft es nicht auf der Walze mit.
    expect([...drei.waehlbar!].sort()).toEqual(['fachgebiet', 'schaetzWette', 'zeitstrahl']);
    const vier = lobby(['schaetzWette', 'fachgebiet', 'zeitstrahl', 'werVonUns']);
    expect([...vier.waehlbar!].sort()).toEqual([
      'fachgebiet',
      'schaetzWette',
      'werVonUns',
      'zeitstrahl',
    ]);
  });

  it('filtert nur das Textfeld einer Spielaktion', () => {
    expect(mitWortfilter({ typ: 'schreiben', spieler: 's1', text: 'Fick dich' })).toEqual({
      typ: 'schreiben',
      spieler: 's1',
      text: '*** dich',
    });
    const ohneText = { typ: 'stimme', spieler: 's1', zaehlt: true };
    expect(mitWortfilter(ohneText)).toBe(ohneText);
  });

  it('ist ohne Angabe aus und wirkt sonst auf Eingaben im Spiel', () => {
    const basis = {
      modus: 'einHandy' as const,
      laenge: 'kurz' as const,
      spieler,
      seed: 5,
      inhalte: testInhalte(),
      nurSpiele: ['exot'] as SpielId[],
      joker: false,
    };
    expect(ok(neuePartie(basis)).wortfilter).toBe(false);
    const z = losGehts(ok(neuePartie({ ...basis, wortfilter: true })));
    expect(z.runde?.id).toBe('exot');
    const schritt = MINISPIELE.exot.schritt(z.runde!.zustand);
    const wer = schritt.offen[0]!;
    const danach = ok(
      reducePartie(z, {
        typ: 'runde',
        aktion: { typ: 'schreiben', spieler: wer, text: 'Wichser Hund' } as never,
      }),
    );
    expect(JSON.stringify(danach.runde?.zustand)).toContain('***');
    expect(JSON.stringify(danach.runde?.zustand)).not.toContain('Wichser');
  });
});
