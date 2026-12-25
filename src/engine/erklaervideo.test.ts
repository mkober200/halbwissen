/**
 * Lobby: Jeder wählt vor dem Spiel selbst „Video ansehen“ oder „Anleitung lesen“ (DECISIONS.md
 * „Vor dem Spiel: Video oder Anleitung“); der Host weiß, wer gerade schaut.
 */
import {
  neuePartie,
  type PartieAktion,
  type PartieZustand,
  reducePartie,
  videoSchauerJetzt,
} from './partie';
import { darfSenden, oeffentlicheSicht } from './sicht';
import { testInhalte } from './simulation';
import { ok } from './testhilfen';
import type { Modus, NeuerSpieler } from './typen';

const spieler: NeuerSpieler[] = ['Ana', 'Ben', 'Cem'].map((name, i) => ({
  id: `s${i + 1}`,
  name,
  avatar: null,
}));

function partie(modus: Modus = 'lobby'): PartieZustand {
  return ok(
    neuePartie({
      modus,
      laenge: 'kurz',
      spieler,
      seed: 3,
      inhalte: testInhalte(),
      nurSpiele: ['schaetzWette', 'werVonUns', 'innereUhr', 'fachgebiet'],
      joker: false,
    }),
  );
}

const tu = (z: PartieZustand, ...aktionen: PartieAktion[]) =>
  aktionen.reduce((s, a) => ok(reducePartie(s, a)), z);

describe('Wer schaut das Video (Lobby)', () => {
  it('merkt sich auf der Spielkarte, wer das Video schaut, und hält nichts an', () => {
    let z = partie();
    expect(z.vorspann).toBe('walze');
    // Vor der Spielkarte ändert es nichts.
    expect(tu(z, { typ: 'video', spieler: 's1', schaut: true })).toBe(z);
    z = tu(z, { typ: 'gelost' }, { typ: 'video', spieler: 's1', schaut: true });
    z = tu(z, { typ: 'video', spieler: 's2', schaut: true });
    expect(videoSchauerJetzt(z)).toEqual(['s1', 's2']);
    expect(oeffentlicheSicht(z).videoSchauer?.wer).toEqual(['s1', 's2']);
    z = tu(z, { typ: 'video', spieler: 's1', schaut: false });
    expect(videoSchauerJetzt(z)).toEqual(['s2']);
    // Das Video hält nichts an: Alle bereit, und die Runde startet.
    z = tu(z, ...spieler.map((s): PartieAktion => ({ typ: 'bereit', spieler: s.id })));
    expect(z.phase).toBe('spiel');
    expect(videoSchauerJetzt(z)).toEqual([]);
    // Ein Schließen, das zu spät ankommt, schadet nicht.
    expect(tu(z, { typ: 'video', spieler: 's2', schaut: false })).toBe(z);
  });

  it('meldet jeder nur für sich, und nur in der Lobby', () => {
    const v = (spieler: string): PartieAktion => ({ typ: 'video', spieler, schaut: true });
    expect(darfSenden(v('s2'), 's2', 's1')).toBe(true);
    expect(darfSenden(v('s2'), 's3', 's1')).toBe(false);
    expect(darfSenden(v('s2'), 's1', 's1')).toBe(false);
    expect(reducePartie(partie('einHandy'), v('s1'))).toEqual({ ok: false, grund: 'nur-lobby' });
  });
});
