import type { BasisAktion } from '../../engine/minispiel';
import { CHIPTURM } from '../../engine/scoring';
import { kontext, ok, spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import {
  chipFaellt,
  istGewachsen,
  chipturm,
  type ChipturmAktion,
  type ChipturmZustand,
  neuerTurm,
  platzierung,
} from './logic';

const spieler = spielerListe(3);
type Aktion = ChipturmAktion | BasisAktion;
const start = (): ChipturmZustand =>
  chipturm.start({ spieler, modus: 'einHandy' }, [], new Zufall(1));

const keineWetten: Aktion[] = spieler.map((s) => ({
  typ: 'wette',
  spieler: s.id,
  auf: null,
  einsatz: 0,
}));
/** Ein Zug: so viele Chips genau getroffen, dann ist die Zeit um. */
const baue = (id: string, chips: number): Aktion[] => [
  ...Array.from({ length: chips }, (): Aktion => ({ typ: 'chip', spieler: id, versatz: 0 })),
  { typ: 'fertig', spieler: id },
];

describe('Chipturm (DECISIONS.md)', () => {
  it('macht den Turm um den Überstand schmaler und verschiebt seine Mitte', () => {
    let turm = neuerTurm();
    turm = chipFaellt(turm, 20);
    expect(turm).toMatchObject({ hoehe: 1, breite: 80, mitte: 10, fertig: false });
    turm = chipFaellt(turm, -30);
    expect(turm).toEqual({
      hoehe: 2,
      breite: 50,
      mitte: -5,
      stapel: [
        { breite: 80, mitte: 10 },
        { breite: 50, mitte: -5 },
      ],
      fertig: false,
      serie: 0,
    });
  });

  it('macht den Chip nach 3× „Perfekt!“ in Folge 10 breiter, höchstens bis zur Startbreite', () => {
    let turm = chipFaellt(neuerTurm(), 40); // Breite 60, der erste Chip zählt nicht.
    turm = chipFaellt(turm, 0);
    turm = chipFaellt(turm, 1);
    expect(turm).toMatchObject({ breite: 60, serie: 2 });
    const vorher = turm;
    turm = chipFaellt(turm, -2);
    expect(turm).toMatchObject({ breite: 70, serie: 0 });
    expect(istGewachsen(vorher, turm)).toBe(true);
    // Ein ungenauer Chip setzt die Folge zurück.
    turm = chipFaellt(chipFaellt(turm, 0), 10);
    expect(turm.serie).toBe(0);
    // Nie breiter als am Anfang.
    let breit = chipFaellt(neuerTurm(), 0);
    for (let i = 0; i < 6; i += 1) breit = chipFaellt(breit, 0);
    expect(breit.breite).toBe(CHIPTURM.startBreite);
  });

  it('beendet den Zug, wenn ein schmaler Chip (2,1) um 2,5 danebenliegt, statt „Perfekt“ zu zählen', () => {
    const schmal = { ...neuerTurm(), hoehe: 5, breite: 2.1, mitte: 0 };
    const nachher = chipFaellt(schmal, 2.5);
    expect(nachher.fertig).toBe(true);
    expect(nachher.hoehe).toBe(5);
    // Knapp auf dem Turm zählt er weiter als genau getroffen.
    expect(chipFaellt(schmal, 2)).toMatchObject({ fertig: false, hoehe: 6, breite: 2.1 });
    // Genau auf der Kante ist daneben.
    expect(chipFaellt(schmal, -2.1).fertig).toBe(true);
  });

  it('lässt bei genauem Treffen nichts abfallen', () => {
    const turm = chipFaellt(neuerTurm(), CHIPTURM.genau);
    expect(turm).toMatchObject({ hoehe: 1, breite: CHIPTURM.startBreite, mitte: 0, fertig: false });
  });

  it('beendet den Zug, wenn der Chip ganz daneben fällt', () => {
    const turm = chipFaellt({ ...neuerTurm(), hoehe: 4, breite: 30 }, 30);
    expect(turm).toMatchObject({ hoehe: 4, fertig: true });
  });

  it('hört bei der Höchsthöhe auf', () => {
    const turm = chipFaellt({ ...neuerTurm(), hoehe: CHIPTURM.hoeheMax - 1 }, 0);
    expect(turm).toMatchObject({ hoehe: CHIPTURM.hoeheMax, fertig: true });
  });

  it('wettet erst geheim, dann baut einer nach dem anderen', () => {
    let z = start();
    expect(chipturm.schritt(z)).toMatchObject({ name: 'wetten', geheim: true, timerMs: 40_000 });
    z = spieleRunde(chipturm, z, spieler, keineWetten).zustand;
    expect(chipturm.schritt(z)).toMatchObject({
      name: 'bauen',
      offen: ['s1', 's2', 's3'],
      geheim: false,
      // Kein Timer mehr: Der Zug endet mit dem ersten Chip daneben.
      timerMs: null,
    });
    expect(chipturm.zeitHalbieren).not.toBe(true);
    z = spieleRunde(chipturm, z, spieler, baue('s1', 2)).zustand;
    expect(chipturm.schritt(z).offen).toEqual(['s2', 's3']);
  });

  it('3 Spieler: Chips nach Platz (+150, +75) und zahlt die Wetten doppelt oder nichts', () => {
    const { zustand, chips } = spieleRunde(chipturm, start(), spieler, [
      { typ: 'wette', spieler: 's1', auf: 's2', einsatz: 100 },
      { typ: 'wette', spieler: 's2', auf: 's1', einsatz: 50 },
      { typ: 'zeitAbgelaufen', spieler: 's3' },
      ...baue('s1', 3),
      ...baue('s2', 7),
      ...baue('s3', 5),
    ]);
    expect(zustand.ergebnis).toMatchObject({ erste: ['s2'], zweite: ['s3'] });
    // Plätze: s2 +150, s3 +75, s1 nichts. Wetten: s1 +100, s2 −50.
    expect(chips).toEqual({ s1: 100, s2: 150 - 50, s3: 75 });
  });

  it('gibt bei Gleichstand allen den vollen Bonus', () => {
    expect(platzierung({ a: 5, b: 5, c: 3, d: 3, e: 0 })).toEqual({
      erste: ['a', 'b'],
      zweite: ['c', 'd'],
    });
    expect(platzierung({ a: 0, b: 0 })).toEqual({ erste: [], zweite: [] });
  });

  it('gibt keinen Bonus, wenn niemand einen Chip gestapelt hat', () => {
    const { zustand, chips } = spieleRunde(chipturm, start(), spieler, [
      ...keineWetten,
      ...baue('s1', 0),
      ...baue('s2', 0),
      ...baue('s3', 0),
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(chips).toEqual({});
  });

  it('lehnt ungültige Eingaben ab', () => {
    const k = kontext(spieler);
    const z = start();
    expect(chipturm.reduce(z, { typ: 'chip', spieler: 's1', versatz: 0 }, k).ok).toBe(false);
    expect(chipturm.reduce(z, { typ: 'wette', spieler: 's1', auf: 's2', einsatz: 301 }, k).ok).toBe(
      false,
    );
    const bauen = spieleRunde(chipturm, z, spieler, keineWetten).zustand;
    expect(chipturm.reduce(bauen, { typ: 'chip', spieler: 's1', versatz: NaN }, k).ok).toBe(false);
    expect(chipturm.reduce(bauen, { typ: 'weiter' }, k).ok).toBe(false);
  });

  it('lässt Wetten auf einen entfernten Spieler ohne Verlust verfallen', () => {
    let z = spieleRunde(chipturm, start(), spieler, [
      { typ: 'wette', spieler: 's1', auf: 's3', einsatz: 100 },
      { typ: 'wette', spieler: 's2', auf: 's3', einsatz: 100 },
    ]).zustand;
    z = chipturm.spielerEntfernt(z, 's3', kontext(spieler)).zustand;
    expect(z.schritt).toBe('bauen');
    const ende = ok(
      chipturm.reduce(z, { typ: 'chip', spieler: 's1', versatz: 0 }, kontext(spieler)),
    );
    const { chips } = spieleRunde(chipturm, ende.zustand, spieler, [
      { typ: 'fertig', spieler: 's1' },
      ...baue('s2', 0),
    ]);
    expect(chips).toEqual({ s1: 150 });
  });

  it('zeigt die Wetten erst in der Auflösung', () => {
    let z = spieleRunde(chipturm, start(), spieler, [
      { typ: 'wette', spieler: 's1', auf: 's2', einsatz: 120 },
    ]).zustand;
    expect(JSON.stringify(chipturm.oeffentlich(z))).not.toContain('120');
    expect(chipturm.privat(z, 's1')).toEqual({ eigeneWette: { auf: 's2', einsatz: 120 } });
    z = spieleRunde(chipturm, z, spieler, [
      { typ: 'zeitAbgelaufen', spieler: 's2' },
      { typ: 'zeitAbgelaufen', spieler: 's3' },
      ...baue('s1', 1),
      ...baue('s2', 2),
      ...baue('s3', 0),
    ]).zustand;
    expect(chipturm.oeffentlich(z)).toMatchObject({
      ergebnis: { gesetzt: { s1: { auf: 's2', einsatz: 120 } } },
    });
  });
});
