/**
 * Lobby: Joker-Ziehen und Walze laufen auf allen Handys gleichzeitig, der Host schaltet weiter
 * (DECISIONS.md „Lobby: Joker-Ziehen und Walze gleichzeitig, der Host schaltet weiter“).
 */
import {
  neuePartie,
  type PartieAktion,
  type PartieZustand,
  reducePartie,
  vorspannFuer,
} from './partie';
import { darfSenden, oeffentlicheSicht } from './sicht';
import { testInhalte } from './simulation';
import { ok } from './testhilfen';
import type { Modus, NeuerSpieler } from './typen';

const spieler: NeuerSpieler[] = ['Ana', 'Ben', 'Cem', 'Dan'].map((name, i) => ({
  id: `s${i + 1}`,
  name,
  avatar: null,
}));

function partie(modus: Modus = 'lobby', joker = true): PartieZustand {
  return ok(
    neuePartie({
      modus,
      laenge: 'kurz',
      spieler,
      seed: 5,
      inhalte: testInhalte(),
      nurSpiele: ['schaetzWette', 'werVonUns', 'innereUhr', 'fachgebiet'],
      joker,
    }),
  );
}

const tu = (z: PartieZustand, ...aktionen: PartieAktion[]) =>
  aktionen.reduce((s, a) => ok(reducePartie(s, a)), z);
const ziehen = (id: string): PartieAktion => ({ typ: 'jokerZiehen', spieler: id, index: 0 });

