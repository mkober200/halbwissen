import { FINALE } from '../../engine/scoring';
import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import {
  betragProFrage,
  finale,
  type FinaleAktion,
  type FinaleEigenes,
  finaleAenderung,
  type FinaleInhalt,
  type FinaleStufe,
  schnellEinsatz,
  teilschritt,
} from './logic';

/** Je Stufe vier Fragen, richtig ist immer C (2). */
const inhalte: FinaleInhalt[] = ([1, 2, 3] as const).flatMap((stufe) =>
  [0, 1, 2, 3].map((i) => ({
    id: `f${stufe}-${i}`,
    thema: `Thema ${stufe}`,
    frage: `Frage ${stufe}-${i}?`,
    optionen: ['A', 'B', 'C', 'D'] as [string, string, string, string],
    richtig: 2,
    erklaerung: 'Weil es so ist.',
    finaleStufe: stufe,
  })),
);
const spieler = spielerListe(3).map((s, i) => ({ ...s, chips: [300, 1000, 600][i] as number }));
const start = (fragen = inhalte) =>
  finale.start({ spieler, modus: 'einHandy' }, fragen, new Zufall(1));
const setze = (s: string, betrag: number, stufe: FinaleStufe = 2): FinaleAktion => ({
  typ: 'einsatz',
  spieler: s,
  betrag,
  stufe,
});
const antworte = (s: string, option: number): FinaleAktion => ({
  typ: 'antwort',
  spieler: s,
  option,
});
/** Drei Antworten: so viele richtig (C) wie angegeben, der Rest falsch (A). */
const drei = (s: string, richtig: number): FinaleAktion[] =>
  [0, 1, 2].map((i) => antworte(s, i < richtig ? 2 : 0));

