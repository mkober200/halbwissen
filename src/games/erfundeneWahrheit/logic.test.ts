import type { BasisAktion } from '../../engine/minispiel';
import { ERFUNDENE_WAHRHEIT as EW } from '../../engine/scoring';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { Begriff } from './inhalt';
import {
  glaetteErfindung,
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
/** Ein Wort je Schreiber, jedes mit eigenem Namen und eigener Wahrheit. */
const wort = (n: number): Begriff => ({
  ...petrichor,
  id: `ew-00000${n}`,
  begriff: `Wort${n}`,
  antwort: `Die wahre Bedeutung von Wort ${n} ist Nummer${n}`,
  aliase: [],
});
const vier = [1, 2, 3, 4].map(wort);
const leute = spielerListe(4);
const k = kontext(leute);
const ERF = 'Ein Stein, der im Dunkeln leuchtet';
const neu = (
  begriffe: Begriff[] = vier,
  spieler = leute,
  modus: 'einHandy' | 'lobby' = 'einHandy',
) => spiel.start({ spieler, modus }, begriffe, new Zufall(3));
const versuch = (z: Z, a: Aktion, kx = k) => spiel.reduce(z, a, kx);
const tu = (z: Z, a: Aktion, kx = k) => ok(versuch(z, a, kx)).zustand;
/** Index der Bedeutung mit dieser Art. */
const index = (z: Z, art: string) => z.optionen.findIndex((o) => o.art === art);
/** Alle offenen Schreiber geben eine Erfindung ab. */
const alleSchreiben = (z: Z, kx = k) => {
  let n = 0;
  while (z.schritt === 'erfinden') {
    const s = spiel.schritt(z).offen[0]!;
    n += 1;
    z = tu(z, { typ: 'erfinden', spieler: s, text: `${ERF} (${n})` }, kx);
  }
  return z;
};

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
    // „ein“ ist ein Füllwort wie „eine“ (Lobby-Test 25.12., A6).
    const krach = {
      ...petrichor,
      antwort: 'Ein Krach, ein Durcheinander oder Skandal',
      aliase: [],
    };
    expect(zuNah('Ein Krach oder Skandal', krach)).toBe(true);
    expect(zuNah('Ein Tanz aus Polen', krach)).toBe(false);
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

  it('gibt jedem Schreiber ein eigenes Wort; am einen Handy höchstens 4, in der Lobby alle', () => {
    expect(begriffeAnzahl(3, 'einHandy')).toBe(3);
    expect(begriffeAnzahl(4, 'einHandy')).toBe(4);
    expect(begriffeAnzahl(12, 'einHandy')).toBe(4);
    expect(begriffeAnzahl(3, 'lobby')).toBe(3);
    expect(begriffeAnzahl(12, 'lobby')).toBe(12);
    const z = neu();
    expect(new Set(z.erfinder).size).toBe(4);
    expect(z.schritt).toBe('erfinden');
    // Am einen Handy reihum: alle vier sind offen, das Handy geht der Reihe nach.
    expect(spiel.schritt(z)).toMatchObject({ geheim: true, timerMs: EW.erfindenMs });
    expect([...spiel.schritt(z).offen].sort()).toEqual([...z.erfinder].sort());
    // Jeder sieht nur die Wahrheit seines eigenen Worts.
    z.erfinder.forEach((id, j) => {
      expect(spiel.privat(z, id)).toEqual({
        begriff: vier[j]!.begriff,
        wahreBedeutung: vier[j]!.antwort,
      });
    });
    // Mit 6 Spielern am einen Handy schreiben 4, zwei raten nur.
    const sechs = spielerListe(6);
    const z6 = neu([1, 2, 3, 4].map(wort), sechs);
    expect(spiel.schritt(z6).offen).toHaveLength(4);
    const nicht = sechs.map((s) => s.id).filter((id) => !z6.erfinder.includes(id));
    expect(nicht).toHaveLength(2);
    for (const id of nicht) expect(spiel.privat(z6, id)).toEqual({});
  });

  it('läuft ab: alle schreiben, dann jedes Wort durchgehen, jeder Tipp und jeder Reingelegte +50', () => {
    let z = neu();
    const [e1, e2] = z.erfinder as [string, string];
    // Zu nah an der eigenen Wahrheit: abgelehnt.
    expect(versuch(z, { typ: 'erfinden', spieler: e1, text: vier[0]!.antwort }).ok).toBe(false);
    z = tu(z, { typ: 'erfinden', spieler: e1, text: ERF });
    expect(spiel.schritt(z).offen).not.toContain(e1);
    // Zweimal schreiben geht nicht.
    expect(versuch(z, { typ: 'erfinden', spieler: e1, text: 'Noch etwas anderes' }).ok).toBe(false);
    z = alleSchreiben(z);
    expect(z.schritt).toBe('waehlen');
    expect(z.index).toBe(0);
    expect(z.optionen.find((o) => o.art === 'erfunden')?.text).toBe(ERF);
    const waehler = spiel.schritt(z).offen;
    expect(waehler).toHaveLength(3);
    expect(waehler).not.toContain(e1);
    expect(spiel.schritt(z)).toMatchObject({ geheim: true, timerMs: EW.waehlenMs });
    const [a, b, c] = waehler as [string, string, string];
    z = tu(z, { typ: 'waehlen', spieler: a, option: index(z, 'wahr') });
    z = tu(z, { typ: 'waehlen', spieler: b, option: index(z, 'erfunden') });
    const r = ok(versuch(z, { typ: 'waehlen', spieler: c, option: index(z, 'koeder') }));
    expect(r.zustand.schritt).toBe('aufloesung');
    // Köder bringt niemandem etwas.
    expect(r.chips).toEqual({ [a]: 50, [e1]: 50 });
    expect(EW.wahr).toBe(50);
    expect(EW.reingelegt).toBe(50);
    const auf = ansicht(r.zustand).aufgedeckt!;
    expect(auf.arten.slice().sort()).toEqual(['erfunden', 'koeder', 'wahr']);
    expect(auf.wer[index(r.zustand, 'koeder')]).toEqual([c]);
    expect(auf.erklaerung).toBe(petrichor.erklaerung);
    // Nächstes Wort: gleich wählen, ohne neues Schreiben.
    const weiter = tu(r.zustand, { typ: 'weiter' });
    expect(weiter.schritt).toBe('waehlen');
    expect(weiter.index).toBe(1);
    expect(ansicht(weiter).erfinderId).toBe(e2);
    expect(ansicht(weiter).begriff).toBe('Wort2');
    expect(spiel.schritt(weiter).offen).not.toContain(e2);
  });

  it('endet nach dem letzten Wort', () => {
    let z = alleSchreiben(neu());
    for (let i = 0; i < 4; i += 1) {
      expect(z.schritt).toBe('waehlen');
      for (const w of spiel.schritt(z).offen) z = tu(z, { typ: 'zeitAbgelaufen', spieler: w });
      z = tu(z, { typ: 'weiter' });
    }
    expect(spiel.fertig(z)).toBe(true);
    // Beim Schreiben bleibt die Zeile oben leer (alle arbeiten an ihrem eigenen Wort), danach nicht.
    expect(spiel.durchgang!(neu())).toEqual({
      art: 'begriffe',
      nummer: 1,
      anzahl: 4,
      still: true,
    });
    expect(spiel.durchgang!(alleSchreiben(neu()))).toEqual({
      art: 'begriffe',
      nummer: 1,
      anzahl: 4,
    });
  });

  it('verrät weder Wahrheiten noch Erfindungen, bevor sie dran sind', () => {
    let z = neu();
    const offen0 = JSON.stringify(spiel.oeffentlich(z));
    for (const b of vier) {
      expect(offen0).not.toContain(b.antwort);
      expect(offen0).not.toContain(b.begriff);
    }
    z = alleSchreiben(z);
    const w = spiel.schritt(z).offen[0]!;
    z = tu(z, { typ: 'waehlen', spieler: w, option: 1 });
    const offen = JSON.stringify(spiel.oeffentlich(z));
    expect(offen).not.toContain('"wahr"');
    expect(offen).not.toContain('"erfunden"');
    // Die Erfindungen der späteren Wörter bleiben geheim.
    for (const j of ['1', '2', '3']) expect(offen).not.toContain(z.erfindungen[j]!);
    for (const s of spiel.geheimeSchluessel) expect(offen).not.toContain(`"${s}"`);
    expect(ansicht(z).bedeutungen).toHaveLength(3);
    expect(ansicht(z).aufgedeckt).toBeNull();
  });

  it('ohne Erfindung: zwei Köder, der Schreiber bekommt nichts', () => {
    let z = neu();
    const e = z.erfinder[0]!;
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: e });
    z = alleSchreiben(z);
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

  it('zahlt dem Schreiber jeden Reingefallenen, ohne Obergrenze', () => {
    const viele = spielerListe(9);
    const kv = kontext(viele);
    let z = spiel.start({ spieler: viele, modus: 'lobby' }, [petrichor], new Zufall(1));
    const e = spiel.schritt(z).offen[0]!;
    z = tu(z, { typ: 'erfinden', spieler: e, text: ERF }, kv);
    let r: { zustand: Z; chips?: Record<string, number> } = { zustand: z };
    for (const w of spiel.schritt(z).offen) {
      r = ok(
        spiel.reduce(r.zustand, { typ: 'waehlen', spieler: w, option: index(z, 'erfunden') }, kv),
      );
    }
    expect(r.chips).toEqual({ [e]: 8 * EW.reingelegt });
    expect(spiel.posten!(r.zustand)).toEqual({
      [e]: [{ art: 'reingefallen', betrag: 8 * EW.reingelegt, anzahl: 8 }],
    });
  });

  it('zu zwölft in der Lobby: wer alle 11 fremden Wörter errät, bekommt 550', () => {
    const zwoelf = spielerListe(12);
    const kz = kontext(zwoelf);
    const woerter = Array.from({ length: 12 }, (_, i) => wort(i + 1));
    let z = spiel.start({ spieler: zwoelf, modus: 'lobby' }, woerter, new Zufall(5));
    expect(spiel.schritt(z).offen).toHaveLength(12);
    z = alleSchreiben(z, kz);
    let summe = 0;
    while (z.schritt !== 'fertig') {
      for (const w of spiel.schritt(z).offen) {
        const r = ok(
          spiel.reduce(
            z,
            { typ: 'waehlen', spieler: w, option: index(z, w === 's1' ? 'wahr' : 'koeder') },
            kz,
          ),
        );
        z = r.zustand;
        summe += r.chips?.s1 ?? 0;
      }
      z = tu(z, { typ: 'weiter' }, kz);
    }
    expect(summe).toBe(11 * 50);
  });

  it('weist falsche Eingaben ab', () => {
    const fuenf = spielerListe(5);
    const k5 = kontext(fuenf);
    const z = neu(vier, fuenf);
    const nicht = fuenf.find((s) => !z.erfinder.includes(s.id))!.id;
    const e = z.erfinder[0]!;
    expect(versuch(z, { typ: 'erfinden', spieler: nicht, text: 'Quatsch mit Soße' }, k5).ok).toBe(
      false,
    );
    expect(versuch(z, { typ: 'zeitAbgelaufen', spieler: nicht }, k5).ok).toBe(false);
    expect(versuch(z, { typ: 'erfinden', spieler: e, text: '   ' }, k5).ok).toBe(false);
    expect(versuch(z, { typ: 'waehlen', spieler: nicht, option: 0 }, k5).ok).toBe(false);
    expect(versuch(z, { typ: 'weiter' }, k5).ok).toBe(false);
    const w = alleSchreiben(z, k5);
    expect(versuch(w, { typ: 'waehlen', spieler: e, option: 0 }, k5).ok).toBe(false);
    expect(versuch(w, { typ: 'waehlen', spieler: nicht, option: 3 }, k5).ok).toBe(false);
    expect(versuch(w, { typ: 'erfinden', spieler: nicht, text: 'Zu spät' }, k5).ok).toBe(false);
  });

  it('geht weiter, wenn ein Schreiber oder der letzte Wähler die Partie verlässt', () => {
    const z = neu();
    const [e1, e2, e3, e4] = z.erfinder as [string, string, string, string];
    // Drei haben geschrieben, der Letzte geht: Es geht ans Wählen, sein Wort mit zwei Ködern.
    let w = tu(z, { typ: 'erfinden', spieler: e1, text: ERF });
    w = tu(w, { typ: 'erfinden', spieler: e2, text: `${ERF} b` });
    w = tu(w, { typ: 'erfinden', spieler: e3, text: `${ERF} c` });
    const ohne = spiel.spielerEntfernt(w, e4, k).zustand;
    expect(ohne.schritt).toBe('waehlen');
    expect(ohne.index).toBe(0);
    // Der letzte Wähler geht: Auflösung.
    const [a, b] = spiel.schritt(ohne).offen as [string, string];
    expect(spiel.schritt(ohne).offen).toHaveLength(2);
    let v = tu(ohne, { typ: 'waehlen', spieler: a, option: 0 });
    v = spiel.spielerEntfernt(v, b, k).zustand;
    expect(v.schritt).toBe('aufloesung');
    // Bis zu seinem Wort: zwei Köder, und er wählt nicht mit.
    v = tu(v, { typ: 'weiter' });
    for (const s of spiel.schritt(v).offen) v = tu(v, { typ: 'zeitAbgelaufen', spieler: s });
    v = tu(v, { typ: 'weiter' });
    for (const s of spiel.schritt(v).offen) v = tu(v, { typ: 'zeitAbgelaufen', spieler: s });
    v = tu(v, { typ: 'weiter' });
    expect(v.index).toBe(3);
    expect(v.optionen.filter((o) => o.art === 'koeder')).toHaveLength(2);
  });
});

