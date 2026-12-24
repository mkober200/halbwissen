import { leseEinstellungen } from '../einstellungen/schema';
import type { SpielId } from '../engine/typen';
import { SPIEL_IDS } from '../games';
import {
  aktiveSpiele,
  eigeneRunden,
  mitFinale,
  moeglicheSpiele,
  passendeLaenge,
  rundenDerLaenge,
  schalteSpiel,
  schalteSpiele,
  zuWenigSpieler,
} from './hausregeln';

const DREI: SpielId[] = ['schaetzWette', 'werVonUns', 'innereUhr'];
const SECHS: SpielId[] = [
  'schaetzWette',
  'werVonUns',
  'fachgebiet',
  'glaubstDuMir',
  'innereUhr',
  'chipturm',
];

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
    expect(aktiveSpiele(DREI, ['werVonUns'], false)).toEqual(['schaetzWette', 'innereUhr']);
    // Unbekannte (z. B. entfernte) Spiele in der Liste stören nicht.
    expect(aktiveSpiele(DREI, ['gibtsNicht'], false)).toEqual(DREI);
  });

  it('nehmen neue Spiele von selbst mit, weil nur Abgewähltes gespeichert ist', () => {
    expect(aktiveSpiele(SPIEL_IDS, ['werVonUns'], false)).toHaveLength(SPIEL_IDS.length - 1);
  });

  it('schalten ein Spiel aus und wieder an', () => {
    const aus = schalteSpiel(SECHS, [], 'innereUhr', false, false);
    expect(aus).toEqual(['innereUhr']);
    expect(schalteSpiel(SECHS, aus as string[], 'innereUhr', true, false)).toEqual([]);
  });

  it('lassen immer 4 Spiele an, die schon zu dritt gehen (Wunsch des Nutzers 22.12.2026)', () => {
    // Fünf der sechs gehen zu dritt; „Wer von uns …?“ erst ab 4 Spielern.
    const eins = schalteSpiel(SECHS, [], 'innereUhr', false, false) as string[];
    expect(schalteSpiel(SECHS, eins, 'chipturm', false, false)).toBe('mindestens');
    // „Wer von uns …?“ zählt nicht mit und darf jederzeit aus.
    expect(schalteSpiel(SECHS, eins, 'werVonUns', false, false)).toEqual([
      'innereUhr',
      'werVonUns',
    ]);
  });

  it('schalten eine ganze Säule, aber nie unter 4 Spiele', () => {
    expect(schalteSpiele(SECHS, [], ['werVonUns', 'innereUhr'], false, false)).toEqual([
      'werVonUns',
      'innereUhr',
    ]);
    expect(schalteSpiele(SECHS, [], ['innereUhr', 'chipturm'], false, false)).toBe('mindestens');
    expect(schalteSpiele(SECHS, ['werVonUns', 'innereUhr'], ['werVonUns'], true, false)).toEqual([
      'innereUhr',
    ]);
  });

  it('holen bei einer alten, zu kleinen Auswahl die ersten Spiele zurück, bis 4 zu dritt gehen', () => {
    const alt = SECHS.filter((id) => id !== 'werVonUns');
    expect(aktiveSpiele(SECHS, alt, false)).toEqual([
      'schaetzWette',
      'werVonUns',
      'fachgebiet',
      'glaubstDuMir',
      'innereUhr',
    ]);
    // Wer danach etwas anschaltet, behält die zurückgeholten Spiele.
    expect(schalteSpiel(SECHS, alt, 'chipturm', true, false)).toEqual([]);
  });

  it('zählen nur Spiele, deren Mindestspielerzahl erfüllt ist', () => {
    // „Wer von uns …?“ gibt es erst ab 4 Spielern (DECISIONS.md).
    expect(moeglicheSpiele(DREI, 3)).toBe(2);
    expect(moeglicheSpiele(DREI, 4)).toBe(3);
  });

  it('wählen die kürzeste Länge, bei der alle ausgewählten Spiele drankommen', () => {
    // Kurz 5, Normal 7, Lang 9 Spiele (jeweils plus Finale; Lars 22.12.2026: 6, 8, 10 Runden).
    expect(passendeLaenge(1)).toBe('kurz');
    expect(passendeLaenge(5)).toBe('kurz');
    expect(passendeLaenge(6)).toBe('normal');
    expect(passendeLaenge(7)).toBe('normal');
    expect(passendeLaenge(8)).toBe('lang');
    expect(passendeLaenge(12)).toBe('lang');
    expect(passendeLaenge(26)).toBe('lang');
  });

  it('erlauben ohne Vollversion höchstens 5 abgewählte Spiele (Lars 22.12.2026)', () => {
    const fuenf = SPIEL_IDS.slice(0, 5);
    const aus = schalteSpiele(SPIEL_IDS, [], fuenf, false, false);
    expect(aus).toEqual(fuenf);
    expect(schalteSpiel(SPIEL_IDS, aus as string[], SPIEL_IDS[5]!, false, false)).toBe('kostenlos');
    // Eine alte, längere Liste zählt nur mit den ersten fünf.
    expect(aktiveSpiele(SPIEL_IDS, SPIEL_IDS.slice(0, 8), false)).toHaveLength(
      SPIEL_IDS.length - 5,
    );
  });

  it('erlauben mit Vollversion beliebig viele, bis ein Spiel übrig ist', () => {
    const fastAlle = SPIEL_IDS.filter((id) => id !== 'schaetzWette');
    const aus = schalteSpiele(SPIEL_IDS, [], fastAlle, false, true);
    expect(aus).toEqual(fastAlle);
    expect(aktiveSpiele(SPIEL_IDS, aus as string[], true)).toEqual(['schaetzWette']);
    expect(schalteSpiel(SPIEL_IDS, aus as string[], 'schaetzWette', false, true)).toBe(
      'mindestens',
    );
    // Ohne Vollversion (abgelaufen, zurückgenommen) zählen wieder nur fünf.
    expect(aktiveSpiele(SPIEL_IDS, aus as string[], false)).toHaveLength(SPIEL_IDS.length - 5);
  });

  it('nutzen die eigene Rundenzahl nur mit Vollversion', () => {
    expect(eigeneRunden({ vollversion: true, rundenzahl: 12 })).toBe(12);
    expect(eigeneRunden({ vollversion: false, rundenzahl: 12 })).toBeNull();
    // Finale aus geht nur mit eigener Rundenzahl (Vollversion).
    expect(mitFinale({ vollversion: true, rundenzahl: 12, finale: false })).toBe(false);
    expect(mitFinale({ vollversion: true, rundenzahl: null, finale: false })).toBe(true);
    expect(mitFinale({ vollversion: false, rundenzahl: 12, finale: false })).toBe(true);
    expect(eigeneRunden({ vollversion: true, rundenzahl: null })).toBeNull();
  });

  it('nennen die ausgewählten Spiele, die für zu wenige Spieler nicht gehen', () => {
    expect(zuWenigSpieler(DREI, 3)).toEqual(['werVonUns']);
    expect(zuWenigSpieler(DREI, 4)).toEqual([]);
  });
});

describe('rundenDerLaenge (Warteraum und Einrichten zeigen die echte Rundenzahl)', () => {
  it('zählt je Spiel eine Runde plus Finale, wenn weniger Spiele als Runden bleiben', () => {
    expect(rundenDerLaenge('kurz', 2)).toBe(3);
    expect(rundenDerLaenge('lang', 5)).toBe(6);
  });
  it('bleibt bei genug Spielen bei 6, 8 und 10', () => {
    expect(rundenDerLaenge('kurz', 27)).toBe(6);
    expect(rundenDerLaenge('normal', 7)).toBe(8);
    expect(rundenDerLaenge('lang', 9)).toBe(10);
  });
});
