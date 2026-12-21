import { spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { FinaleFrage } from './inhalt';
import { finale, type FinaleAktion, schnellEinsatz, teilschritt } from './logic';

const frage = {
  id: 'q',
  thema: 'Geschichte',
  frage: '?',
  optionen: ['A', 'B', 'C', 'D'],
  richtig: 2,
  erklaerung: '',
  quelle: '',
} as unknown as FinaleFrage;
const spieler = spielerListe(3).map((s, i) => ({ ...s, chips: [300, 1000, 600][i] as number }));
const start = () => finale.start({ spieler, modus: 'einHandy' }, [frage], new Zufall(1));
const setze = (s: string, betrag: number): FinaleAktion => ({ typ: 'einsatz', spieler: s, betrag });
const antworte = (s: string, option: number): FinaleAktion => ({
  typ: 'antwort',
  spieler: s,
  option,
});

describe('Finale „Alles auf eine Karte“ (SPEC 7)', () => {
  it('zeigt zuerst das Thema, dann Einsatz und Antwort reihum', () => {
    const z = start();
    expect(z.schritt).toBe('thema');
    expect(finale.oeffentlich(z)).toMatchObject({ thema: 'Geschichte', frage: null });
    const eingabe = spieleRunde(finale, z, spieler, [{ typ: 'weiter' }]).zustand;
    expect(teilschritt(eingabe, 's1')).toBe('einsatz');
    const nachEinsatz = spieleRunde(finale, eingabe, spieler, [setze('s1', 100)]).zustand;
    expect(teilschritt(nachEinsatz, 's1')).toBe('antwort');
    // Die Frage sieht man erst nach dem Einsatz.
    expect(finale.privat(eingabe, 's1')).toMatchObject({ frage: null });
    expect(finale.privat(nachEinsatz, 's1')).toMatchObject({
      frage: { optionen: ['A', 'B', 'C', 'D'] },
    });
  });

  it('richtig: + Einsatz, falsch: − Einsatz; aufgedeckt vom Letzten zum Ersten', () => {
    const { zustand, chips } = spieleRunde(finale, start(), spieler, [
      { typ: 'weiter' },
      setze('s1', 300),
      antworte('s1', 2),
      setze('s2', 400),
      antworte('s2', 0),
      setze('s3', 0),
      antworte('s3', 2),
    ]);
    expect(chips).toEqual({ s1: 300, s2: -400 });
    expect(zustand.aufdeckung.map((a) => a.spieler)).toEqual(['s1', 's3', 's2']);
  });

  it('erlaubt 0 bis zum ganzen Chipstand', () => {
    const z = spieleRunde(finale, start(), spieler, [{ typ: 'weiter' }]).zustand;
    const k = { spieler, chips: { s1: 300, s2: 1000, s3: 600 } };
    expect(finale.reduce(z, setze('s1', 301), k)).toEqual({
      ok: false,
      grund: 'einsatz-ungueltig',
    });
    expect(finale.reduce(z, setze('s1', -1), k).ok).toBe(false);
    expect(finale.reduce(z, setze('s1', 300), k).ok).toBe(true);
  });

  it('ohne Einsatz gilt 0; wer gesetzt hat und nicht antwortet, verliert den Einsatz', () => {
    const { chips, zustand } = spieleRunde(finale, start(), spieler, [
      { typ: 'weiter' },
      setze('s1', 300),
      { typ: 'zeitAbgelaufen', spieler: 's1' },
      { typ: 'zeitAbgelaufen', spieler: 's2' },
      antworte('s2', 1),
      setze('s3', 600),
      antworte('s3', 2),
    ]);
    expect(chips).toEqual({ s1: -300, s3: 600 });
    expect(zustand.aufdeckung.find((a) => a.spieler === 's1')).toMatchObject({
      einsatz: 300,
      option: null,
      aenderung: -300,
    });
    expect(zustand.aufdeckung.find((a) => a.spieler === 's2')).toMatchObject({
      einsatz: 0,
      aenderung: 0,
    });
  });

  it('hält Einsätze und Antworten bis zum Aufdecken geheim', () => {
    const z = spieleRunde(finale, start(), spieler, [
      { typ: 'weiter' },
      setze('s1', 123),
      antworte('s1', 3),
    ]).zustand;
    const sichtbar = JSON.stringify(finale.oeffentlich(z));
    expect(sichtbar).not.toContain('123');
    for (const schluessel of finale.geheimeSchluessel)
      expect(sichtbar).not.toContain(`"${schluessel}"`);
  });

  it('rechnet die Knöpfe „Nichts“, „Hälfte“, „Alles“', () => {
    expect(schnellEinsatz('nichts', 999)).toBe(0);
    expect(schnellEinsatz('haelfte', 999)).toBe(499);
    expect(schnellEinsatz('alles', 999)).toBe(999);
  });
});
