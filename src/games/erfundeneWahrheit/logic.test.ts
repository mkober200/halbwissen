import type { BasisAktion } from '../../engine/minispiel';
import { ERFUNDENE_WAHRHEIT as EW } from '../../engine/scoring';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { Begriff } from './inhalt';
import {
  ansicht,
  baueOptionen,
  begriffeAnzahl,
  erfundeneWahrheit as spiel,
  type ErfundeneWahrheitAktion,
  type ErfundeneWahrheitZustand,
  zuNah,
} from './logic';

type Aktion = ErfundeneWahrheitAktion | BasisAktion;
type Z = ErfundeneWahrheitZustand;
const petrichor: Begriff = {
  id: 'ew-000001',
  begriff: 'Petrichor',
  antwort: 'Der Geruch von Regen auf trockener Erde',
  aliase: ['Regengeruch'],
  koeder: ['Das Knistern von Laub unter den Füßen', 'Der Glanz von Tau auf einem Spinnennetz'],
  erklaerung: 'Aus dem Griechischen: Stein und Götterblut.',
};
const zweiter: Begriff = { ...petrichor, id: 'ew-000002', begriff: 'Zweitwort' };
const leute = spielerListe(4);
const k = kontext(leute);
const neu = (begriffe: Begriff[] = [petrichor, zweiter]) =>
  spiel.start({ spieler: leute, modus: 'einHandy' }, begriffe, new Zufall(3));
const versuch = (z: Z, a: Aktion) => spiel.reduce(z, a, k);
const tu = (z: Z, a: Aktion) => ok(versuch(z, a)).zustand;
const erfinder = (z: Z) => spiel.schritt(z).offen[0]!;
/** Index der Bedeutung mit dieser Art. */
const index = (z: Z, art: string) => z.optionen.findIndex((o) => o.art === art);

