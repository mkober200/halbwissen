import { leseEinstellungen } from '../einstellungen/schema';
import type { SpielId } from '../engine/typen';
import { SPIEL_IDS } from '../games';
import {
  aktiveSpiele,
  moeglicheSpiele,
  passendeLaenge,
  schalteSpiel,
  schalteSpiele,
  zuWenigSpieler,
} from './hausregeln';

const DREI: SpielId[] = ['schaetzWette', 'werVonUns', 'innereUhr'];

describe('Hausregeln (SPEC 15.2)', () => {
  it('sind ohne gespeicherte Werte: Joker an, kein Spiel abgewählt', () => {
    const e = leseEinstellungen({});
    expect(e.joker).toBe(true);
    expect(e.abgewaehlteSpiele).toEqual([]);
  });

  it('fallen bei kaputten Werten auf den Standard zurück', () => {
    const e = leseEinstellungen({ joker: 'ja', abgewaehlteSpiele: 5 });
    expect(e.joker).toBe(true);
    expect(e.abgewaehlteSpiele).toEqual([]);
  });

  it('lassen abgewählte Spiele weg und behalten die Reihenfolge', () => {
    expect(aktiveSpiele(DREI, ['werVonUns'])).toEqual(['schaetzWette', 'innereUhr']);
    // Unbekannte (z. B. entfernte) Spiele in der Liste stören nicht.
    expect(aktiveSpiele(DREI, ['gibtsNicht'])).toEqual(DREI);
  });

  it('nehmen neue Spiele von selbst mit, weil nur Abgewähltes gespeichert ist', () => {
    expect(aktiveSpiele(SPIEL_IDS, ['werVonUns'])).toHaveLength(SPIEL_IDS.length - 1);
  });

  it('schalten ein Spiel aus und wieder an', () => {
    const aus = schalteSpiel(DREI, [], 'innereUhr', false);
    expect(aus).toEqual(['innereUhr']);
    expect(schalteSpiel(DREI, aus!, 'innereUhr', true)).toEqual([]);
  });

  it('lassen das letzte Spiel nicht abwählen', () => {
    expect(schalteSpiel(DREI, ['schaetzWette', 'werVonUns'], 'innereUhr', false)).toBeNull();
  });

  it('schalten eine ganze Säule, aber nie alle Spiele aus', () => {
    expect(schalteSpiele(DREI, [], ['schaetzWette', 'werVonUns'], false)).toEqual([
      'schaetzWette',
      'werVonUns',
    ]);
    expect(schalteSpiele(DREI, ['innereUhr'], ['schaetzWette', 'werVonUns'], false)).toBeNull();
    expect(schalteSpiele(DREI, ['schaetzWette', 'innereUhr'], ['schaetzWette'], true)).toEqual([
      'innereUhr',
    ]);
  });

  it('zählen nur Spiele, deren Mindestspielerzahl erfüllt ist', () => {
    // „Wer von uns …?“ gibt es erst ab 4 Spielern (DECISIONS.md).
    expect(moeglicheSpiele(DREI, 3)).toBe(2);
    expect(moeglicheSpiele(DREI, 4)).toBe(3);
  });

  it('wählen die kürzeste Länge, bei der alle ausgewählten Spiele drankommen', () => {
    // Kurz 5, Normal 9, Lang 14 Spiele (jeweils plus Finale), Rundenzahlen bleiben.
    expect(passendeLaenge(1)).toBe('kurz');
    expect(passendeLaenge(5)).toBe('kurz');
    expect(passendeLaenge(6)).toBe('normal');
    expect(passendeLaenge(9)).toBe('normal');
    expect(passendeLaenge(10)).toBe('lang');
    expect(passendeLaenge(12)).toBe('lang');
    expect(passendeLaenge(26)).toBe('lang');
  });

  it('nennen die ausgewählten Spiele, die für zu wenige Spieler nicht gehen', () => {
    expect(zuWenigSpieler(DREI, 3)).toEqual(['werVonUns']);
    expect(zuWenigSpieler(DREI, 4)).toEqual([]);
  });
});
