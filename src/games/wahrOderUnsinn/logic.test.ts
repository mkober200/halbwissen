import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { TIMER_MS } from '../../engine/timer';
import { Zufall } from '../../engine/zufall';
import type { Behauptung } from './inhalt';
import {
  behauptungenAnzahl,
  urteilChips,
  wahrOderUnsinn,
  type WahrOderUnsinnAktion,
} from './logic';

const behauptungen: Behauptung[] = Array.from({ length: 12 }, (_, i) => ({
  id: `b${i + 1}`,
  behauptung: `Behauptung ${i + 1}`,
  wahr: i % 2 === 0,
  erklaerung: 'Darum.',
}));
const spieler = spielerListe(3);
const start = (modus: 'einHandy' | 'lobby' = 'einHandy') =>
  wahrOderUnsinn.start({ spieler, modus }, behauptungen, new Zufall(1));
const urteil = (s: string, wahr: boolean, sicherheit = 1): WahrOderUnsinnAktion => ({
  typ: 'urteil',
  spieler: s,
  wahr,
  sicherheit,
});

describe('Wahr oder Unsinn (SPEC 6.6)', () => {
  it('wertet richtig mit + Sicherheit × 50 und falsch mit − Sicherheit × 50', () => {
    expect(urteilChips({ wahr: true, sicherheit: 3 }, true)).toBe(150);
    expect(urteilChips({ wahr: false, sicherheit: 2 }, true)).toBe(-100);
    expect(urteilChips({ wahr: false, sicherheit: 0 }, true)).toBe(0);
    expect(urteilChips(null, true)).toBe(0);
  });

  it('verteilt im Ein-Handy-Modus reihum, 2 pro Spieler, ab 7 Spielern 1', () => {
    const z = start();
    expect(z.aufgaben.map((a) => a.spieler)).toEqual([
      ['s1'],
      ['s2'],
      ['s3'],
      ['s1'],
      ['s2'],
      ['s3'],
    ]);
    expect([3, 6, 7, 12].map((n) => behauptungenAnzahl(n, 'einHandy'))).toEqual([6, 12, 7, 12]);
    expect(behauptungenAnzahl(5, 'lobby')).toBe(8);
  });

  it('lässt in der Lobby alle jede Behauptung beantworten', () => {
    const z = start('lobby');
    expect(z.aufgaben).toHaveLength(8);
    expect(wahrOderUnsinn.schritt(z).offen).toEqual(['s1', 's2', 's3']);
  });

  it('löst nach jeder Behauptung auf und geht dann zur nächsten', () => {
    // b1 ist wahr, b2 Unsinn.
    let { zustand, chips } = spieleRunde(wahrOderUnsinn, start(), spieler, [urteil('s1', true, 3)]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(chips).toEqual({ s1: 150 });
    ({ zustand, chips } = spieleRunde(wahrOderUnsinn, zustand, spieler, [
      { typ: 'weiter' },
      urteil('s2', true, 2),
    ]));
    expect(chips).toEqual({ s2: -100 });
    expect(wahrOderUnsinn.schritt(zustand).name).toBe('aufloesung');
  });

  it('nimmt nur die Eingabe dessen, der dran ist, und Sicherheit 0 bis 3', () => {
    const z = start();
    const k = { spieler, chips: {} };
    expect(wahrOderUnsinn.reduce(z, urteil('s2', true), k)).toEqual({
      ok: false,
      grund: 'nicht-offen',
    });
    expect(wahrOderUnsinn.reduce(z, urteil('s1', true, 4), k)).toEqual({
      ok: false,
      grund: 'sicherheit-ungueltig',
    });
  });

  it('gibt ohne Eingabe keine Chips und endet nach allen Behauptungen', () => {
    const aktionen = Array.from({ length: 6 }, (_, i) => [
      { typ: 'zeitAbgelaufen' as const, spieler: `s${(i % 3) + 1}` },
      { typ: 'weiter' as const },
    ]).flat();
    const { zustand, chips } = spieleRunde(wahrOderUnsinn, start(), spieler, aktionen);
    expect(chips).toEqual({});
    expect(wahrOderUnsinn.fertig(zustand)).toBe(true);
  });

  it('lässt die Behauptungen eines entfernten Spielers wegfallen', () => {
    const z = start();
    const ohne = wahrOderUnsinn.spielerEntfernt(z, 's1', { spieler, chips: {} });
    // s1 war dran: weiter mit s2.
    expect(wahrOderUnsinn.schritt(ohne.zustand).offen).toEqual(['s2']);
    expect(ohne.zustand.aufgaben.filter((a) => a.spieler.includes('s1'))).toHaveLength(0);
  });

  it('zeigt die Lösung erst in der Auflösung und dort unter anderem Namen', () => {
    let z = start();
    expect(JSON.stringify(wahrOderUnsinn.oeffentlich(z))).not.toMatch(/"wahr"|"erklaerung"/);
    z = spieleRunde(wahrOderUnsinn, z, spieler, [urteil('s1', false)]).zustand;
    const sichtbar = JSON.stringify(wahrOderUnsinn.oeffentlich(z));
    for (const schluessel of wahrOderUnsinn.geheimeSchluessel)
      expect(sichtbar).not.toContain(`"${schluessel}"`);
    expect(wahrOderUnsinn.oeffentlich(z)).toMatchObject({ ergebnis: { stimmt: true } });
  });

  it('gibt 15 s pro Behauptung', () => {
    expect(wahrOderUnsinn.schritt(start()).timerMs).toBe(TIMER_MS.behauptung);
  });
});
