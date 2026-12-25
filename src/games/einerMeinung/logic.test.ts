import type { BasisAktion } from '../../engine/minispiel';
import { EINER_MEINUNG } from '../../engine/scoring';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import { Zufall } from '../../engine/zufall';
import type { Frage } from './inhalt';
import {
  ansicht,
  chipsFuer,
  eigeneAntwort,
  einerMeinung,
  type EinerMeinungAktion,
  type EinerMeinungZustand,
  fragenAnzahl,
  gleicheAntwort,
  type Gruppe,
  gruppiere,
  legeZusammen,
  postenFuer,
  schreibweisen,
} from './logic';

type Aktion = EinerMeinungAktion | BasisAktion;
const tanke: Frage = {
  id: 'eim-000001',
  frage: 'Was kauft man nachts an der Tanke?',
  synonyme: [
    ['Zigaretten', 'Kippen', 'Tabak'],
    ['Bier', 'Pils', 'Dosenbier'],
    ['Chips', 'Kartoffelchips'],
  ],
};
const zoo: Frage = {
  id: 'eim-000002',
  frage: 'Welches Tier will jeder im Zoo sehen?',
  synonyme: [],
};
const leute = spielerListe(5);
const ids = leute.map((s) => s.id);
const neu = (fragen: Frage[] = [tanke, zoo, tanke]) =>
  einerMeinung.start({ spieler: leute, modus: 'einHandy' }, fragen, new Zufall(1));
const k = kontext(leute);
const versuch = (z: EinerMeinungZustand, a: Aktion) => einerMeinung.reduce(z, a, k);
const tu = (z: EinerMeinungZustand, a: Aktion) => ok(versuch(z, a));
/** Alle schreiben nacheinander; null = „Weiß nichts“. */
const alle = (z: EinerMeinungZustand, texte: (string | null)[]) => {
  let r: { zustand: EinerMeinungZustand; chips?: Record<string, number> } = { zustand: z };
  texte.forEach((text, i) => {
    const spieler = ids[i]!;
    r = tu(
      r.zustand,
      text === null ? { typ: 'zeitAbgelaufen', spieler } : { typ: 'schreiben', spieler, text },
    );
  });
  return r;
};

