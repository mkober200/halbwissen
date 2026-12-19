import { z } from 'zod';

import { pruefeInhalte, type Inhaltsdatei } from './validate';

const gueltig = {
  id: 'sw-000001',
  spiel: 'schaetz-und-wette',
  kategorie: 'Natur & Tiere',
  schwierigkeit: 2,
  altersstufe: 'familie',
  sprache: 'de',
  tags: [],
  quelle: 'Statistisches Bundesamt',
  stand: 2024,
  version: 1,
};

function datei(daten: unknown, spiel = 'schaetz-und-wette'): Inhaltsdatei {
  return { pfad: `${spiel}/test.json`, spiel, daten };
}

describe('Inhaltsprüfung (SPEC 17.8–17.10)', () => {
  it('akzeptiert einen gültigen Eintrag und zählt ihn pro Minispiel', () => {
    const ergebnis = pruefeInhalte([datei([gueltig])]);
    expect(ergebnis.fehler).toEqual([]);
    expect(ergebnis.anzahlProSpiel).toEqual({ 'schaetz-und-wette': 1 });
  });

  it('ist ohne Inhalte gültig', () => {
    expect(pruefeInhalte([])).toEqual({ anzahlProSpiel: {}, fehler: [] });
  });

  it('meldet fehlende Pflichtfelder', () => {
    const { version: _weg, ...ohneVersion } = gueltig;
    const { fehler } = pruefeInhalte([datei([ohneVersion])]);
    expect(fehler).toHaveLength(1);
    expect(fehler[0]).toContain('version');
  });

  it('meldet eine Schwierigkeit außerhalb von 1–3', () => {
    const { fehler } = pruefeInhalte([datei([{ ...gueltig, schwierigkeit: 4 }])]);
    expect(fehler.some((meldung) => meldung.includes('schwierigkeit'))).toBe(true);
  });

  it('meldet unbekannte Kategorien und Altersstufen', () => {
    const { fehler } = pruefeInhalte([
      datei([{ ...gueltig, kategorie: 'Politik', altersstufe: 'ab16' }]),
    ]);
    expect(fehler.some((meldung) => meldung.includes('kategorie'))).toBe(true);
    expect(fehler.some((meldung) => meldung.includes('altersstufe'))).toBe(true);
  });

  it('meldet doppelte IDs, auch über Dateien hinweg', () => {
    const { fehler } = pruefeInhalte([datei([gueltig]), datei([{ ...gueltig }])]);
    expect(fehler).toHaveLength(1);
    expect(fehler[0]).toContain('sw-000001');
  });

  it('meldet IDs, die nicht dem Muster entsprechen', () => {
    const { fehler } = pruefeInhalte([datei([{ ...gueltig, id: '123' }])]);
    expect(fehler.some((meldung) => meldung.includes('id'))).toBe(true);
  });

  it('meldet Einträge, deren Spiel nicht zum Ordner passt', () => {
    const { fehler } = pruefeInhalte([datei([gueltig], 'innere-uhr')]);
    expect(fehler.some((meldung) => meldung.includes('passt nicht zum Ordner'))).toBe(true);
  });

  it('meldet Dateien, die kein Array sind', () => {
    const { fehler } = pruefeInhalte([datei({ eintrag: gueltig })]);
    expect(fehler[0]).toContain('JSON-Array');
  });

  it('prüft zusätzlich das Schema des Minispiels, falls vorhanden', () => {
    const spielSchemas = { 'schaetz-und-wette': z.object({ antwort: z.number() }) };
    const { fehler } = pruefeInhalte([datei([gueltig])], spielSchemas);
    expect(fehler.some((meldung) => meldung.includes('antwort'))).toBe(true);
    expect(pruefeInhalte([datei([{ ...gueltig, antwort: 42 }])], spielSchemas).fehler).toEqual([]);
  });
});
