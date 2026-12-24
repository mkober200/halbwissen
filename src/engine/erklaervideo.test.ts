/**
 * Lobby: Die Spielleitung startet auf der Spielkarte das Erklärvideo für alle (DECISIONS.md
 * „Erklärvideo vor dem Spiel“).
 */
import { neuePartie, type PartieAktion, type PartieZustand, reducePartie } from './partie';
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

describe('Erklärvideo für alle (Lobby)', () => {
  it('geht erst auf der Spielkarte, zählt jeden Start und steht im öffentlichen Stand', () => {
    let z = partie();
    expect(z.vorspann).toBe('walze');
    expect(reducePartie(z, { typ: 'erklaervideo' })).toEqual({ ok: false, grund: 'noch-vorspann' });
    z = tu(z, { typ: 'gelost' }, { typ: 'erklaervideo' });
    expect(z.erklaervideo).toEqual({ runde: 0, nr: 1 });
    z = tu(z, { typ: 'erklaervideo' });
    expect(z.erklaervideo).toEqual({ runde: 0, nr: 2 });
    expect(oeffentlicheSicht(z).erklaervideo).toEqual({ runde: 0, nr: 2 });
    // Das Video hält nichts an: Alle bereit, und die Runde startet.
    z = tu(z, ...spieler.map((s): PartieAktion => ({ typ: 'bereit', spieler: s.id })));
    expect(z.phase).toBe('spiel');
    expect(reducePartie(z, { typ: 'erklaervideo' })).toEqual({ ok: false, grund: 'falsche-phase' });
  });

  it('darf nur die Spielleitung starten, und nur in der Lobby', () => {
    expect(darfSenden({ typ: 'erklaervideo' }, 's1', 's1')).toBe(true);
    expect(darfSenden({ typ: 'erklaervideo' }, 's2', 's1')).toBe(false);
    expect(reducePartie(partie('einHandy'), { typ: 'erklaervideo' })).toEqual({
      ok: false,
      grund: 'nur-lobby',
    });
  });
});
