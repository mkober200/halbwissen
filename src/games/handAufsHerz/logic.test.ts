import { KEINE_WETTE, type Siegerwette } from '../../engine/siegerwette';
import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { HandAufsHerzFrage } from './inhalt';
import { handAufsHerz, type HandAufsHerzAktion, schaetzChips } from './logic';

const fragen = ['f1', 'f2', 'f3'].map(
  (id) => ({ id, frage: 'Hast du schon mal …?' }) as HandAufsHerzFrage,
);
const spieler = spielerListe(4);
const start = () => handAufsHerz.start({ spieler, modus: 'einHandy' }, fragen, new Zufall(1));
const abgabe = (
  s: string,
  ja: boolean,
  schaetzung: number,
  wette: Siegerwette = KEINE_WETTE,
): HandAufsHerzAktion => ({ typ: 'abgabe', spieler: s, ja, schaetzung, wette });

describe('Hand aufs Herz (DECISIONS.md)', () => {
  it('gibt genau richtig +150 und um eins daneben +50', () => {
    expect([2, 1, 3, 0, 4].map((s) => schaetzChips(s, 2))).toEqual([150, 50, 50, 0, 0]);
  });

  it('zählt die Ja-Stimmen und wertet Schätzung und Siegerwette', () => {
    const { zustand, chips } = spieleRunde(handAufsHerz, start(), spieler, [
      abgabe('s1', true, 2, { auf: 's2', einsatz: 100 }),
      abgabe('s2', true, 3, { auf: 's3', einsatz: 50 }),
      abgabe('s3', false, 2),
      abgabe('s4', false, 0, { auf: 's1', einsatz: 200 }),
    ]);
    expect(zustand.ergebnisse[0]).toMatchObject({ jaAnzahl: 2, antworten: 4 });
    expect(zustand.ergebnisse[0]?.beste.sort()).toEqual(['s1', 's3']);
    // s2 liegt um eins daneben (+50) und hat richtig auf s3 gesetzt (+50).
    expect(chips).toEqual({ s1: 150 - 100, s2: 50 + 50, s3: 150, s4: 200 });
  });

  it('lehnt Schätzungen über der Spielerzahl und ungültige Wetten ab', () => {
    const k = { spieler, chips: { s1: 1000 } };
    expect(handAufsHerz.reduce(start(), abgabe('s1', true, 5), k)).toEqual({
      ok: false,
      grund: 'schaetzung-ungueltig',
    });
    expect(
      handAufsHerz.reduce(start(), abgabe('s1', true, 2, { auf: null, einsatz: 50 }), k),
    ).toEqual({ ok: false, grund: 'ziel-ungueltig' });
  });

  it('zählt nur abgegebene Antworten', () => {
    const { zustand } = spieleRunde(handAufsHerz, start(), spieler, [
      abgabe('s1', true, 1),
      { typ: 'zeitAbgelaufen', spieler: 's2' },
      abgabe('s3', true, 1),
      { typ: 'zeitAbgelaufen', spieler: 's4' },
    ]);
    expect(zustand.ergebnisse[0]).toMatchObject({ jaAnzahl: 2, antworten: 2 });
  });

  it('zeigt nie, wer Ja gesagt hat', () => {
    const z = spieleRunde(handAufsHerz, start(), spieler, [
      abgabe('s1', true, 1),
      abgabe('s2', false, 1),
      abgabe('s3', true, 1),
      abgabe('s4', false, 1),
    ]).zustand;
    const sichtbar = JSON.stringify(handAufsHerz.oeffentlich(z));
    for (const schluessel of handAufsHerz.geheimeSchluessel)
      expect(sichtbar).not.toContain(`"${schluessel}"`);
    expect(handAufsHerz.oeffentlich(z)).toMatchObject({ ergebnis: { jaAnzahl: 2 } });
  });

  it('lässt Wetten auf einen entfernten Spieler ohne Verlust verfallen', () => {
    const z = spieleRunde(handAufsHerz, start(), spieler, [
      abgabe('s1', true, 1, { auf: 's4', einsatz: 100 }),
      abgabe('s2', true, 2),
      abgabe('s3', false, 2),
    ]).zustand;
    const ohne = handAufsHerz.spielerEntfernt(z, 's4', { spieler, chips: {} });
    expect(ohne.zustand.schritt).toBe('aufloesung');
    // Ja: s1, s2. Die 100 Chips von s1 auf s4 sind weder gewonnen noch verloren.
    expect(ohne.chips).toEqual({ s1: 50, s2: 150, s3: 150 });
  });

  it('braucht mindestens 4 Spieler und spielt alle Fragen', () => {
    expect(handAufsHerz.minSpieler).toBe(4);
    const eine = [...spieler.map((s) => abgabe(s.id, true, 4)), { typ: 'weiter' as const }];
    const { zustand } = spieleRunde(handAufsHerz, start(), spieler, [...eine, ...eine, ...eine]);
    expect(handAufsHerz.fertig(zustand)).toBe(true);
  });
});