describe('Einer Meinung (SPEC 6.13)', () => {
  it('erkennt gleiche Antworten: Schreibweise, Tippfehler, Artikel und Synonym-Listen', () => {
    expect(gleicheAntwort('Zigaretten', 'zigaretten', tanke)).toBe(true);
    expect(gleicheAntwort('Zigarretten', 'Zigaretten', tanke)).toBe(true);
    expect(gleicheAntwort('Kippen', 'Tabak', tanke)).toBe(true);
    expect(gleicheAntwort('ein Bier', 'Pils', tanke)).toBe(true);
    expect(gleicheAntwort('Bier', 'Chips', tanke)).toBe(false);
    expect(gleicheAntwort('Kaugummi', 'Kondome', tanke)).toBe(false);
  });

  it('fasst Eingaben zu Karten zusammen, die häufigste Schreibweise steht vorne', () => {
    const gruppen = gruppiere(
      { s1: 'Kippen', s2: 'Zigaretten', s3: 'Zigaretten', s4: 'Bier', s5: null },
      ids,
      tanke,
    );
    expect(gruppen).toEqual([
      {
        anzeige: 'Zigaretten',
        spieler: ['s1', 's2', 's3'],
        texte: ['Kippen', 'Zigaretten', 'Zigaretten'],
      },
      { anzeige: 'Bier', spieler: ['s4'], texte: ['Bier'] },
    ]);
  });

  it('gibt +50 pro anderem Spieler in derselben Gruppe', () => {
    const gruppen = [
      { anzeige: 'A', spieler: ['s1', 's2', 's3'], texte: [] },
      { anzeige: 'B', spieler: ['s4'], texte: [] },
    ];
    expect(chipsFuer(gruppen)).toEqual({ s1: 100, s2: 100, s3: 100 });
    // Ab 5 anderen mit derselben Antwort greift der Deckel: 5 × 50 = 250 → 200.
    const sechs: Gruppe[] = [
      {
        anzeige: 'Bier',
        spieler: ['a', 'b', 'c', 'd', 'e', 'f'],
        texte: ['Bier', 'Bier', 'Bier', 'Bier', 'Bier', 'Bier'],
      },
    ];
    expect(chipsFuer(sechs).a).toBe(200);
    expect(postenFuer(sechs).a).toEqual([
      { art: 'gleicheAntwort', betrag: 250, anzahl: 5 },
      { art: 'hoechstens', betrag: -50, anzahl: 200 },
    ]);
  });

  it('legt Karten zusammen; die Zielkarte behält ihren Namen', () => {
    const gruppen = [
      { anzeige: 'Löwe', spieler: ['s1'], texte: ['Löwe'] },
      { anzeige: 'Elefant', spieler: ['s2', 's3'], texte: ['Elefant', 'Elefant'] },
      { anzeige: 'Panda', spieler: ['s4'], texte: ['Panda'] },
    ];
    expect(legeZusammen(gruppen, 0, 2)).toEqual([
      gruppen[1],
      { anzeige: 'Panda', spieler: ['s4', 's1'], texte: ['Panda', 'Löwe'] },
    ]);
  });

  it('hält Spider-Man und Superman auseinander, auch mit Tippfehlern (Meldung des Nutzers 22.12.2026)', () => {
    const helden: Frage = {
      id: 'eim-000132',
      frage: 'Welchen Superhelden kennt jedes Kind?',
      synonyme: [
        ['Spider-Man', 'Spinnenmann'],
        ['Superman', 'Supermann'],
      ],
    };
    for (const spinne of ['Spider-Man', 'spinnenmann', 'Spiderman', 'Spidermann']) {
      for (const super_ of ['Superman', 'Supermann', 'superman']) {
        expect([spinne, super_, gleicheAntwort(spinne, super_, helden)]).toEqual([
          spinne,
          super_,
          false,
        ]);
      }
    }
    const gruppen = gruppiere(
      { s1: 'Superman', s2: 'Spider-Man', s3: 'spinnenmann', s4: 'Supermann' },
      ids,
      helden,
    );
    expect(gruppen.map((g) => [g.anzeige, g.spieler])).toEqual([
      ['Superman', ['s1', 's4']],
      ['Spider-Man', ['s2', 's3']],
    ]);
  });

  it('benennt beim Zusammenlegen nichts um: Die Karte zeigt alle Schreibweisen, jeder behält seine Antwort', () => {
    const gruppen = [
      { anzeige: 'Spider-Man', spieler: ['s2', 's3'], texte: ['Spider-Man', 'spinnenmann'] },
      { anzeige: 'Superman', spieler: ['s1'], texte: ['Superman'] },
    ];
    const [karte] = legeZusammen(gruppen, 0, 1);
    expect(schreibweisen(karte!)).toEqual(['Superman', 'Spider-Man', 'spinnenmann']);
    expect(eigeneAntwort(karte!, 's1')).toBe('Superman');
    expect(eigeneAntwort(karte!, 's2')).toBe('Spider-Man');
    expect(eigeneAntwort(karte!, 's3')).toBe('spinnenmann');
    // Gleiche Schreibweisen stehen nur einmal da.
    expect(
      schreibweisen({ anzeige: 'Bier', spieler: ['s1', 's2'], texte: ['bier', 'Bier'] }),
    ).toEqual(['Bier']);
  });

  it('läuft ab: geheim schreiben, zusammenlegen, auflösen mit Chips, nächste Frage', () => {
    let z = neu();
    expect(einerMeinung.schritt(z)).toMatchObject({ offen: ids, geheim: true, timerMs: 60_000 });
    // Fremde Eingaben bleiben geheim, solange noch jemand schreibt.
    z = tu(z, { typ: 'schreiben', spieler: 's1', text: 'Kippen' }).zustand;
    expect(ansicht(z).karten).toEqual([]);
    expect(JSON.stringify(ansicht(z))).not.toContain('Kippen');
    const r = alle(neu(), ['Kippen', 'Zigaretten', 'Bier', 'Kaugummi', 'Dosenbier']);
    z = r.zustand;
    expect(z.schritt).toBe('zusammenlegen');
    expect(r.chips).toBeUndefined();
    expect(einerMeinung.schritt(z)).toMatchObject({ offen: [], timerMs: 45_000 });
    expect(ansicht(z).karten.map((g) => g.anzeige)).toEqual(['Kippen', 'Bier', 'Kaugummi']);
    // „Kaugummi“ gehört für die Runde zu „Bier“ (nur zum Testen).
    z = tu(z, { typ: 'zusammenlegen', von: 2, nach: 1 }).zustand;
    expect(ansicht(z).veraendert).toBe(true);
    const ende = tu(z, { typ: 'festlegen' });
    expect(ende.zustand.schritt).toBe('aufloesung');
    expect(ende.chips).toEqual({ s1: 50, s2: 50, s3: 100, s4: 100, s5: 100 });
    // Größte Gruppe zuerst.
    expect(ansicht(ende.zustand).karten[0]?.anzeige).toBe('Bier');
    z = tu(ende.zustand, { typ: 'weiter' }).zustand;
    expect(z).toMatchObject({ schritt: 'schreiben', index: 1, eingaben: {}, gruppen: [] });
  });

  it('setzt zusammengelegte Karten zurück und löst nach Zeitablauf auf', () => {
    let z = alle(neu(), ['Bier', 'Chips', 'Kippen', null, null]).zustand;
    z = tu(z, { typ: 'zusammenlegen', von: 0, nach: 1 }).zustand;
    expect(ansicht(z).karten).toHaveLength(2);
    z = tu(z, { typ: 'zuruecksetzen' }).zustand;
    expect(ansicht(z).karten).toHaveLength(3);
    expect(ansicht(z).veraendert).toBe(false);
    const r = tu(z, { typ: 'zeitAbgelaufen', spieler: 's1' });
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(r.chips).toEqual({});
    expect(ansicht(r.zustand).ohneAntwort).toEqual(['s4', 's5']);
  });

  it('überspringt das Zusammenlegen, wenn es weniger als 2 Karten gibt', () => {
    const r = alle(neu(), ['Bier', 'Pils', 'bier', null, 'Dosenbier']);
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(r.chips).toEqual({ s1: 150, s2: 150, s3: 150, s5: 150 });
    const leer = alle(neu(), [null, null, null, null, null]);
    expect(leer.zustand.schritt).toBe('aufloesung');
    expect(leer.chips).toEqual({});
  });

  it('löst auf, sobald alles auf einer Karte liegt', () => {
    let z = alle(neu(), ['Bier', 'Chips', null, null, null]).zustand;
    const r = tu(z, { typ: 'zusammenlegen', von: 1, nach: 0 });
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(r.chips).toEqual({ s1: 50, s2: 50 });
    z = r.zustand;
    expect(z.bilanz).toEqual({ s1: 50, s2: 50 });
  });

  it('weist doppelte, leere, zu lange und falsche Eingaben ab', () => {
    let z = neu();
    expect(versuch(z, { typ: 'schreiben', spieler: 's1', text: '  ' })).toMatchObject({
      ok: false,
    });
    z = tu(z, { typ: 'schreiben', spieler: 's1', text: 'x'.repeat(50) }).zustand;
    expect(z.eingaben.s1).toHaveLength(EINER_MEINUNG.maxZeichen);
    expect(versuch(z, { typ: 'schreiben', spieler: 's1', text: 'Bier' })).toMatchObject({
      ok: false,
    });
    expect(versuch(z, { typ: 'festlegen' })).toMatchObject({ ok: false });
    expect(versuch(z, { typ: 'weiter' })).toMatchObject({ ok: false });
    const zl = alle(neu(), ['Bier', 'Chips', null, null, null]).zustand;
    expect(versuch(zl, { typ: 'zusammenlegen', von: 0, nach: 0 })).toMatchObject({ ok: false });
    expect(versuch(zl, { typ: 'zusammenlegen', von: 0, nach: 5 })).toMatchObject({ ok: false });
  });

  it('gibt bei jeder Frage wieder Chips, höchstens +200 pro Frage', () => {
    const viele = spielerListe(12);
    let z = einerMeinung.start(
      { spieler: viele, modus: 'lobby' },
      [tanke, tanke, tanke],
      new Zufall(1),
    );
    let summe = 0;
    for (let f = 0; f < 3; f += 1) {
      let r: { zustand: EinerMeinungZustand; chips?: Record<string, number> } = { zustand: z };
      for (const s of viele) {
        r = tu(r.zustand, { typ: 'schreiben', spieler: s.id, text: 'Bier' });
      }
      summe += r.chips?.[viele[0]!.id] ?? 0;
      z = tu(r.zustand, { typ: 'weiter' }).zustand;
    }
    // 12 gleiche Antworten: 11 × 50 = 550, gedeckelt auf +200 pro Frage, dreimal.
    expect(summe).toBe(3 * EINER_MEINUNG.hoechstensProFrage);
    expect(z.schritt).toBe('fertig');
  });

  it('hat ab 6 Spielern nur 2 Fragen, am einen Handy und in der Lobby', () => {
    expect(fragenAnzahl(5, 'einHandy')).toBe(3);
    expect(fragenAnzahl(6, 'einHandy')).toBe(2);
    expect(fragenAnzahl(5, 'lobby')).toBe(3);
    expect(fragenAnzahl(6, 'lobby')).toBe(2);
    expect(fragenAnzahl(12, 'lobby')).toBe(2);
    expect(einerMeinung.inhaltsbedarf(8, 'lobby')).toBe(2);
    expect(einerMeinung.inhaltsbedarf(8, 'einHandy')).toBe(2);
  });

  it('wertet aus, wenn der letzte Offene entfernt wird; seine Antwort fällt weg', () => {
    let z = neu();
    z = tu(z, { typ: 'schreiben', spieler: 's1', text: 'Bier' }).zustand;
    z = tu(z, { typ: 'schreiben', spieler: 's2', text: 'Pils' }).zustand;
    z = tu(z, { typ: 'schreiben', spieler: 's3', text: 'Chips' }).zustand;
    z = tu(z, { typ: 'schreiben', spieler: 's4', text: 'Kippen' }).zustand;
    const r = einerMeinung.spielerEntfernt(z, 's5', k);
    expect(r.zustand.schritt).toBe('zusammenlegen');
    expect(ansicht(r.zustand).karten).toHaveLength(3);
    const r2 = einerMeinung.spielerEntfernt(r.zustand, 's3', k);
    const r3 = einerMeinung.spielerEntfernt(r2.zustand, 's4', k);
    expect(r3.zustand.schritt).toBe('aufloesung');
    expect(r3.chips).toEqual({ s1: 50, s2: 50 });
  });

  it('zählt für die Statistik, mit wie vielen man einer Meinung war', () => {
    let z = alle(neu([tanke]), ['Bier', 'Pils', 'Bier', 'Chips', 'Chips']).zustand;
    z = tu(z, { typ: 'festlegen' }).zustand;
    z = tu(z, { typ: 'weiter' }).zustand;
    expect(einerMeinung.fertig(z)).toBe(true);
    expect(einerMeinung.statistik(z)).toEqual({
      s1: { gleicheMeinung: 2 },
      s2: { gleicheMeinung: 2 },
      s3: { gleicheMeinung: 2 },
      s4: { gleicheMeinung: 1 },
      s5: { gleicheMeinung: 1 },
    });
  });

  it('schickt in der Lobby keinem Handy fremde Eingaben, solange geschrieben wird', () => {
    let z = einerMeinung.start({ spieler: leute, modus: 'lobby' }, [tanke, zoo], new Zufall(1));
    z = tu(z, { typ: 'schreiben', spieler: 's1', text: 'Kaugummi' }).zustand;
    const lokal = einerMeinung.lokal!(z, 's2') as EinerMeinungZustand;
    expect(JSON.stringify(lokal)).not.toContain('Kaugummi');
    expect(lokal.fragen[1]?.frage).toBe(tanke.frage);
  });

  describe('in der Lobby (DECISIONS.md „Einer Meinung in der Lobby“)', () => {
    const lobby = () =>
      einerMeinung.start({ spieler: leute, modus: 'lobby' }, [tanke, zoo, tanke], new Zufall(1));
    const geschrieben = () => alle(lobby(), ['Kippen', 'Bier', 'Tabak', 'Chips', null]).zustand;

    it('lässt alle gleichzeitig schreiben, jeder mit eigener Frist', () => {
      let z = lobby();
      for (const id of ids) {
        expect(einerMeinung.zug!(z, id)).toEqual({
          name: 'schreiben-0',
          timerMs: EINER_MEINUNG.schreibenMs,
        });
      }
      // Noch kein Countdown für alle: Der beginnt erst mit dem Zusammenlegen.
      expect(einerMeinung.ablauf!(z)).toBeNull();
      z = tu(z, { typ: 'schreiben', spieler: 's3', text: 'Bier' }).zustand;
      expect(einerMeinung.zug!(z, 's3')).toBeNull();
      expect(ansicht(z).offen).toEqual(['s1', 's2', 's4', 's5']);
    });

    it('zeigt beim Zusammenlegen einen Countdown für alle, niemand hat einen eigenen Zug', () => {
      const z = geschrieben();
      expect(z.schritt).toBe('zusammenlegen');
      expect(einerMeinung.ablauf!(z)).toEqual({
        name: 'zusammenlegen-0',
        timerMs: EINER_MEINUNG.zusammenlegenMs,
      });
      for (const id of ids) expect(einerMeinung.zug!(z, id)).toBeNull();
      expect(ansicht(z).offen).toEqual([]);
      // Für alle sichtbar: die Karten, wie die App sie zusammengefasst hat.
      const fuerAlle = einerMeinung.lokal!(z, null) as EinerMeinungZustand;
      expect(fuerAlle.gruppen.map((g) => g.anzeige)).toEqual(['Kippen', 'Bier', 'Chips']);
    });

    it('löst auf, wenn der Countdown des Hosts um ist („weiter“)', () => {
      const z = tu(geschrieben(), { typ: 'zusammenlegen', von: 2, nach: 1 }).zustand;
      const r = tu(z, { typ: 'weiter' });
      expect(r.zustand.schritt).toBe('aufloesung');
      // Kippen/Tabak (s1, s3) und Bier mit Chips (s2, s4): je +30.
      expect(r.chips).toEqual({ s1: 50, s3: 50, s2: 50, s4: 50 });
      expect(einerMeinung.ablauf!(r.zustand)).toBeNull();
      // Von der Auflösung führt „weiter“ wie immer zur nächsten Frage.
      expect(tu(r.zustand, { typ: 'weiter' }).zustand).toMatchObject({
        schritt: 'schreiben',
        index: 1,
      });
    });

    it('lässt kein Handy das Zusammenlegen mit „Zeit abgelaufen“ beenden', () => {
      const z = geschrieben();
      expect(versuch(z, { typ: 'zeitAbgelaufen', spieler: 's2' })).toEqual({
        ok: false,
        grund: 'falscher-schritt',
      });
    });

    it('beginnt bei jeder Frage einen neuen Countdown', () => {
      let z = tu(tu(geschrieben(), { typ: 'festlegen' }).zustand, { typ: 'weiter' }).zustand;
      z = alle(z, ['Affe', 'Löwe', 'Panda', 'Affe', 'Löwe']).zustand;
      expect(einerMeinung.ablauf!(z)?.name).toBe('zusammenlegen-1');
    });
  });

  it('am einen Handy gibt es keinen Countdown beim Host, und „weiter“ löst dort nicht auf', () => {
    const z = alle(neu(), ['Kippen', 'Bier', 'Tabak', 'Chips', null]).zustand;
    expect(z.schritt).toBe('zusammenlegen');
    expect(einerMeinung.ablauf!(z)).toBeNull();
    expect(versuch(z, { typ: 'weiter' })).toEqual({ ok: false, grund: 'falscher-schritt' });
    expect(tu(z, { typ: 'zeitAbgelaufen', spieler: 's1' }).zustand.schritt).toBe('aufloesung');
  });
});