describe('Lobby: Vorspann vor der Spielkarte', () => {
  it('beginnt mit dem Joker-Ziehen, dann Walze, dann Spielkarte', () => {
    let z = partie();
    expect(z.vorspann).toBe('joker');
    z = tu(z, { typ: 'jokerVorgestellt' }, ...spieler.map((s) => ziehen(s.id)));
    // Noch keine Walze: Erst der Host schaltet weiter.
    expect(z.vorspann).toBe('joker');
    z = tu(z, { typ: 'auslosen' });
    expect(z.vorspann).toBe('walze');
    z = tu(z, { typ: 'gelost' });
    expect(z.vorspann).toBe('karte');
  });

  it('beginnt ohne Joker gleich mit der Walze', () => {
    expect(partie('lobby', false).vorspann).toBe('walze');
  });

  it('gibt es im Ein-Handy-Modus nicht', () => {
    const z = partie('einHandy');
    expect(z.vorspann).toBeUndefined();
    expect(vorspannFuer(z)).toBeUndefined();
    expect(reducePartie(z, { typ: 'auslosen' }).ok).toBe(false);
    expect(reducePartie(z, { typ: 'gelost' }).ok).toBe(false);
  });

  it('gibt beim Auslosen Säumigen die erste Karte, damit niemand aufhält', () => {
    const z = tu(partie(), { typ: 'jokerVorgestellt' }, ziehen('s1'), { typ: 'auslosen' });
    expect(z.vorspann).toBe('walze');
    expect(Object.keys(z.joker.karten).sort()).toEqual(['s1', 's2', 's3', 's4']);
    expect(z.joker.vorgestellt).toBe(true);
  });

  it('lässt „Ich bin bereit“ erst auf der Spielkarte zu', () => {
    const z = tu(partie(), { typ: 'jokerVorgestellt' }, ...spieler.map((s) => ziehen(s.id)));
    // Nach dem Ziehen zählt „bereit“ fürs Auslosen, nicht für die Spielkarte.
    const einer = tu(z, { typ: 'bereit', spieler: 's1' });
    expect(einer.vorspann).toBe('joker');
    const walze = tu(z, { typ: 'auslosen' });
    expect(reducePartie(walze, { typ: 'bereit', spieler: 's1' }).ok).toBe(false);
    const karte = tu(walze, { typ: 'gelost' });
    expect(reducePartie(karte, { typ: 'bereit', spieler: 's1' }).ok).toBe(true);
  });

  it('ändert nichts, wenn der Schritt schon vorbei ist (doppeltes Tippen)', () => {
    const karte = tu(
      partie('lobby', false),
      { typ: 'gelost' },
      { typ: 'gelost' },
      { typ: 'auslosen' },
    );
    expect(karte.vorspann).toBe('karte');
  });

  it('beginnt jede weitere Runde mit der Walze, vor dem Finale ohne', () => {
    let z = tu(partie('lobby', false), { typ: 'gelost' }, { typ: 'losGehts' });
    expect(z.phase).toBe('spiel');
    // Abkürzung: direkt in den Zwischenstand.
    const zwischen: PartieZustand = { ...z, phase: 'zwischenstand', runde: null };
    z = tu(zwischen, { typ: 'weiter' });
    expect(z.phase).toBe('spielkarte');
    expect(z.vorspann).toBe('walze');
    const vorFinale: PartieZustand = {
      ...z,
      phase: 'zwischenstand',
      runde: null,
      rundeIndex: z.plan.length - 2,
    };
    expect(tu(vorFinale, { typ: 'weiter' }).vorspann).toBe('karte');
  });

  it('steht für alle in der öffentlichen Sicht und nur der Host schaltet', () => {
    const z = partie();
    expect(oeffentlicheSicht(z).vorspann).toBe('joker');
    expect(darfSenden({ typ: 'auslosen' }, 's1', 's1')).toBe(true);
    expect(darfSenden({ typ: 'auslosen' }, 's2', 's1')).toBe(false);
    expect(darfSenden({ typ: 'gelost' }, 's2', 's1')).toBe(false);
  });

  it('gibt das Ziehen frei, sobald alle, die ziehen müssen, „Bereit“ getippt haben', () => {
    let z = tu(partie(), { typ: 'bereit', spieler: 's1' }, { typ: 'bereit', spieler: 's2' });
    expect(z.joker.vorgestellt).toBe(false);
    expect(reducePartie(z, ziehen('s1'))).toEqual({ ok: false, grund: 'joker-nicht-freigegeben' });
    z = tu(z, { typ: 'bereit', spieler: 's3' }, { typ: 'bereit', spieler: 's4' });
    expect(z.joker.vorgestellt).toBe(true);
    expect(z.vorspann).toBe('joker');
    // Das „Bereit“ an der Erklärung zählt nicht für die Spielkarte.
    expect(z.bereit).toEqual([]);
    z = tu(z, ...spieler.map((s) => ziehen(s.id)), { typ: 'auslosen' }, { typ: 'gelost' });
    expect(z.phase).toBe('spielkarte');
    expect(z.bereit).toEqual([]);
  });

  it('lässt den Host ohne die Letzten freigeben; ihr „Bereit“ verfällt', () => {
    const z = tu(partie(), { typ: 'bereit', spieler: 's1' }, { typ: 'jokerVorgestellt' });
    expect(z.joker.vorgestellt).toBe(true);
    expect(z.bereit).toEqual([]);
    expect(darfSenden({ typ: 'jokerVorgestellt' }, 's2', 's1')).toBe(false);
  });

  it('lässt beim Auslosen kein „Bereit“ von der Erklärung stehen', () => {
    const z = tu(partie(), { typ: 'bereit', spieler: 's2' }, { typ: 'auslosen' });
    expect(z.vorspann).toBe('walze');
    expect(z.bereit).toEqual([]);
  });

  it('startet keine Runde, wenn jemand während der Joker-Erklärung geht', () => {
    const fuenf = ok(
      neuePartie({
        modus: 'lobby',
        laenge: 'kurz',
        spieler: [...spieler, { id: 's5', name: 'Eva', avatar: null }],
        seed: 5,
        inhalte: testInhalte(),
        nurSpiele: ['schaetzWette', 'werVonUns', 'innereUhr', 'fachgebiet'],
      }),
    );
    let z = tu(
      fuenf,
      ...['s1', 's2', 's3', 's4'].map((id) => ({ typ: 'bereit', spieler: id }) as PartieAktion),
    );
    z = tu(z, { typ: 'spielerAussetzen', spieler: 's5' });
    expect(z.phase).toBe('spielkarte');
    expect(z.joker.vorgestellt).toBe(true);
    expect(z.vorspann).toBe('joker');
  });
});