describe('Erfundene Wahrheit am Stück', () => {
  it('lässt erst alle einmal schreiben, bevor jemand ein zweites Mal dran ist', () => {
    const sechs = spielerListe(6);
    const k6 = kontext(sechs);
    const woerter = Array.from({ length: 8 }, (_, i) => wort(i + 1));
    let z = spiel.start({ spieler: sechs, modus: 'einHandy', serie: 2 }, woerter, new Zufall(2));
    expect(z.block).toBe(4);
    const erster = z.erfinder.slice(0, 4);
    const zweiter = z.erfinder.slice(4, 8);
    expect(new Set(erster).size).toBe(4);
    expect(new Set(zweiter).size).toBe(4);
    // Die zwei, die im ersten Block nicht schreiben, schreiben im zweiten.
    for (const s of sechs) {
      if (!erster.includes(s.id)) expect(zweiter).toContain(s.id);
    }
    z = alleSchreiben(z, k6);
    for (let i = 0; i < 4; i += 1) {
      for (const w of spiel.schritt(z).offen) z = tu(z, { typ: 'zeitAbgelaufen', spieler: w }, k6);
      z = tu(z, { typ: 'weiter' }, k6);
    }
    // Neuer Block: wieder erst schreiben, jeder zu seinem neuen Wort.
    expect(z.schritt).toBe('erfinden');
    expect(z.index).toBe(4);
    expect([...spiel.schritt(z).offen].sort()).toEqual([...zweiter].sort());
    zweiter.forEach((id, j) => {
      expect(spiel.privat(z, id)).toMatchObject({ wahreBedeutung: woerter[4 + j]!.antwort });
    });
  });

  it('gibt spätere Wörter eines Gegangenen an jemanden, der im Block noch nicht schreibt', () => {
    const sechs = spielerListe(6);
    const woerter = Array.from({ length: 8 }, (_, i) => wort(i + 1));
    const z = spiel.start({ spieler: sechs, modus: 'einHandy', serie: 2 }, woerter, new Zufall(2));
    const geht = z.erfinder[4]!;
    const ohne = spiel.spielerEntfernt(z, geht, kontext(sechs)).zustand;
    expect(ohne.erfinder.slice(4)).not.toContain(geht);
    expect(new Set(ohne.erfinder.slice(4)).size).toBe(4);
  });
});

