import i18n from '@/i18n';

import { neuePartie, type PartieZustand } from '@/engine/partie';
import { testInhalte } from '@/engine/simulation';
import { ok } from '@/engine/testhilfen';
import { jokerAnsage } from './Joker';

function partie(phase: PartieZustand['phase']): PartieZustand {
  const z = ok(
    neuePartie({
      modus: 'lobby',
      laenge: 'kurz',
      spieler: ['Emil', 'Mia', 'Ben'].map((name, i) => ({ id: `s${i}`, name, avatar: null })),
      seed: 3,
      inhalte: testInhalte(),
    }),
  );
  return { ...z, phase };
}

describe('Ansage der Joker (DECISIONS.md „Joker: Taschendieb statt Ergebnis klauen“)', () => {
  const t = i18n.t.bind(i18n);

  it('verrät den Gegner nicht, solange er im öffentlichen Stand der Lobby fehlt (Lobby-Test 23.12.)', () => {
    // So kommt der Einsatz vor dem Zwischenstand bei den Mitspielern an: ohne Ziel, ohne Beute.
    const z = partie('spielkarte');
    expect(jokerAnsage(t, z, { typ: 'taschendieb', spieler: 's0' })).toBe(
      'Emil ist als Taschendieb unterwegs!',
    );
    expect(jokerAnsage(t, z, { typ: 'zeitHalbieren', spieler: 's0' })).toBe(
      'Emil halbiert jemandem die Zeit!',
    );
  });

  it('nennt im Zwischenstand Gegner und Beute', () => {
    const z = partie('zwischenstand');
    expect(jokerAnsage(t, z, { typ: 'taschendieb', spieler: 's0', ziel: 's1', beute: 75 })).toBe(
      'Emil hat Mia 75 Chips aus der Tasche gezogen!',
    );
    expect(jokerAnsage(t, z, { typ: 'taschendieb', spieler: 's0', ziel: 's1', beute: 0 })).toBe(
      'Emil wollte Mia bestehlen, aber da war nichts zu holen.',
    );
  });

  it('sagt, wenn der Dieb oder sein Ziel ausgesetzt hat (Lobby-Test 26.12., B22)', () => {
    const z = partie('zwischenstand');
    const dieb = { typ: 'taschendieb' as const, spieler: 's0', ziel: 's1', beute: 0 };
    expect(jokerAnsage(t, z, { ...dieb, ausgefallen: 'dieb' })).toBe(
      'Emil hat ausgesetzt. Der Taschendieb geht leer aus.',
    );
    expect(jokerAnsage(t, z, { ...dieb, ausgefallen: 'ziel' })).toBe(
      'Emil wollte Mia bestehlen, aber Mia hat ausgesetzt.',
    );
    // Ganz entfernt: Der Name ist weg, also steht keiner da.
    expect(jokerAnsage(t, z, { ...dieb, spieler: 'fort', ausgefallen: 'dieb' })).toBe(
      'Der Taschendieb ist nicht mehr dabei und geht leer aus.',
    );
    expect(jokerAnsage(t, z, { ...dieb, ziel: 'fort', ausgefallen: 'ziel' })).toBe(
      'Emil wollte jemanden bestehlen, der nicht mehr dabei ist.',
    );
  });
});