describe('Erfundene Wahrheit (SPEC 6.8, umgebaut)', () => {
  it('erkennt Erfindungen, die zu nah an der Wahrheit sind', () => {
    expect(zuNah('Der Geruch von Regen auf trockener Erde', petrichor)).toBe(true);
    expect(zuNah('regengeruch', petrichor)).toBe(true);
    expect(zuNah('Geruch von Regen auf trockener Erde', petrichor)).toBe(true);
    expect(zuNah('Ein Stein, der im Dunkeln leuchtet', petrichor)).toBe(false);
    // Die meisten Inhaltswörter der Wahrheit, nur umgestellt.
    expect(zuNah('Wenn trockene Erde nach Regen riecht, der Geruch', petrichor)).toBe(true);
    expect(zuNah('Der Duft von Regen', petrichor)).toBe(false);
    const acht = { ...petrichor, antwort: 'Eine Kurve in Form einer liegenden Acht', aliase: [] };
    expect(zuNah('Eine Kurve, die wie eine liegende Acht aussieht', acht)).toBe(true);
    expect(zuNah('Eine Kurve in Form einer offenen Spirale', acht)).toBe(false);
  });

  it('baut drei Bedeutungen; ohne Erfindung zwei Köder; nie ein Köder gleich der Erfindung', () => {
    const mit = baueOptionen(petrichor, 'Ein Stein, der leuchtet', [0, 1, 2]);
    expect(mit.map((o) => o.art)).toEqual(['wahr', 'erfunden', 'koeder']);
    expect(mit[2]!.text).toBe(petrichor.koeder[0]);
    const ohne = baueOptionen(petrichor, null, [2, 0, 1]);
    expect(ohne.map((o) => o.art)).toEqual(['koeder', 'wahr', 'koeder']);
    expect(new Set(ohne.map((o) => o.text)).size).toBe(3);
    const gleich = baueOptionen(petrichor, petrichor.koeder[0]!, [0, 1, 2]);
    expect(gleich[2]!.text).toBe(petrichor.koeder[1]);
  });

  it('läuft ab: einer erfindet geheim, die anderen wählen geheim, dann Chips', () => {
    let z = neu();
    const e = erfinder(z);
    expect(spiel.schritt(z)).toMatchObject({ geheim: true, timerMs: EW.erfindenMs, offen: [e] });
    expect(spiel.privat(z, e)).toEqual({ wahreBedeutung: petrichor.antwort });
    const anderer = leute.find((s) => s.id !== e)!.id;
    expect(spiel.privat(z, anderer)).toEqual({});
    // Zu nah: abgelehnt.
    expect(versuch(z, { typ: 'erfinden', spieler: e, text: 'Regengeruch' }).ok).toBe(false);
    z = tu(z, { typ: 'erfinden', spieler: e, text: 'Ein Stein, der im Dunkeln leuchtet' });
    expect(z.schritt).toBe('waehlen');
    const waehler = spiel.schritt(z).offen;
    expect(waehler).toHaveLength(3);
    expect(waehler).not.toContain(e);
    expect(spiel.schritt(z)).toMatchObject({ geheim: true, timerMs: EW.waehlenMs });
    const [a, b, c] = waehler as string[];
    z = tu(z, { typ: 'waehlen', spieler: a!, option: index(z, 'wahr') });
    z = tu(z, { typ: 'waehlen', spieler: b!, option: index(z, 'erfunden') });
    const r = ok(versuch(z, { typ: 'waehlen', spieler: c!, option: index(z, 'koeder') }));
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(r.chips).toEqual({ [a!]: EW.wahr, [e]: EW.reingelegt });
    const auf = ansicht(r.zustand).aufgedeckt!;
    expect(auf.wer[index(r.zustand, 'koeder')]).toEqual([c]);
    expect(spiel.statistik(r.zustand)).toEqual({
      [a!]: { richtigWissen: 1, reingelegt: 0 },
      [e]: { richtigWissen: 0, reingelegt: 1 },
    });
    // Nächster Begriff, nächster Erfinder.
    const weiter = tu(r.zustand, { typ: 'weiter' });
    expect(weiter.schritt).toBe('erfinden');
    expect(erfinder(weiter)).not.toBe(e);
  });

  it('verrät beim Wählen nicht, welche Bedeutung wahr ist und wer was gewählt hat', () => {
    let z = neu();
    const e = erfinder(z);
    expect(JSON.stringify(spiel.oeffentlich(z))).not.toContain(petrichor.antwort);
    z = tu(z, { typ: 'erfinden', spieler: e, text: 'Ein Stein, der im Dunkeln leuchtet' });
    const w = spiel.schritt(z).offen[0]!;
    z = tu(z, { typ: 'waehlen', spieler: w, option: 1 });
    const offen = JSON.stringify(spiel.oeffentlich(z));
    expect(offen).not.toContain('"wahr"');
    expect(offen).not.toContain('"erfunden"');
    for (const s of spiel.geheimeSchluessel) expect(offen).not.toContain(`"${s}"`);
    expect(ansicht(z).bedeutungen).toHaveLength(3);
    expect(ansicht(z).aufgedeckt).toBeNull();
  });

  it('ohne Erfindung: zwei Köder, der Erfinder bekommt nichts', () => {
    let z = neu();
    const e = erfinder(z);
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: e });
    expect(z.optionen.filter((o) => o.art === 'koeder')).toHaveLength(2);
    let chips = {};
    for (const w of spiel.schritt(z).offen) {
      const r = ok(versuch(z, { typ: 'waehlen', spieler: w, option: index(z, 'koeder') }));
      z = r.zustand;
      chips = r.chips ?? chips;
    }
    expect(z.schritt).toBe('aufloesung');
    expect(chips).toEqual({});
  });

  it('zahlt dem Erfinder jeden Reingefallenen, ohne Obergrenze', () => {
    const viele = spielerListe(9);
    let z = spiel.start({ spieler: viele, modus: 'lobby' }, [petrichor], new Zufall(1));
    const e = erfinder(z);
    z = tu(z, { typ: 'erfinden', spieler: e, text: 'Ein Stein, der im Dunkeln leuchtet' });
    let r: { zustand: Z; chips?: Record<string, number> } = { zustand: z };
    for (const w of spiel.schritt(z).offen) {
      r = ok(
        spiel.reduce(
          r.zustand,
          { typ: 'waehlen', spieler: w, option: index(z, 'erfunden') },
          kontext(viele),
        ),
      );
    }
    expect(r.chips).toEqual({ [e]: 8 * EW.reingelegt });
    expect(spiel.posten!(r.zustand)).toEqual({
      [e]: [{ art: 'reingefallen', betrag: 8 * EW.reingelegt, anzahl: 8 }],
    });
  });

  it('weist falsche Eingaben ab', () => {
    const z = neu();
    const e = erfinder(z);
    const anderer = leute.find((s) => s.id !== e)!.id;
    expect(versuch(z, { typ: 'erfinden', spieler: anderer, text: 'Quatsch mit Soße' }).ok).toBe(
      false,
    );
    expect(versuch(z, { typ: 'erfinden', spieler: e, text: '   ' }).ok).toBe(false);
    expect(versuch(z, { typ: 'waehlen', spieler: anderer, option: 0 }).ok).toBe(false);
    const w = tu(z, { typ: 'erfinden', spieler: e, text: 'Ein Stein, der leuchtet' });
    expect(versuch(w, { typ: 'waehlen', spieler: e, option: 0 }).ok).toBe(false);
    expect(versuch(w, { typ: 'waehlen', spieler: anderer, option: 3 }).ok).toBe(false);
  });

  it('geht weiter, wenn der Erfinder oder der letzte Wähler die Partie verlässt', () => {
    const z = neu();
    const e = erfinder(z);
    const ohne = spiel.spielerEntfernt(z, e, k).zustand;
    expect(ohne.schritt).toBe('waehlen');
    expect(ohne.optionen.some((o) => o.art === 'erfunden')).toBe(false);
    let w = tu(z, { typ: 'erfinden', spieler: e, text: 'Ein Stein, der leuchtet' });
    const [a, b, c] = spiel.schritt(w).offen as string[];
    w = tu(w, { typ: 'waehlen', spieler: a!, option: 0 });
    w = tu(w, { typ: 'waehlen', spieler: b!, option: 0 });
    expect(spiel.spielerEntfernt(w, c!, k).zustand.schritt).toBe('aufloesung');
  });

  it('endet nach dem letzten Begriff; ab 6 Spielern am einen Handy und in der Lobby 2 Begriffe', () => {
    let z = neu([petrichor]);
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: erfinder(z) });
    for (const w of spiel.schritt(z).offen) z = tu(z, { typ: 'zeitAbgelaufen', spieler: w });
    z = tu(z, { typ: 'weiter' });
    expect(spiel.fertig(z)).toBe(true);
    expect(begriffeAnzahl(5, 'einHandy')).toBe(3);
    expect(begriffeAnzahl(6, 'einHandy')).toBe(2);
    expect(begriffeAnzahl(3, 'lobby')).toBe(2);
    expect(begriffeAnzahl(8, 'lobby')).toBe(2);
  });
});

