import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import paket from '../../content/hoeherOderTiefer/paket-001.json';
import { hoeherOderTieferEintragSchema, richtigeSeite } from '../games/hoeherOderTiefer/inhalt';
import {
  altersstufe,
  csvZeile,
  type Datenwert,
  erzeugePaare,
  leseCsv,
  FAMILIE_VERHAELTNIS,
  MAX_VERHAELTNIS_STANDARD,
  MIN_VERHAELTNIS,
  type Reihe,
  schwierigkeit,
  vergleichswert,
  verhaeltnis,
} from './hoeherOderTieferPaare';

const DATEN = join(__dirname, '../../data/hoeherOderTiefer');
const reihen = JSON.parse(readFileSync(join(DATEN, 'reihen.json'), 'utf8')) as Reihe[];
const daten = reihen.map((reihe) => ({
  reihe,
  werte: leseCsv(readFileSync(join(DATEN, `${reihe.reihe}.csv`), 'utf8'), reihe.reihe),
}));
const eintraege = paket.map((e) => hoeherOderTieferEintragSchema.parse(e));

const wert = (id: string, w: number, bekanntheit: 1 | 2 | 3 = 1): Datenwert => ({
  id,
  name: `Ding ${id}`,
  wert: w,
  einheit: 'm',
  quelle: 'Test',
  stand: 2024,
  bekanntheit,
});
const testReihe: Reihe = {
  reihe: 'test',
  kuerzel: 'te',
  frage: 'Was ist höher?',
  richtung: 'hoeher',
  vergleich: 'wert',
  kategorie: 'Geografie',
};

describe('Datenreihen für Höher oder tiefer (SPEC 17.4)', () => {
  it('hat für jede Reihe eine CSV-Datei und keine übrige', () => {
    const dateien = readdirSync(DATEN).filter((d) => d.endsWith('.csv'));
    expect(dateien.sort()).toEqual(reihen.map((r) => `${r.reihe}.csv`).sort());
    expect(new Set(reihen.map((r) => r.kuerzel)).size).toBe(reihen.length);
  });

  it.each(daten.map((d) => [d.reihe.reihe, d] as const))(
    '%s: eindeutig und einheitlich',
    (_, d) => {
      expect(new Set(d.werte.map((w) => w.id)).size).toBe(d.werte.length);
      expect(new Set(d.werte.map((w) => w.name)).size).toBe(d.werte.length);
      expect(new Set(d.werte.map((w) => w.einheit)).size).toBe(1);
      if (d.reihe.vergleich === 'alter') expect(d.werte[0]?.einheit).toBe('Jahr');
    },
  );

  it('liest Felder in Anführungszeichen', () => {
    expect(csvZeile('001,"Groß, sehr",3')).toEqual(['001', 'Groß, sehr', '3']);
  });
});

describe('Paare für Höher oder tiefer', () => {
  it('rechnet bei Jahreszahlen mit dem Alter', () => {
    expect(vergleichswert({ vergleich: 'alter' }, { wert: 1926 })).toBe(100);
    expect(verhaeltnis(100, 110)).toBeCloseTo(1.1);
  });

  it('bestimmt Schwierigkeit und Altersstufe aus Verhältnis und Bekanntheit', () => {
    expect(schwierigkeit(2.5, 1)).toBe(1);
    expect(schwierigkeit(1.6, 1)).toBe(2);
    expect(schwierigkeit(1.2, 1)).toBe(3);
    expect(schwierigkeit(2.5, 3)).toBe(3);
    expect(altersstufe(2, 1)).toBe('familie');
    expect(altersstufe(3, 1)).toBe('familie');
    expect(altersstufe(1.3, 1)).toBe('standard');
    expect(altersstufe(1.9, 2)).toBe('standard');
    // Zu leicht: kommt gar nicht vor (DECISIONS „Höher oder tiefer: knappere Vergleiche“).
    expect(altersstufe(3.5, 1)).toBeNull();
    expect(altersstufe(2.5, 2)).toBeNull();
  });

  it('bildet nur Paare mit mindestens 10 % Unterschied und behält bestehende IDs', () => {
    const werte = [wert('001', 100), wert('002', 105), wert('003', 300), wert('004', 700)];
    const erst = erzeugePaare([{ reihe: testReihe, werte }], []);
    expect(erst.map((e) => e.paar)).not.toContain('te-001/te-002');
    // Faktor 7 ist zu leicht und kommt nicht vor.
    expect(erst.map((e) => e.paar)).not.toContain('te-001/te-004');
    const zweit = erzeugePaare([{ reihe: testReihe, werte }], erst);
    expect(zweit).toEqual(erst);
    // Ändert sich ein Wert, bleibt die ID und die Version steigt.
    const geaendert = erzeugePaare(
      [{ reihe: testReihe, werte: [...werte.slice(0, 3), wert('004', 800)] }],
      erst,
    );
    const alt = erst.find((e) => e.paar === 'te-003/te-004');
    const neu = geaendert.find((e) => e.paar === 'te-003/te-004');
    expect(neu?.id).toBe(alt?.id);
    expect(neu?.version).toBe((alt?.version ?? 0) + 1);
  });

  it('das Paket passt zu den Daten (sonst npm run content:hoeher-oder-tiefer)', () => {
    expect(erzeugePaare(daten, eintraege)).toEqual(eintraege);
  });

  it('jedes Paar kommt nur einmal vor und unterscheidet sich um mindestens 10 %', () => {
    expect(new Set(eintraege.map((e) => e.paar)).size).toBe(eintraege.length);
    expect(new Set(eintraege.map((e) => e.id)).size).toBe(eintraege.length);
    for (const e of eintraege) {
      const reihe = reihen.find((r) => r.reihe === e.reihe) as Reihe;
      const verh = verhaeltnis(vergleichswert(reihe, e.a), vergleichswert(reihe, e.b));
      expect(verh).toBeGreaterThanOrEqual(reihe.mindestabstand ?? MIN_VERHAELTNIS);
      // Knapp genug zum Nachdenken: Standard höchstens Faktor 2, Familie 1,5 bis 3.
      if (e.altersstufe === 'familie') {
        expect(verh).toBeGreaterThanOrEqual(FAMILIE_VERHAELTNIS.min);
        expect(verh).toBeLessThanOrEqual(FAMILIE_VERHAELTNIS.max);
      } else expect(verh).toBeLessThanOrEqual(MAX_VERHAELTNIS_STANDARD);
      expect(['a', 'b']).toContain(richtigeSeite(e));
    }
  });

  it('hat genug Vergleiche, auch in der Familien-Stufe (SPEC 17.2: mindestens 500)', () => {
    expect(eintraege.length).toBeGreaterThanOrEqual(500);
    // Familie: mindestens 8 Auftritte mit 12 Spielern (je 36 Vergleiche) ohne Wiederholung.
    expect(eintraege.filter((e) => e.altersstufe === 'familie').length).toBeGreaterThanOrEqual(
      8 * 36,
    );
  });
});