describe('Finale: Einsatz, Schwierigkeit, drei Fragen', () => {
  it('rechnet pro Frage 20/40/60 % des Einsatzes, auf 5 abgerundet', () => {
    expect(FINALE.prozent).toEqual({ 1: 20, 2: 40, 3: 60 });
    expect(betragProFrage(500, 1)).toBe(100);
    expect(betragProFrage(500, 2)).toBe(200);
    expect(betragProFrage(500, 3)).toBe(300);
    expect(betragProFrage(333, 1)).toBe(65); // 66,6 → 65
    expect(betragProFrage(0, 3)).toBe(0);
  });

  it('richtig bringt, falsch kostet, vom Einsatz gerechnet; Verlust höchstens der Einsatz', () => {
    expect(finaleAenderung(1000, 1, 3)).toBe(600); // ×1,6
    expect(finaleAenderung(1000, 2, 3)).toBe(1200); // ×2,2
    expect(finaleAenderung(1000, 3, 3)).toBe(1800); // ×2,8
    expect(finaleAenderung(1000, 3, 2)).toBe(600);
    expect(finaleAenderung(1000, 2, 1)).toBe(-400);
    expect(finaleAenderung(1000, 1, 0)).toBe(-600);
    expect(finaleAenderung(1000, 2, 0)).toBe(-1000); // −120 % wird −100 %
    expect(finaleAenderung(1000, 3, 0)).toBe(-1000); // −180 % wird −100 %
  });

  it('erst Einsatz und Stufe, dann drei eigene Fragen der Stufe; die Frage erst nach der Wahl', () => {
    const z = start();
    expect(z.schritt).toBe('eingabe');
    expect(teilschritt(z, 's1')).toBe('einsatz');
    expect(finale.privat(z, 's1')).toMatchObject({ frage: null });
    const nach = spieleRunde(finale, z, spieler, [setze('s1', 100, 3)]).zustand;
    expect(teilschritt(nach, 's1')).toBe('antwort');
    expect(nach.zugeteilt.s1!.map((f) => f.id)).toEqual(['f3-0', 'f3-1', 'f3-2']);
    expect(finale.privat(nach, 's1')).toMatchObject({ nummer: 0, frage: { frage: 'Frage 3-0?' } });
    const zweite = spieleRunde(finale, nach, spieler, [antworte('s1', 1)]).zustand;
    expect(finale.privat(zweite, 's1')).toMatchObject({
      nummer: 1,
      frage: { frage: 'Frage 3-1?' },
    });
    expect(finale.zug!(zweite, 's1')).toMatchObject({ name: 'frage-1' });
  });

  it('jeder bekommt eigene Fragen; ist die Stufe aufgebraucht, kommen ihre Fragen wieder', () => {
    const z = spieleRunde(finale, start(), spieler, [
      setze('s1', 0, 1),
      ...drei('s1', 0),
      setze('s2', 0, 1),
    ]).zustand;
    expect(z.zugeteilt.s1!.map((f) => f.id)).toEqual(['f1-0', 'f1-1', 'f1-2']);
    // Nur vier Leicht-Fragen: Die nächsten drei beginnen wieder vorn, nie eine andere Stufe.
    expect(z.zugeteilt.s2!.map((f) => f.id)).toEqual(['f1-3', 'f1-0', 'f1-1']);
  });

  it('wertet nach dem letzten Spieler und deckt vom Letzten zum Ersten auf', () => {
    const { zustand, chips } = spieleRunde(finale, start(), spieler, [
      setze('s1', 300, 3),
      ...drei('s1', 3),
      setze('s2', 500, 2),
      ...drei('s2', 1),
      setze('s3', 0, 1),
      ...drei('s3', 3),
    ]);
    expect(chips).toEqual({ s1: 540, s2: -200 });
    expect(zustand.aufdeckung.map((a) => a.spieler)).toEqual(['s1', 's3', 's2']);
    expect(zustand.aufdeckung[0]).toMatchObject({ stufe: 3, einsatz: 300, richtig: 3 });
    expect((finale.privat(zustand, 's2') as FinaleEigenes).loesungen).toHaveLength(3);
    expect((finale.privat(zustand, 's2') as FinaleEigenes).loesungen[1]).toMatchObject({
      gewaehlt: 0,
      richtig: 2,
    });
  });

  it('ohne Wahl gilt Einsatz 0 mit Mittel; keine Antwort zählt wie falsch', () => {
    const { chips, zustand } = spieleRunde(finale, start(), spieler, [
      setze('s1', 300, 1),
      antworte('s1', 2),
      { typ: 'zeitAbgelaufen', spieler: 's1' },
      { typ: 'zeitAbgelaufen', spieler: 's1' },
      { typ: 'zeitAbgelaufen', spieler: 's2' },
      ...drei('s2', 3),
      setze('s3', 600, 1),
      ...drei('s3', 3),
    ]);
    // s1: 1 richtig, 2 ohne Antwort: 60 × (1 − 2) = −60.
    expect(chips).toEqual({ s1: -60, s3: 360 });
    expect(zustand.aufdeckung.find((a) => a.spieler === 's2')).toMatchObject({
      einsatz: 0,
      stufe: 2,
      aenderung: 0,
    });
  });

  it('erlaubt 0 bis zum ganzen Chipstand und nur die drei Stufen', () => {
    const z = start();
    const k = { spieler, chips: { s1: 300, s2: 1000, s3: 600 } };
    expect(finale.reduce(z, setze('s1', 301), k)).toEqual({
      ok: false,
      grund: 'einsatz-ungueltig',
    });
    expect(finale.reduce(z, setze('s1', -1), k).ok).toBe(false);
    expect(finale.reduce(z, setze('s1', 300, 4 as FinaleStufe), k).ok).toBe(false);
    expect(finale.reduce(z, setze('s1', 300), k).ok).toBe(true);
  });

  it('hält Einsätze, Stufen, Fragen und Antworten bis zum Aufdecken geheim', () => {
    const z = spieleRunde(finale, start(), spieler, [
      setze('s1', 123, 3),
      antworte('s1', 3),
    ]).zustand;
    const sichtbar = JSON.stringify(finale.oeffentlich(z));
    expect(sichtbar).not.toContain('123');
    expect(sichtbar).not.toContain('Frage');
    for (const schluessel of finale.geheimeSchluessel)
      expect(sichtbar).not.toContain(`"${schluessel}"`);
  });

  it('nur die zugeteilten Fragen gelten als gesehen', () => {
    const z = spieleRunde(finale, start(), spieler, [setze('s1', 0, 2)]).zustand;
    expect(finale.gezeigt!(z)).toEqual(['f2-0', 'f2-1', 'f2-2']);
  });

  it('ohne Fragen ist das Finale gleich fertig', () => {
    expect(start([]).schritt).toBe('fertig');
  });

  it('rechnet die Knöpfe „Nichts“, „Hälfte“, „Alles“', () => {
    expect(schnellEinsatz('nichts', 999)).toBe(0);
    expect(schnellEinsatz('haelfte', 999)).toBe(499);
    expect(schnellEinsatz('alles', 999)).toBe(999);
  });
});