describe('Erfundene Wahrheit in der Lobby', () => {
  const start = () => neu(vier, leute, 'lobby');
  const text = (wert: unknown) => JSON.stringify(wert);

  it('lässt alle gleichzeitig schreiben, dann alle anderen gleichzeitig wählen', () => {
    let z = start();
    expect([...ansicht(z).offen].sort()).toEqual(leute.map((x) => x.id));
    expect(ansicht(z).schreiber).toEqual(z.erfinder);
    for (const s of leute) {
      expect(spiel.zug!(z, s.id)).toEqual({ name: 'erfinden-0', timerMs: EW.erfindenMs });
    }
    // Die Reihenfolge ist egal: Der Letzte darf zuerst schreiben.
    const [e1, e2, e3, e4] = z.erfinder as [string, string, string, string];
    z = tu(z, { typ: 'erfinden', spieler: e4, text: ERF });
    expect(spiel.zug!(z, e4)).toBeNull();
    expect([...ansicht(z).offen].sort()).toEqual([e1, e2, e3].sort());
    z = tu(z, { typ: 'erfinden', spieler: e2, text: `${ERF} b` });
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: e1 });
    z = tu(z, { typ: 'erfinden', spieler: e3, text: `${ERF} c` });
    expect(z.schritt).toBe('waehlen');
    const andere = leute.map((s) => s.id).filter((id) => id !== e1);
    expect(ansicht(z).offen).toEqual(andere);
    expect(spiel.zug!(z, e1)).toBeNull();
    for (const id of andere) {
      expect(spiel.zug!(z, id)).toEqual({ name: 'waehlen-0', timerMs: EW.waehlenMs });
    }
    z = tu(z, { typ: 'waehlen', spieler: andere[2]!, option: 0 });
    z = tu(z, { typ: 'waehlen', spieler: andere[0]!, option: 1 });
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: andere[1]! });
    expect(z.schritt).toBe('aufloesung');
    for (const s of leute) expect(spiel.zug!(z, s.id)).toBeNull();
  });

  it('gibt jedem nur die Wahrheit seines eigenen Worts, und nur solange er schreibt', () => {
    let z = start();
    const [e1, e2] = z.erfinder as [string, string];
    const seins = spiel.lokal!(z, e1);
    expect(seins.begriffe[0]!.begriff).toBe('Wort1');
    expect(seins.begriffe[0]!.antwort).toBe(vier[0]!.antwort);
    // Köder, Erklärung und die Wörter der anderen bleiben beim Host.
    expect(text(seins)).not.toContain('Knistern');
    expect(text(seins)).not.toContain('Götterblut');
    for (const b of vier.slice(1)) {
      expect(text(seins)).not.toContain(b.begriff);
      expect(text(seins)).not.toContain(b.antwort);
    }
    const zuschauer = text(spiel.lokal!(z, null));
    for (const b of vier) expect(zuschauer).not.toContain(b.begriff);
    // Am eigenen Handy ist man selbst als Erster dran.
    expect(spiel.schritt(seins).offen[0]).toBe(e1);

    z = tu(z, { typ: 'erfinden', spieler: e1, text: ERF });
    expect(spiel.lokal!(z, e1).begriffe[0]!.antwort).toBe('');
    expect(spiel.lokal!(z, e1).erfindungen).toEqual({ '0': ERF });
    // Die Erfindung sieht kein anderes Handy.
    expect(text(spiel.lokal!(z, e2))).not.toContain(ERF);
    expect(spiel.lokal!(z, e2).begriffe[1]!.antwort).toBe(vier[1]!.antwort);
  });

  it('schickt die Quelle eines Worts an kein Handy (Vorschlag 40)', () => {
    const mitQuelle = vier.map((b) => ({ ...b, quelle: `Duden „${b.begriff}“` }));
    const z = neu(mitQuelle, leute, 'lobby');
    for (const wer of [z.erfinder[0]!, null]) {
      expect(text(spiel.lokal!(z, wer))).not.toContain('Duden');
    }
  });

  it('schickt beim Wählen die drei Texte ohne Herkunft und nur die eigene Wahl', () => {
    let z = alleSchreiben(start());
    const e = ansicht(z).erfinderId!;
    const [a, b] = leute.map((s) => s.id).filter((id) => id !== e) as [string, string];
    z = tu(z, { typ: 'waehlen', spieler: a, option: index(z, 'wahr') });

    const vonB = spiel.lokal!(z, b);
    expect(vonB.optionen.map((o) => o.text)).toEqual(z.optionen.map((o) => o.text));
    expect(vonB.optionen.map((o) => o.art)).toEqual(['koeder', 'koeder', 'koeder']);
    expect(vonB.wahlen).toEqual({});
    expect(vonB.mischungen).toEqual(vier.map(() => [0, 1, 2]));
    expect(spiel.schritt(vonB).offen[0]).toBe(b);
    expect(spiel.lokal!(z, a).wahlen).toEqual({ [a]: index(z, 'wahr') });
    // Spätere Wörter bleiben auch beim Wählen verdeckt.
    expect(text(vonB)).not.toContain('Wort2');

    const vomErfinder = spiel.lokal!(z, e);
    expect(vomErfinder.optionen.filter((o) => o.art === 'erfunden')).toHaveLength(1);
    expect(vomErfinder.optionen.some((o) => o.art === 'wahr')).toBe(false);
    expect(vomErfinder.wahlen).toEqual({});
    const zuschauer = spiel.lokal!(z, null);
    expect(zuschauer.optionen.map((o) => o.art)).toEqual(['koeder', 'koeder', 'koeder']);
    expect(zuschauer.wahlen).toEqual({});
  });

  it('deckt in der Auflösung Herkunft, Wahlen und Erklärung für alle auf', () => {
    let z = alleSchreiben(start());
    for (const w of spiel.schritt(z).offen) {
      z = tu(z, { typ: 'waehlen', spieler: w, option: index(z, 'erfunden') });
    }
    expect(z.schritt).toBe('aufloesung');
    const e = ansicht(z).erfinderId!;
    for (const wer of [e, leute.find((s) => s.id !== e)!.id, null]) {
      const l = spiel.lokal!(z, wer);
      expect(ansicht(l).aufgedeckt).toEqual(ansicht(z).aufgedeckt);
      expect(l.optionen).toEqual(z.optionen);
      expect(text(l)).not.toContain('Wort2');
    }
  });
});

describe('Erfundene Wahrheit: Erfindung glätten (Lars 25.12.2026)', () => {
  it('ordnet Leerzeichen und Satzzeichen, schreibt groß und lässt den Punkt am Ende weg', () => {
    expect(glaetteErfindung('  ein   alter Hut ,den man trägt.  ')).toBe(
      'Ein alter Hut, den man trägt',
    );
    expect(glaetteErfindung('über die Straße!!')).toBe('Über die Straße');
    expect(glaetteErfindung('EIN ALTER TANZ AUS POLEN!')).toBe('Ein alter tanz aus polen');
    expect(glaetteErfindung('Ein Gerät der NASA')).toBe('Ein Gerät der NASA');
    expect(glaetteErfindung('Wirklich wahr?')).toBe('Wirklich wahr?');
    expect(glaetteErfindung('UFO')).toBe('UFO');
    expect(glaetteErfindung('Zahl 1,5 mal')).toBe('Zahl 1,5 mal');
    expect(glaetteErfindung('   ')).toBe('');
  });
});
