/**
 * Lobby: „Ich bin bereit“ vor jeder Runde (DECISIONS.md „Lobby: Ich bin bereit vor jeder Runde“).
 */
import {
  neuePartie,
  nochNichtBereit,
  type PartieAktion,
  type PartieZustand,
  reducePartie,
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

function partie(modus: Modus = 'lobby'): PartieZustand {
  const neu = ok(
    neuePartie({
      modus,
      laenge: 'kurz',
      spieler,
      seed: 5,
      inhalte: testInhalte(),
      nurSpiele: ['schaetzWette'],
      joker: false,
    }),
  );
  // In der Lobby läuft erst die Walze; der Host schaltet zur Spielkarte.
  return modus === 'lobby' ? ok(reducePartie(neu, { typ: 'gelost' })) : neu;
}

const tu = (z: PartieZustand, ...aktionen: PartieAktion[]) =>
  aktionen.reduce((s, a) => ok(reducePartie(s, a)), z);
const bereit = (id: string): PartieAktion => ({ typ: 'bereit', spieler: id });

describe('Lobby: Ich bin bereit', () => {
  it('startet die Runde erst, wenn alle bereit sind', () => {
    let z = partie();
    expect(nochNichtBereit(z)).toEqual(['s1', 's2', 's3', 's4']);
    z = tu(z, bereit('s1'), bereit('s2'), bereit('s3'));
    expect(z.phase).toBe('spielkarte');
    expect(z.bereit).toEqual(['s1', 's2', 's3']);
    expect(nochNichtBereit(z)).toEqual(['s4']);
    z = tu(z, bereit('s4'));
    expect(z.phase).toBe('spiel');
    expect(z.bereit).toEqual([]);
  });

  it('zählt doppeltes Tippen nur einmal', () => {
    const z = tu(partie(), bereit('s1'), bereit('s1'));
    expect(z.bereit).toEqual(['s1']);
  });

  it('beginnt in der nächsten Runde wieder bei null', () => {
    const z = tu(partie(), ...spieler.map((s) => bereit(s.id)));
    // Abkürzung: direkt in den Zwischenstand nach der Runde.
    const zwischen: PartieZustand = { ...z, phase: 'zwischenstand', runde: null, bereit: ['s1'] };
    const naechste = tu(zwischen, { typ: 'weiter' });
    expect(naechste.phase).toBe('spielkarte');
    expect(naechste.bereit).toEqual([]);
  });

  it('lässt den Host trotzdem starten', () => {
    const z = tu(partie(), bereit('s1'), { typ: 'losGehts' });
    expect(z.phase).toBe('spiel');
  });

  it('startet, wenn der Letzte, der fehlt, entfernt wird', () => {
    const z = tu(partie(), bereit('s1'), bereit('s2'), bereit('s3'), {
      typ: 'spielerEntfernen',
      spieler: 's4',
    });
    expect(z.phase).toBe('spiel');
    expect(z.spieler.map((s) => s.id)).toEqual(['s1', 's2', 's3']);
  });

  it('wartet in der Pause und startet beim Fortsetzen', () => {
    let z = tu(partie(), { typ: 'pause' }, ...spieler.map((s) => bereit(s.id)));
    expect(z.phase).toBe('spielkarte');
    z = tu(z, { typ: 'fortsetzen' });
    expect(z.phase).toBe('spiel');
  });

  it('gibt es nur in der Lobby, nur auf der Spielkarte und nur für Spieler', () => {
    expect(reducePartie(partie('einHandy'), bereit('s1')).ok).toBe(false);
    expect(reducePartie(partie(), bereit('x9')).ok).toBe(false);
    const imSpiel = tu(partie(), { typ: 'losGehts' });
    expect(reducePartie(imSpiel, bereit('s1')).ok).toBe(false);
  });

  it('darf jedes Handy nur für sich selbst senden', () => {
    expect(darfSenden(bereit('s2'), 's2', 's1')).toBe(true);
    expect(darfSenden(bereit('s2'), 's3', 's1')).toBe(false);
    expect(darfSenden(bereit('s2'), 's1', 's1')).toBe(false);
  });

  it('ist für alle sichtbar', () => {
    const z = tu(partie(), bereit('s2'));
    expect(oeffentlicheSicht(z).bereit).toEqual(['s2']);
  });
});
