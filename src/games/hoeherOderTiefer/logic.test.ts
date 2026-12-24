import { BONUS } from '../../engine/scoring';
import { TIMER_MS } from '../../engine/timer';
import { kontext, spielerListe, spieleRunde } from '../../engine/testhilfen';
import type { Modus } from '../../engine/typen';
import { Zufall } from '../../engine/zufall';
import { richtigeSeite, type Vergleich } from './inhalt';
import {
  hoeherOderTiefer as hot,
  type HoeherOderTieferAktion,
  haerte,
  naechsterAmZug,
  SERIE_MAX,
  stufe,
  vergleichFuer,
  vergleichsbedarf,
} from './logic';

/** Vergleiche, bei denen immer „a“ richtig ist (a hat mehr, Richtung „hoeher“). */
const vergleiche = (n: number): Vergleich[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `hot-${String(i + 1).padStart(6, '0')}`,
    frage: 'Was ist mehr?',
    richtung: 'hoeher',
    einheit: 'Stück',
    a: { name: `Groß ${i}`, wert: 20 },
    b: { name: `Klein ${i}`, wert: 10 },
  }));

const start = (n = 3, modus: Modus = 'einHandy', anzahl = 40) =>
  hot.start({ spieler: spielerListe(n), modus }, vergleiche(anzahl), new Zufall(1));
const wette = (s: string, auf: string | null = null, einsatz = 0): HoeherOderTieferAktion => ({
  typ: 'wette',
  spieler: s,
  auf,
  einsatz,
});
const richtig = (s: string): HoeherOderTieferAktion => ({ typ: 'antwort', spieler: s, seite: 'a' });
const falsch = (s: string): HoeherOderTieferAktion => ({ typ: 'antwort', spieler: s, seite: 'b' });
const weiter: HoeherOderTieferAktion | { typ: 'weiter' } = { typ: 'weiter' };
type Eingabe = HoeherOderTieferAktion | { typ: 'weiter' };
/** `anzahl` richtige Tipps von `s` hintereinander, jeweils mit „weiter“. */
const serie = (s: string, anzahl: number): Eingabe[] =>
  Array.from({ length: anzahl }, () => [richtig(s), weiter]).flat();
const ohneWetten = (n: number) => spielerListe(n).map((s) => wette(s.id));