describe('Erfundene Wahrheit in der Lobby', () => {
  const start = () =>
    spiel.start({ spieler: leute, modus: 'lobby' }, [petrichor, zweiter], new Zufall(3));
  const text = (wert: unknown) => JSON.stringify(wert);

  it('lässt erst den Erfinder schreiben, dann alle anderen gleichzeitig wählen', () => {
    let z = start();
    const e = erfinder(z);
    const andere = leute.map((s) => s.id).filter((id) => id !== e);
    expect(ansicht(z).offen).toEqual([e]);
    expect(spiel.zug!(z, e)).toEqual({ name: 'erfinden-0', timerMs: EW.erfindenMs });
    for (const id of andere) expect(spiel.zug!(z, id)).toBeNull();

    z = tu(z, { typ: 'erfinden', spieler: e, text: 'Ein Stein, der im Dunkeln leuchtet' });
    expect(ansicht(z).offen).toEqual(andere);
    expect(spiel.zug!(z, e)).toBeNull();
    for (const id of andere) {
      expect(spiel.zug!(z, id)).toEqual({ name: 'waehlen-0', timerMs: EW.waehlenMs });
    }
    // Die Reihenfolge ist egal: Der Letzte darf zuerst wählen.
    z = tu(z, { typ: 'waehlen', spieler: andere[2]!, option: 0 });
    expect(spiel.zug!(z, andere[2]!)).toBeNull();
    expect(ansicht(z).offen).toEqual([andere[0], andere[1]]);
    z = tu(z, { typ: 'waehlen', spieler: andere[0]!, option: 1 });
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: andere[1]! });
    expect(z.schritt).toBe('aufloesung');
    expect(ansicht(z).offen).toEqual([]);
    for (const s of leute) expect(spiel.zug!(z, s.id)).toBeNull();
  });

  it('gibt die wahre Bedeutung nur dem Erfinder, und nur solange er schreibt', () => {
    let z = start();
    const e = erfinder(z);
    const anderer = leute.find((s) => s.id !== e)!.id;
    const seins = spiel.lokal!(z, e);
    expect(seins.begriffe[0]!.antwort).toBe(petrichor.antwort);
    expect(seins.begriffe[0]!.aliase).toEqual(petrichor.aliase);
    // Köder, Erklärung und der nächste Begriff bleiben auch für ihn beim Host.
    expect(text(seins)).not.toContain('Knistern');
    expect(text(seins)).not.toContain('Götterblut');
    expect(text(seins)).not.toContain('Zweitwort');
    for (const wer of [anderer, null]) {
      const fremd = text(spiel.lokal!(z, wer));
      expect(fremd).not.toContain('Geruch');
      expect(fremd).not.toContain('Regengeruch');
      expect(fremd).not.toContain('Knistern');
      expect(fremd).not.toContain('Zweitwort');
    }
    // Am eigenen Handy ist der Erfinder als Erster dran.
    expect(spiel.schritt(seins).offen).toEqual([e]);

    z = tu(z, { typ: 'erfinden', spieler: e, text: 'Ein Stein, der im Dunkeln leuchtet' });
    expect(spiel.lokal!(z, e).begriffe[0]!.antwort).toBe('');
  });

  it('schickt beim Wählen die drei Texte ohne Herkunft und nur die eigene Wahl', () => {
    let z = start();
    const e = erfinder(z);
    const [a, b] = leute.map((s) => s.id).filter((id) => id !== e) as [string, string];
    z = tu(z, { typ: 'erfinden', spieler: e, text: 'Ein Stein, der im Dunkeln leuchtet' });
    z = tu(z, { typ: 'waehlen', spieler: a, option: index(z, 'wahr') });

    const vonB = spiel.lokal!(z, b);
    expect(vonB.optionen.map((o) => o.text)).toEqual(z.optionen.map((o) => o.text));
    expect(vonB.optionen.map((o) => o.art)).toEqual(['koeder', 'koeder', 'koeder']);
    expect(vonB.wahlen).toEqual({});
    expect(vonB.mischungen).toEqual([
      [0, 1, 2],
      [0, 1, 2],
    ]);
    // B ist am eigenen Handy als Nächster dran, auch wenn er in der Runde weiter hinten sitzt.
    expect(spiel.schritt(vonB).offen[0]).toBe(b);
    expect(spiel.lokal!(z, a).wahlen).toEqual({ [a]: index(z, 'wahr') });

    // Der Erfinder erkennt seine eigene Erfindung wieder, mehr nicht.
    const vomErfinder = spiel.lokal!(z, e);
    expect(vomErfinder.optionen.filter((o) => o.art === 'erfunden').map((o) => o.text)).toEqual([
      'Ein Stein, der im Dunkeln leuchtet',
    ]);
    expect(vomErfinder.optionen.some((o) => o.art === 'wahr')).toBe(false);
    expect(vomErfinder.wahlen).toEqual({});
    // Zuschauer sehen die Texte, aber weder Herkunft noch Wahlen.
    const zuschauer = spiel.lokal!(z, null);
    expect(zuschauer.optionen.map((o) => o.art)).toEqual(['koeder', 'koeder', 'koeder']);
    expect(zuschauer.wahlen).toEqual({});
  });

  it('deckt in der Auflösung Herkunft, Wahlen und Erklärung für alle auf', () => {
    let z = start();
    const e = erfinder(z);
    z = tu(z, { typ: 'erfinden', spieler: e, text: 'Ein Stein, der im Dunkeln leuchtet' });
    for (const w of spiel.schritt(z).offen) {
      z = tu(z, { typ: 'waehlen', spieler: w, option: index(z, 'erfunden') });
    }
    expect(z.schritt).toBe('aufloesung');
    for (const wer of [e, leute.find((s) => s.id !== e)!.id, null]) {
      const l = spiel.lokal!(z, wer);
      expect(ansicht(l).aufgedeckt).toEqual(ansicht(z).aufgedeckt);
      expect(l.optionen).toEqual(z.optionen);
      // Der nächste Begriff bleibt beim Host.
      expect(text(l)).not.toContain('Zweitwort');
    }
  });
});
