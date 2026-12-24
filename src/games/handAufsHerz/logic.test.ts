import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { HandAufsHerzFrage } from './inhalt';
import { handAufsHerz, type HandAufsHerzAktion, schaetzChips } from './logic';

const fragen = ['f1', 'f2', 'f3'].map(
  (id) => ({ id, frage: 'Hast du schon mal …?' }) as HandAufsHerzFrage,
);
const spieler = spielerListe(4);
const start = () => handAufsHerz.start({ spieler, modus: 'einHandy' }, fragen, new Zufall(1));
const abgabe = (s: string, ja: boolean, schaetzung: number): HandAufsHerzAktion => ({
  typ: 'abgabe',
  spieler: s,
  ja,
  schaetzung,
});

describe('Ganz ehrlich (DECISIONS.md)', () => {
  it('gibt genau richtig +100 und ab 6 Spielern um eins daneben +50', () => {
    expect([2, 1, 3, 0, 4].map((s) => schaetzChips(s, 2, 6))).toEqual([100, 50, 50, 0, 0]);
    expect([2, 1, 3, 0, 4].map((s) => schaetzChips(s, 2, 12))).toEqual([100, 50, 50, 0, 0]);
  });

  it('gibt bei 4 und 5 Spielern für um eins daneben nichts (DECISIONS.md „Chip-Balance“)', () => {
    expect([2, 1, 3, 0, 4].map((s) => schaetzChips(s, 2, 4))).toEqual([100, 0, 0, 0, 0]);
    expect([2, 1, 3, 0, 4].map((s) => schaetzChips(s, 2, 5))).toEqual([100, 0, 0, 0, 0]);
  });

  it('zählt die Ja-Stimmen und wertet nur die Schätzung, ohne Wette', () => {
    const { zustand, chips } = spieleRunde(handAufsHerz, start(), spieler, [
      abgabe('s1', true, 2),
      abgabe('s2', true, 3),
      abgabe('s3', false, 2),
      abgabe('s4', false, 0),
    ]);
    expect(zustand.ergebnisse[0]).toMatchObject({ jaAnzahl: 2, antworten: 4 });
    expect(zustand.ergebnisse[0]?.beste.sort()).toEqual(['s1', 's3']);
    // s2 liegt um eins daneben (bei 4 Spielern nichts), s4 um zwei.
    expect(chips).toEqual({ s1: 100, s3: 100 });
  });

  it('lehnt Schätzungen außerhalb von 0 bis Spielerzahl ab', () => {
    const k = { spieler, chips: { s1: 1000 } };
    for (const schaetzung of [5, -1, 1.5]) {
      expect(handAufsHerz.reduce(start(), abgabe('s1', true, schaetzung), k)).toEqual({
        ok: false,
        grund: 'schaetzung-ungueltig',
      });
    }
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

  it('gibt erst ab 3 Antworten Chips (Lars 24.12.2026)', () => {
    const zwei = spieleRunde(handAufsHerz, start(), spieler, [
      abgabe('s1', true, 2),
      { typ: 'zeitAbgelaufen', spieler: 's2' },
      abgabe('s3', true, 2),
      { typ: 'zeitAbgelaufen', spieler: 's4' },
    ]);
    expect(zwei.chips ?? {}).toEqual({});
    const drei = spieleRunde(handAufsHerz, start(), spieler, [
      abgabe('s1', true, 2),
      abgabe('s2', false, 2),
      abgabe('s3', true, 1),
      { typ: 'zeitAbgelaufen', spieler: 's4' },
    ]);
    expect(drei.chips).toEqual({ s1: 100, s2: 100 });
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

  it('löst auf, sobald der letzte Offene die Runde verlässt', () => {
    const z = spieleRunde(handAufsHerz, start(), spieler, [
      abgabe('s1', true, 1),
      abgabe('s2', true, 2),
      abgabe('s3', false, 2),
    ]).zustand;
    const ohne = handAufsHerz.spielerEntfernt(z, 's4', { spieler, chips: {} });
    expect(ohne.zustand.schritt).toBe('aufloesung');
    // Ja: s1, s2.
    expect(ohne.chips).toEqual({ s2: 100, s3: 100 });
  });

  it('braucht mindestens 4 Spieler und spielt alle Fragen', () => {
    expect(handAufsHerz.minSpieler).toBe(4);
    const eine = [...spieler.map((s) => abgabe(s.id, true, 4)), { typ: 'weiter' as const }];
    const { zustand } = spieleRunde(handAufsHerz, start(), spieler, [...eine, ...eine, ...eine]);
    expect(handAufsHerz.fertig(zustand)).toBe(true);
  });
});
