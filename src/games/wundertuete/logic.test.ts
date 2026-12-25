import type { BasisAktion } from '../../engine/minispiel';
import { kontext, ok, spielerListe, spieleRunde } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import {
  gebotSperre,
  handyHalter,
  INHALTE,
  naechstesGebot,
  wundertuete,
  type WundertueteAktion,
  type WundertueteZustand,
} from './logic';

const spieler = spielerListe(4);
type Aktion = WundertueteAktion | BasisAktion;

/** Feste Tüten, damit die Wertung prüfbar ist. */
function start(inhalte = [300, 0, 500]): WundertueteZustand {
  return {
    ...wundertuete.start({ spieler, modus: 'einHandy' }, [], new Zufall(1)),
    tueten: inhalte.map((inhalt) => ({ inhalt })),
  };
}

const biete = (...wer: string[]): Aktion[] => wer.map((id) => ({ typ: 'gebot', spieler: id }));
const zuschlag: Aktion = { typ: 'weiter' };

describe('Wundertüte (DECISIONS.md)', () => {
  it('legt 3 Tüten mit 0 bis 500 Chips an, in Fünfzigerschritten', () => {
    const gesehen = new Set<number>();
    for (let seed = 1; seed < 300; seed += 1) {
      const z = wundertuete.start({ spieler, modus: 'lobby' }, [], new Zufall(seed));
      expect(z.tueten).toHaveLength(3);
      for (const t of z.tueten) {
        expect(INHALTE).toContain(t.inhalt);
        gesehen.add(t.inhalt);
      }
    }
    expect([...gesehen].sort((a, b) => a - b)).toEqual([...INHALTE]);
    expect(INHALTE[0]).toBe(0);
    expect(INHALTE[INHALTE.length - 1]).toBe(500);
  });

  it('gibt am einen Handy jede Tüte einem anderen zum Eintippen', () => {
    const z = start();
    expect(handyHalter(z)).toBe('s1');
    expect(handyHalter({ ...z, index: 1 })).toBe('s2');
    expect(handyHalter({ ...z, index: 5 })).toBe('s2');
  });

  it('lässt in der Lobby nach dem letzten Gebot noch Zeit für „Verkauft!“', () => {
    const z = start();
    expect(wundertuete.ablauf?.(z)?.timerMs).toBe(25_000);
    const mitGebot = { ...z, gebote: [{ spieler: 's1', betrag: 50 }] };
    expect(wundertuete.ablauf?.(mitGebot)?.timerMs).toBe(6_000 + 1_500);
  });

  it('beginnt gleich mit der Versteigerung, niemand kennt den Inhalt', () => {
    const z = start();
    expect(wundertuete.schritt(z)).toMatchObject({
      name: 'versteigerung',
      offen: [],
      timerMs: null,
    });
    for (const s of spieler) expect(wundertuete.privat(z, s.id)).toEqual({});
  });

  it('erhöht jedes Gebot um 50; der Höchstbietende zahlt und bekommt den Inhalt', () => {
    const { zustand, chips } = spieleRunde(wundertuete, start(), spieler, [
      ...biete('s3', 's4', 's3'),
      zuschlag,
    ]);
    expect(zustand.ergebnisse[0]).toEqual({
      kaeufer: 's3',
      preis: 150,
      drin: 300,
      chips: { s3: 150 },
      posten: {
        s3: [
          { art: 'tuete', betrag: 300 },
          { art: 'gebot', betrag: -150 },
        ],
      },
    });
    expect(chips).toEqual({ s3: 150 });
  });

  it('kann ins Minus gehen, wenn zu viel bezahlt wird', () => {
    const { chips } = spieleRunde(wundertuete, start([0, 0, 0]), spieler, [
      ...biete('s1', 's2'),
      zuschlag,
    ]);
    expect(chips).toEqual({ s2: -100 });
  });

  it('lässt eine Tüte ohne Gebot zu: niemand bekommt etwas', () => {
    const { zustand, chips } = spieleRunde(wundertuete, start(), spieler, [zuschlag]);
    expect(zustand.schritt).toBe('aufloesung');
    expect(zustand.ergebnisse[0]).toMatchObject({ kaeufer: null, preis: 0, drin: 300 });
    expect(chips).toEqual({});
  });

  it('begrenzt Gebote auf den eigenen Chipstand und lässt niemanden sich selbst überbieten', () => {
    const arm = spieler.map((s) => (s.id === 's2' ? { ...s, chips: 100 } : s));
    let z = start();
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

  it('endet beim Höchstgebot 500 sofort mit dem Zuschlag, ohne Countdown', () => {
    let z = start();
    // Zehn Gebote im Wechsel: 50, 100, … 500.
    let letzte = null as ReturnType<typeof wundertuete.reduce> | null;
    for (let i = 0; i < 10; i += 1) {
      const wer = i % 2 === 0 ? 's1' : 's2';
      letzte = wundertuete.reduce(z, { typ: 'gebot', spieler: wer }, kontext(spieler));
      z = ok(letzte).zustand;
      if (i < 9) expect(z.schritt).toBe('versteigerung');
    }
    // Mehr als 500 kann nicht in der Tüte sein: Zuschlag gleich beim Gebot (Wunsch des Nutzers).
    expect(z.schritt).toBe('aufloesung');
    expect(z.ergebnisse[0]).toMatchObject({ kaeufer: 's2', preis: 500, drin: 300 });
    expect(letzte && letzte.ok && letzte.wert.chips).toEqual({ s2: 300 - 500 });
    expect(gebotSperre(z, 's3', 5000)).not.toBeNull();
    expect(wundertuete.reduce(z, { typ: 'gebot', spieler: 's3' }, kontext(spieler)).ok).toBe(false);
  });

  it('nimmt ein vertipptes Gebot zurück', () => {
    const { zustand, chips } = spieleRunde(wundertuete, start(), spieler, [
      ...biete('s3', 's4'),
      { typ: 'rueckgaengig' },
      zuschlag,
    ]);
    expect(zustand.ergebnisse[0]).toMatchObject({ kaeufer: 's3', preis: 50 });
    expect(chips).toEqual({ s3: 250 });
  });

  it('lehnt Aktionen im falschen Schritt ab', () => {
    const k = kontext(spieler);
    expect(wundertuete.reduce(start(), { typ: 'rueckgaengig' }, k).ok).toBe(false);
    const aufloesung = ok(wundertuete.reduce(start(), zuschlag, k)).zustand;
    expect(wundertuete.reduce(aufloesung, { typ: 'gebot', spieler: 's1' }, k).ok).toBe(false);
    expect(wundertuete.reduce(aufloesung, { typ: 'rueckgaengig' }, k).ok).toBe(false);
  });

  it('endet nach drei Tüten', () => {
    const { zustand, chips } = spieleRunde(wundertuete, start(), spieler, [
      ...biete('s1'),
      zuschlag,
      { typ: 'weiter' },
      ...biete('s2'),
      zuschlag,
      { typ: 'weiter' },
      ...biete('s1'),
      zuschlag,
      { typ: 'weiter' },
    ]);
    expect(zustand.schritt).toBe('fertig');
    expect(wundertuete.fertig(zustand)).toBe(true);
    expect(chips).toEqual({ s1: 250 + 450, s2: -50 });
    expect(wundertuete.statistik(zustand)).toEqual({
      s1: { einsatzSumme: 100 },
      s2: { einsatzSumme: 50 },
    });
  });

  it('streicht die Gebote eines entfernten Spielers', () => {
    let z = spieleRunde(wundertuete, start(), spieler, biete('s3', 's4', 's3', 's4')).zustand;
    z = wundertuete.spielerEntfernt(z, 's4', kontext(spieler)).zustand;
    // s3 hatte zweimal hintereinander das höchste Gebot: Es zählt das höhere, 150.
    expect(z.gebote).toEqual([{ spieler: 's3', betrag: 150 }]);
    expect(naechstesGebot(z)).toBe(200);
  });

  it('zeigt den Inhalt öffentlich erst in der Auflösung', () => {
    let z = spieleRunde(wundertuete, start(), spieler, biete('s2')).zustand;
    const vorher = JSON.stringify(wundertuete.oeffentlich(z));
    for (const schluessel of wundertuete.geheimeSchluessel) {
      expect(vorher).not.toContain(`"${schluessel}"`);
    }
    expect(vorher).not.toContain('300');
    expect(wundertuete.oeffentlich(z)).toMatchObject({
      hoechstesGebot: { spieler: 's2', betrag: 50 },
      naechstesGebot: 100,
      ergebnis: undefined,
    });
    z = ok(wundertuete.reduce(z, zuschlag, kontext(spieler))).zustand;
    expect(wundertuete.oeffentlich(z)).toMatchObject({
      ergebnis: { drin: 300, kaeufer: 's2', preis: 50 },
    });
  });
});