describe('Höher oder tiefer (SPEC 6.3)', () => {
  it('erkennt die richtige Seite auch bei „Was ist älter?“', () => {
    const v = { a: { name: 'A', wert: 1900 }, b: { name: 'B', wert: 1950 } };
    expect(richtigeSeite({ ...v, richtung: 'hoeher' })).toBe('b');
    expect(richtigeSeite({ ...v, richtung: 'tiefer' })).toBe('a');
  });

  it('braucht im Ein-Handy-Modus eine volle Serie pro Spieler, in der Lobby 10', () => {
    expect(vergleichsbedarf(4, 'einHandy')).toBe(4 * SERIE_MAX);
    expect(vergleichsbedarf(12, 'einHandy')).toBe(12 * SERIE_MAX);
    expect(vergleichsbedarf(12, 'lobby')).toBe(10);
  });

  it('Härte: bekannte Dinge mit großem Abstand leicht, Unbekanntes mit kleinem Abstand schwer', () => {
    const v = (schwierigkeit: 1 | 2 | 3, a: number, b: number, einheit = 'm'): Vergleich => ({
      id: 'x',
      frage: 'Was ist mehr?',
      richtung: 'hoeher',
      einheit,
      schwierigkeit,
      a: { name: 'A', wert: a },
      b: { name: 'B', wert: b },
    });
    expect(haerte(v(1, 100, 1000))).toBe(1);
    expect(haerte(v(3, 100, 105))).toBe(4);
    expect(haerte(v(2, 100, 250))).toBeGreaterThan(2);
    expect(haerte(v(2, 100, 250))).toBeLessThan(haerte(v(2, 100, 150)));
    // Jahreszahlen: Es zählt das Alter, 1900 gegen 1950 ist kein knapper Vergleich.
    expect(haerte(v(2, 1900, 1950, 'Jahr'))).toBeLessThan(haerte(v(2, 1900, 1950)));
    expect(stufe(v(1, 100, 1000))).toBe('leicht');
    expect(stufe(v(2, 100, 400))).toBe('mittel');
    expect(stufe(v(3, 100, 120))).toBe('schwer');
  });

  it('jeder Vergleich einer Serie ist mindestens so schwer wie der davor', () => {
    // Gemischte Härten: Schwierigkeit 1–3 und Abstände von knapp bis weit.
    const gemischt: Vergleich[] = Array.from({ length: 30 }, (_, i) => ({
      id: `hot-${String(i + 1).padStart(6, '0')}`,
      frage: 'Was ist mehr?',
      richtung: 'hoeher',
      einheit: 'Stück',
      schwierigkeit: ((i % 3) + 1) as 1 | 2 | 3,
      a: { name: `Groß ${i}`, wert: 100 + ((i * 37) % 400) },
      b: { name: `Klein ${i}`, wert: 100 },
    }));
    const spieler = spielerListe(3);
    const z0 = hot.start({ spieler, modus: 'einHandy' }, gemischt, new Zufall(1));
    const { zustand } = spieleRunde(hot, z0, spieler, [...ohneWetten(3), ...serie('s1', 6)]);
    const haerten = zustand.zuege.map((zug) => haerte(zug.vergleich));
    expect(haerten).toHaveLength(6);
    for (let i = 1; i < haerten.length; i += 1) {
      expect(haerten[i]).toBeGreaterThanOrEqual(haerten[i - 1] as number);
    }
    // Der Erste ist der leichteste von allen; kein Vergleich kommt doppelt.
    expect(haerten[0]).toBe(Math.min(...gemischt.map(haerte)));
    expect(new Set(zustand.zuege.map((zug) => zug.vergleich.id)).size).toBe(6);
    // Der Nächste fängt wieder leicht an.
    const weiterS2 = spieleRunde(hot, zustand, spieler, [falsch('s1'), weiter]).zustand;
    const ersterVonS2 = weiterS2.vergleiche[weiterS2.index - 1] as Vergleich;
    expect(haerte(ersterVonS2)).toBeLessThan(haerten[5] as number);
  });

  it('auch spätere Spieler bekommen nie einen leichteren Vergleich als den davor (10b)', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const gemischt: Vergleich[] = Array.from({ length: 24 }, (_, i) => ({
        id: `hot-${String(i + 1).padStart(6, '0')}`,
        frage: 'Was ist mehr?',
        richtung: 'hoeher',
        einheit: 'Stück',
        schwierigkeit: (((i * 7 + seed) % 3) + 1) as 1 | 2 | 3,
        a: { name: `Groß ${i}`, wert: 110 + ((i * 53 + seed * 11) % 190) },
        b: { name: `Klein ${i}`, wert: 100 },
      }));
      const spieler = spielerListe(3);
      const z0 = hot.start({ spieler, modus: 'einHandy' }, gemischt, new Zufall(seed));
      const { zustand } = spieleRunde(hot, z0, spieler, [
        ...ohneWetten(3),
        ...serie('s1', 8),
        ...serie('s2', 8),
        ...serie('s3', 8),
      ]);
      for (const id of ['s1', 's2', 's3']) {
        const h = zustand.zuege
          .filter((zug) => zug.fuer.includes(id))
          .map((zug) => haerte(zug.vergleich));
        for (let i = 1; i < h.length; i += 1)
          expect(h[i]).toBeGreaterThanOrEqual(h[i - 1] as number);
      }
    }
  });

  it('beginnt mit der geheimen Wette aller, dann reihum offen mit 15 s', () => {
    const z = start();
    expect(hot.schritt(z)).toMatchObject({
      name: 'wetten',
      offen: ['s1', 's2', 's3'],
      geheim: true,
      timerMs: TIMER_MS.wetten,
    });
    const { zustand } = spieleRunde(hot, z, spielerListe(3), ohneWetten(3));
    expect(hot.schritt(zustand)).toMatchObject({
      name: 'vergleich',
      offen: ['s1'],
      geheim: false,
      timerMs: 15_000,
    });
    // Ein Spieler kann nicht für einen anderen antworten.
    expect(hot.reduce(zustand, richtig('s2'), kontext(spielerListe(3))).ok).toBe(false);
  });

  it('nacheinander: einer spielt seine Serie bis falsch, dann der Nächste; 3 Spieler: Plätze +300, +150', () => {
    const spieler = spielerListe(3);
    const { zustand, chips } = spieleRunde(hot, start(), spieler, [
      wette('s1', 's3', 100),
      wette('s2', 's1', 200),
      wette('s3'),
      ...serie('s1', 2),
      falsch('s1'),
      weiter,
      richtig('s2'),
      weiter,
      falsch('s2'),
      weiter,
      ...serie('s3', 3),
      falsch('s3'),
      weiter,
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(zustand.serien).toEqual({ s1: 2, s2: 1, s3: 3 });
    expect(zustand.ergebnis).toMatchObject({ gewinner: ['s3'], zweite: ['s1'] });
    expect(chips).toEqual({
      s3: BONUS.hoeherTieferLetzter,
      s1: 150 + 100,
      s2: -200,
    });
    expect(hot.fertig(ok(hot.reduce(zustand, weiter, kontext(spieler))).zustand)).toBe(true);
  });

  it('nach einer vollen Serie ist der Nächste dran; gleich lange Serien vorn: Bonus geteilt', () => {
    const spieler = spielerListe(3);
    const { zustand, chips } = spieleRunde(hot, start(), spieler, [
      ...ohneWetten(3),
      ...serie('s1', SERIE_MAX),
      falsch('s2'),
      weiter,
      ...serie('s3', SERIE_MAX),
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(zustand.ergebnis).toMatchObject({ gewinner: ['s1', 's3'], zweite: [] });
    // Gleichstand an der Spitze: Platz 1 und 2 zusammen, (300 + 150) : 2 = 225 (DECISIONS.md
    // „Chips: Gleichstand teilt die belegten Plätze“).
    expect(chips).toEqual({ s1: 225, s3: 225 });
    expect(zustand.zuege).toHaveLength(2 * SERIE_MAX + 1);
  });

  it('schafft niemand einen Vergleich, gewinnt keiner und alle Wetten sind weg', () => {
    const spieler = spielerListe(3);
    const { zustand, chips } = spieleRunde(hot, start(), spieler, [
      wette('s1', 's2', 50),
      wette('s2'),
      wette('s3'),
      falsch('s1'),
      weiter,
      falsch('s2'),
      weiter,
      falsch('s3'),
      weiter,
    ]);
    expect(zustand.ergebnis).toMatchObject({ gewinner: [], zweite: [] });
    expect(chips).toEqual({ s1: -50 });
  });

  it('zeigt, wer als Nächstes dran ist: derselbe Spieler, bis er raus ist', () => {
    const spieler = spielerListe(3);
    let { zustand } = spieleRunde(hot, start(), spieler, [...ohneWetten(3), richtig('s1')]);
    expect(naechsterAmZug(zustand)).toBe('s1');
    ({ zustand } = spieleRunde(hot, zustand, spieler, [weiter, falsch('s1')]));
    expect(naechsterAmZug(zustand)).toBe('s2');
    ({ zustand } = spieleRunde(hot, zustand, spieler, [
      weiter,
      falsch('s2'),
      weiter,
      falsch('s3'),
    ]));
    expect(naechsterAmZug(zustand)).toBeNull();
  });

  it('keine Antwort in der Zeit zählt als falsch, keine Wette als keine Wette', () => {
    const spieler = spielerListe(3);
    const { zustand } = spieleRunde(hot, start(), spieler, [
      { typ: 'zeitAbgelaufen', spieler: 's1' },
      wette('s2'),
      wette('s3'),
      { typ: 'zeitAbgelaufen', spieler: 's1' },
    ]);
    expect(zustand.wetten.s1).toBeNull();
    expect(zustand.schritt).toBe('zug');
    expect(zustand.zuege[0]?.raus).toEqual(['s1']);
  });

  it('lehnt ungültige Wetten ab', () => {
    const spieler = spielerListe(3, 100);
    const z = start();
    expect(hot.reduce(z, wette('s1', 's2', 200), kontext(spieler)).ok).toBe(false);
    expect(hot.reduce(z, wette('s1', 'niemand', 50), kontext(spieler)).ok).toBe(false);
  });

  it('Lobby: jeder spielt seine Serie im eigenen Tempo, alle mit denselben Vergleichen', () => {
    const spieler = spielerListe(3);
    let { zustand } = spieleRunde(hot, start(3, 'lobby'), spieler, ohneWetten(3));
    expect(hot.schritt(zustand).offen).toEqual(['s1', 's2', 's3']);
    // s1 ist schon zwei weiter, s2 erst einen: Jeder steht an seiner eigenen Stelle.
    ({ zustand } = spieleRunde(hot, zustand, spieler, [
      richtig('s1'),
      richtig('s1'),
      richtig('s2'),
    ]));
    expect(zustand.serien).toEqual({ s1: 2, s2: 1, s3: 0 });
    expect(vergleichFuer(zustand, 's1')).toBe(zustand.vergleiche[2]);
    expect(vergleichFuer(zustand, 's2')).toBe(zustand.vergleiche[1]);
    expect(vergleichFuer(zustand, 's3')).toBe(zustand.vergleiche[0]);
    // Die Zeit läuft für jeden pro Vergleich neu.
    expect(hot.zug?.(zustand, 's1')?.name).toBe('vergleich-2');
    expect(hot.zug?.(zustand, 's3')?.name).toBe('vergleich-0');
    // Wer falsch tippt, ist raus; die anderen spielen weiter, es gibt keinen Zwischenstand.
    ({ zustand } = spieleRunde(hot, zustand, spieler, [falsch('s2')]));
    expect(zustand.schritt).toBe('vergleich');
    expect(hot.schritt(zustand).offen).toEqual(['s1', 's3']);
    expect(zustand.zuege.at(-1)).toMatchObject({ fuer: ['s2'], raus: ['s2'] });
    const { zustand: ende, chips } = spieleRunde(hot, zustand, spieler, [
      falsch('s3'),
      richtig('s1'),
      falsch('s1'),
    ]);
    // Erst wenn alle fertig sind, wird aufgelöst: s1 kam am weitesten.
    expect(ende.schritt).toBe('aufloesung');
    expect(ende.ergebnis).toMatchObject({ gewinner: ['s1'], zweite: ['s2'] });
    // 3 Spieler: Platz 1 +300, Platz 2 +150; s3 hat keinen geschafft und bekommt nichts.
    expect(chips).toEqual({ s1: 300, s2: 150 });
  });

  it('Lobby: Vergleiche vom leichtesten zum schwersten, für alle gleich', () => {
    const spieler = spielerListe(3);
    const gemischt = vergleiche(10).map((v, i) => ({
      ...v,
      schwierigkeit: (((i * 7) % 3) + 1) as 1 | 2 | 3,
      b: { ...v.b, wert: 10 + i },
    }));
    const z0 = hot.start({ spieler: spieler, modus: 'lobby' }, gemischt, new Zufall(1));
    const { zustand } = spieleRunde(hot, z0, spieler, ohneWetten(3));
    const h = zustand.vergleiche.map(haerte);
    for (let i = 1; i < h.length; i += 1) expect(h[i]).toBeGreaterThanOrEqual(h[i - 1]!);
  });

  it('Lobby: höchstens 10 Vergleiche; wer alle schafft, teilt sich Platz 1', () => {
    const spieler = spielerListe(3);
    const aktionen: HoeherOderTieferAktion[] = [...ohneWetten(3)];
    for (let i = 0; i < 10; i += 1) aktionen.push(richtig('s1'), richtig('s2'));
    aktionen.push(falsch('s3'));
    const { zustand, chips } = spieleRunde(hot, start(3, 'lobby'), spieler, aktionen);
    expect(zustand.schritt).toBe('aufloesung');
    expect(zustand.serien).toEqual({ s1: 10, s2: 10, s3: 0 });
    // Gleich weit vorn: Sie teilen sich die +300 (wie bisher).
    expect(chips).toEqual({ s1: 225, s2: 225 });
  });

  it('Lobby: keine Antwort in der Zeit beendet nur die eigene Serie', () => {
    const spieler = spielerListe(3);
    const { zustand } = spieleRunde(hot, start(3, 'lobby'), spieler, [
      ...ohneWetten(3),
      richtig('s1'),
      { typ: 'zeitAbgelaufen', spieler: 's1' },
    ]);
    expect(zustand.serien.s1).toBe(1);
    expect(hot.schritt(zustand).offen).toEqual(['s2', 's3']);
    expect(zustand.zuege.at(-1)?.antworten).toEqual({ s1: null });
  });

  it('Lobby: jedes Handy sieht nur die eigene Serie, öffentlich gibt es keinen Zwischenstand', () => {
    const spieler = spielerListe(3);
    const { zustand } = spieleRunde(hot, start(3, 'lobby'), spieler, [
      ...ohneWetten(3),
      richtig('s1'),
      richtig('s1'),
      falsch('s2'),
    ]);
    const oeffentlich = hot.oeffentlich(zustand) as Record<string, unknown>;
    expect(oeffentlich.serien).toBeUndefined();
    expect(oeffentlich.drin).toBeUndefined();
    expect(oeffentlich.offen).toEqual(['s1', 's3']);
    const s3 = hot.lokal!(zustand, 's3') as typeof zustand;
    expect(s3.serien).toEqual({ s3: 0 });
    expect(s3.zuege).toEqual([]);
    // Der eigene Vergleich ohne Werte, die schon gespielten von s1 gar nicht.
    expect(s3.vergleiche[0]?.a.name).toBe(zustand.vergleiche[0]?.a.name);
    expect(s3.vergleiche[0]?.a.wert).toBe(0);
    expect(s3.vergleiche[1]?.a.name).toBe('');
    const s2 = hot.lokal!(zustand, 's2') as typeof zustand;
    // s2 ist raus und sieht seinen Vergleich mit Werten.
    expect(s2.zuege).toHaveLength(1);
    expect(s2.vergleiche[0]?.a.wert).toBe(20);
    expect(s2.vergleiche[1]?.a.wert).toBe(0);
  });

  it('endet, wenn die Vergleiche ausgehen', () => {
    const spieler = spielerListe(3);
    const { zustand } = spieleRunde(hot, start(3, 'einHandy', 2), spieler, [
      ...ohneWetten(3),
      richtig('s1'),
      weiter,
      falsch('s1'),
      weiter,
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(zustand.ergebnis?.gewinner).toEqual(['s1']);
  });

  it('wer entfernt wird, dessen Serie fällt weg und Wetten auf ihn verfallen ohne Verlust', () => {
    const spieler = spielerListe(4);
    const { zustand } = spieleRunde(hot, start(4), spieler, [
      wette('s1', 's2', 100),
      wette('s2'),
      wette('s3'),
      wette('s4'),
      falsch('s1'),
      weiter,
      richtig('s2'),
      weiter,
    ]);
    expect(hot.schritt(zustand).offen).toEqual(['s2']);
    const nach = hot.spielerEntfernt(zustand, 's2', kontext(spieler)).zustand;
    expect(hot.schritt(nach).offen).toEqual(['s3']);
    expect(nach.wetten.s1).toEqual({ auf: null, einsatz: 0 });
    expect(nach.serien).toEqual({ s1: 0 });
  });

  it('Lobby: spielt nach dem Entfernen niemand mehr, wird aufgelöst', () => {
    const spieler = spielerListe(3);
    const { zustand } = spieleRunde(hot, start(3, 'lobby'), spieler, [
      ...ohneWetten(3),
      falsch('s1'),
      richtig('s2'),
      falsch('s2'),
      richtig('s3'),
    ]);
    const nach = hot.spielerEntfernt(zustand, 's3', kontext(spieler));
    expect(nach.zustand.schritt).toBe('aufloesung');
    expect(nach.zustand.ergebnis).toMatchObject({ gewinner: ['s2'], zweite: [] });
    expect(nach.chips).toEqual({ s2: 300 });
  });

  it('verrät die Werte erst nach dem Vergleich', () => {
    const spieler = spielerListe(3);
    const { zustand } = spieleRunde(hot, start(), spieler, ohneWetten(3));
    const oeffentlich = JSON.stringify(hot.oeffentlich(zustand));
    for (const schluessel of hot.geheimeSchluessel) {
      expect(oeffentlich).not.toContain(`"${schluessel}"`);
    }
    expect(oeffentlich).toContain('Groß 0');
    const danach = spieleRunde(hot, zustand, spieler, [richtig('s1')]).zustand;
    expect(JSON.stringify(hot.oeffentlich(danach))).toContain('"werte":[20,10]');
  });

  it('zählt Treffer und Einsätze für die Awards', () => {
    const spieler = spielerListe(3);
    const { zustand } = spieleRunde(hot, start(), spieler, [
      wette('s1', 's2', 50),
      wette('s2'),
      wette('s3'),
      richtig('s1'),
      weiter,
      falsch('s1'),
      weiter,
      falsch('s2'),
      weiter,
      falsch('s3'),
      weiter,
    ]);
    expect(hot.statistik(zustand)).toEqual({
      s1: { treffer: 1, bester: 1, einsatzSumme: 50 },
      s2: { einsatzSumme: 0 },
      s3: { einsatzSumme: 0 },
    });
  });
});

function ok<T>(e: { ok: true; wert: T } | { ok: false; grund: string }): T {
  if (!e.ok) throw new Error(e.grund);
  return e.wert;
}
