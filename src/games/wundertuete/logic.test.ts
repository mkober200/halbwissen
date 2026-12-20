import type { BasisAktion } from '../../engine/minispiel';
import { kontext, ok, spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import {
  gebotSperre,
  INHALTE,
  naechstesGebot,
  wundertuete,
  type WundertueteAktion,
  type WundertueteZustand,
} from './logic';

const spieler = spielerListe(4);
type Aktion = WundertueteAktion | BasisAktion;

/** Feste Tüten, damit die Wertung prüfbar ist. */
function start(
  tueten: WundertueteZustand['tueten'] = [
    { inhalt: 300, wissende: ['s1', 's2'] },
    { inhalt: 0, wissende: ['s3', 's4'] },
    { inhalt: 500, wissende: ['s1', 's4'] },
  ],
): WundertueteZustand {
  return { ...wundertuete.start({ spieler, modus: 'einHandy' }, [], new Zufall(1)), tueten };
}

const alleSehen: Aktion[] = spieler.map((s) => ({ typ: 'angesehen', spieler: s.id }));
const biete = (...wer: string[]): Aktion[] => wer.map((id) => ({ typ: 'gebot', spieler: id }));

describe('Wundertüte (DECISIONS.md)', () => {
  it('legt 3 Tüten mit 0 bis 500 Chips und je zwei verschiedenen Wissenden an', () => {
    const inhalte = new Set<number>();
    for (let seed = 1; seed < 300; seed += 1) {
      const z = wundertuete.start({ spieler, modus: 'lobby' }, [], new Zufall(seed));
      expect(z.tueten).toHaveLength(3);
      for (const t of z.tueten) {
        expect(INHALTE).toContain(t.inhalt);
        expect(new Set(t.wissende).size).toBe(2);
        t.wissende.forEach((id) => expect(z.teilnehmer).toContain(id));
        inhalte.add(t.inhalt);
      }
    }
    expect([...inhalte].sort((a, b) => a - b)).toEqual([...INHALTE]);
    expect(INHALTE[0]).toBe(0);
    expect(INHALTE[INHALTE.length - 1]).toBe(500);
  });

  it('lässt reihum jeden geheim nachsehen, dann beginnt die Versteigerung', () => {
    let z = start();
    expect(wundertuete.schritt(z)).toMatchObject({ name: 'hinweis', geheim: true });
    expect(wundertuete.schritt(z).offen).toEqual(['s1', 's2', 's3', 's4']);
    expect(wundertuete.privat(z, 's1')).toEqual({ hinweis: 300 });
    expect(wundertuete.privat(z, 's3')).toEqual({ hinweis: null });
    z = spieleRunde(wundertuete, z, spieler, alleSehen.slice(0, 3)).zustand;
    // Läuft die Zeit ab, geht es trotzdem weiter.
    z = ok(
      wundertuete.reduce(z, { typ: 'zeitAbgelaufen', spieler: 's4' }, kontext(spieler)),
    ).zustand;
    expect(z.schritt).toBe('versteigerung');
    expect(wundertuete.schritt(z)).toMatchObject({ offen: [], timerMs: null });
  });

  it('erhöht jedes Gebot um 50; der Höchstbietende zahlt und bekommt den Inhalt', () => {
    const { zustand, chips } = spieleRunde(wundertuete, start(), spieler, [
      ...alleSehen,
      ...biete('s3', 's4', 's3'),
      { typ: 'weiter' },
    ]);
    expect(zustand.ergebnisse[0]).toMatchObject({ kaeufer: 's3', preis: 150, drin: 300 });
    // 300 drin, 150 gezahlt: +150. Nicht zu viel gezahlt, also nichts für die Wissenden.
    expect(chips).toEqual({ s3: 150 });
  });

  it('gibt den anderen Wissenden je +100, wenn der Käufer zu viel zahlt', () => {
    const { zustand, chips } = spieleRunde(wundertuete, start(), spieler, [
      ...alleSehen,
      { typ: 'weiter' },
      { typ: 'weiter' },
      ...alleSehen,
      // Tüte 2 ist leer, s3 und s4 wissen es. s4 treibt den Preis, s1 kauft für 100.
      ...biete('s4', 's1'),
      { typ: 'weiter' },
    ]);
    expect(zustand.ergebnisse[1]).toMatchObject({
      kaeufer: 's1',
      preis: 100,
      belohnt: ['s3', 's4'],
    });
    expect(chips).toEqual({ s1: -100, s3: 100, s4: 100 });
  });

  it('gibt einem Wissenden, der selbst zu teuer kauft, keinen Bonus', () => {
    const { zustand, chips } = spieleRunde(wundertuete, start(), spieler, [
      ...alleSehen,
      { typ: 'weiter' },
      { typ: 'weiter' },
      ...alleSehen,
      ...biete('s3'),
      { typ: 'weiter' },
    ]);
    expect(zustand.ergebnisse[1]?.belohnt).toEqual(['s4']);
    expect(chips).toEqual({ s3: -50, s4: 100 });
  });

  it('gibt bei genau dem Inhalt keinen Bonus', () => {
    const z = start([
      { inhalt: 100, wissende: ['s1', 's2'] },
      { inhalt: 0, wissende: ['s1', 's2'] },
      { inhalt: 0, wissende: ['s1', 's2'] },
    ]);
    const { chips } = spieleRunde(wundertuete, z, spieler, [
      ...alleSehen,
      ...biete('s3', 's4'),
      { typ: 'weiter' },
    ]);
    expect(chips).toEqual({ s4: 0 });
  });

  it('lässt eine Tüte ohne Gebot zu: niemand bekommt etwas', () => {
    const { zustand, chips } = spieleRunde(wundertuete, start(), spieler, [
      ...alleSehen,
      { typ: 'weiter' },
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(zustand.ergebnisse[0]).toMatchObject({
      kaeufer: null,
      preis: 0,
      drin: 300,
      belohnt: [],
    });
    expect(chips).toEqual({});
  });

  it('begrenzt Gebote auf den eigenen Chipstand und lässt niemanden sich selbst überbieten', () => {
    const arm = spieler.map((s) => (s.id === 's2' ? { ...s, chips: 100 } : s));
    let z = spieleRunde(wundertuete, start(), arm, [...alleSehen]).zustand;
    z = ok(wundertuete.reduce(z, { typ: 'gebot', spieler: 's1' }, kontext(arm))).zustand;
    expect(gebotSperre(z, 's1', 1000)).toBe('schon-hoechstes');
    z = ok(wundertuete.reduce(z, { typ: 'gebot', spieler: 's2' }, kontext(arm))).zustand;
    z = ok(wundertuete.reduce(z, { typ: 'gebot', spieler: 's1' }, kontext(arm))).zustand;
    expect(naechstesGebot(z)).toBe(200);
    expect(wundertuete.reduce(z, { typ: 'gebot', spieler: 's2' }, kontext(arm))).toEqual({
      ok: false,
      grund: 'zu-wenig-chips',
    });
    expect(wundertuete.reduce(z, { typ: 'gebot', spieler: 's1' }, kontext(arm))).toEqual({
      ok: false,
      grund: 'schon-hoechstes',
    });
  });

  it('nimmt ein vertipptes Gebot zurück', () => {
    const { zustand, chips } = spieleRunde(wundertuete, start(), spieler, [
      ...alleSehen,
      ...biete('s3', 's4'),
      { typ: 'rueckgaengig' },
      { typ: 'weiter' },
    ]);
    expect(zustand.ergebnisse[0]).toMatchObject({ kaeufer: 's3', preis: 50 });
    expect(chips).toEqual({ s3: 250 });
  });

  it('lehnt Aktionen im falschen Schritt ab', () => {
    const z = start();
    const k = kontext(spieler);
    expect(wundertuete.reduce(z, { typ: 'gebot', spieler: 's1' }, k).ok).toBe(false);
    expect(wundertuete.reduce(z, { typ: 'weiter' }, k).ok).toBe(false);
    expect(wundertuete.reduce(z, { typ: 'weiter' }, k).ok).toBe(false);
    expect(wundertuete.reduce(z, { typ: 'rueckgaengig' }, k).ok).toBe(false);
    const doppelt = ok(wundertuete.reduce(z, { typ: 'angesehen', spieler: 's1' }, k)).zustand;
    expect(wundertuete.reduce(doppelt, { typ: 'angesehen', spieler: 's1' }, k).ok).toBe(false);
  });

  it('endet nach drei Tüten', () => {
    const runde: Aktion[] = [...alleSehen, { typ: 'weiter' }];
    const { zustand } = spieleRunde(wundertuete, start(), spieler, [
      ...runde,
      { typ: 'weiter' },
      ...runde,
      { typ: 'weiter' },
      ...runde,
      { typ: 'weiter' },
    ]);
    expect(zustand.schritt).toBe('fertig');
    expect(wundertuete.fertig(zustand)).toBe(true);
    expect(zustand.ergebnisse).toHaveLength(3);
  });

  it('streicht die Gebote eines entfernten Spielers', () => {
    let z = spieleRunde(wundertuete, start(), spieler, [
      ...alleSehen,
      ...biete('s3', 's4', 's3', 's4'),
    ]).zustand;
    z = wundertuete.spielerEntfernt(z, 's4', kontext(spieler)).zustand;
    // s3 hatte zweimal hintereinander das höchste Gebot: Es zählt das höhere, 150.
    expect(z.gebote).toEqual([{ spieler: 's3', betrag: 150 }]);
    expect(naechstesGebot(z)).toBe(200);
  });

  it('geht beim Nachsehen weiter, wenn der letzte Offene entfernt wird', () => {
    let z = spieleRunde(wundertuete, start(), spieler, alleSehen.slice(0, 3)).zustand;
    z = wundertuete.spielerEntfernt(z, 's4', kontext(spieler)).zustand;
    expect(z.schritt).toBe('versteigerung');
  });

  it('belohnt nur Wissende, die noch dabei sind', () => {
    let z = spieleRunde(wundertuete, start(), spieler, [
      ...alleSehen,
      { typ: 'weiter' },
      { typ: 'weiter' },
      ...alleSehen,
      ...biete('s1'),
    ]).zustand;
    z = wundertuete.spielerEntfernt(z, 's4', kontext(spieler)).zustand;
    const ergebnis = ok(wundertuete.reduce(z, { typ: 'weiter' }, kontext(spieler)));
    expect(ergebnis.chips).toEqual({ s1: -50, s3: 100 });
  });

  it('zeigt Inhalt und Wissende öffentlich erst in der Auflösung', () => {
    let z = start();
    const geheim = JSON.stringify(wundertuete.oeffentlich(z));
    for (const schluessel of wundertuete.geheimeSchluessel)
      expect(geheim).not.toContain(`"${schluessel}"`);
    z = spieleRunde(wundertuete, z, spieler, [...alleSehen, ...biete('s2')]).zustand;
    expect(wundertuete.oeffentlich(z)).toMatchObject({
      hoechstesGebot: { spieler: 's2', betrag: 50 },
      naechstesGebot: 100,
      ergebnis: undefined,
    });
    z = ok(wundertuete.reduce(z, { typ: 'weiter' }, kontext(spieler))).zustand;
    expect(wundertuete.oeffentlich(z)).toMatchObject({
      ergebnis: { drin: 300, kenner: ['s1', 's2'], kaeufer: 's2', preis: 50 },
    });
    expect(wundertuete.privat(z, 's1')).toEqual({});
  });

  it('zählt Bluffs und bezahlte Preise für die Awards', () => {
    const { zustand } = spieleRunde(wundertuete, start(), spieler, [
      ...alleSehen,
      { typ: 'weiter' },
      { typ: 'weiter' },
      ...alleSehen,
      ...biete('s4', 's1'),
      { typ: 'weiter' },
    ]);
    expect(wundertuete.statistik(zustand)).toEqual({
      s1: { einsatzSumme: 100 },
      s3: { reingelegt: 1 },
      s4: { reingelegt: 1 },
    });
  });
});
