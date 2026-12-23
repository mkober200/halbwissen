import { MINISPIELE, SPIEL_IDS } from '../games';
import { fachgebiet } from '../games/fachgebiet/logic';
import type { FachgebietThema } from '../games/fachgebiet/inhalt';
import { schaetzWette } from '../games/schaetzWette/logic';
import type { SchaetzFrage } from '../games/schaetzWette/inhalt';
import type { SchaetzWetteZustand } from '../games/schaetzWette/logic';
import {
  doppelterEinsatz,
  halbierteZeit,
  JOKER_TYPEN,
  jokerTimer,
  type JokerTyp,
  klauPaare,
  mitGeklautemErgebnis,
  spielChipsOhneWetten,
  nochZiehen,
  teileHaendeAus,
  jokerZusatz,
  verdopple,
} from './joker';
import type { Posten } from './posten';
import {
  aktuellerPlan,
  jokerFensterOffen,
  jokerSperre,
  jokerZiele,
  neuePartie,
  oeffentlicherZustand,
  type PartieAktion,
  type PartieZustand,
  reducePartie,
  vetoKandidaten,
  vetoUebrig,
} from './partie';
import { testInhalte } from './simulation';
import { ok, spielerListe, spieleRunde } from './testhilfen';
import type { Laenge, Modus, NeuerSpieler, SpielId } from './typen';
import { Zufall } from './zufall';

const neu = (anzahl: number): NeuerSpieler[] =>
  Array.from({ length: anzahl }, (_, i) => ({
    id: `s${i + 1}`,
    name: `Spieler ${i + 1}`,
    avatar: null,
  }));

function partie(
  anzahl = 4,
  laenge: Laenge = 'kurz',
  seed = 1,
  modus: Modus = 'einHandy',
  joker = true,
): PartieZustand {
  return ok(
    neuePartie({ modus, laenge, spieler: neu(anzahl), seed, inhalte: testInhalte(), joker }),
  );
}

const tu = (z: PartieZustand, ...aktionen: PartieAktion[]) =>
  aktionen.reduce((stand, aktion) => ok(reducePartie(stand, aktion)), z);

/** Gibt Spieler s1 die gewünschte Karte, damit Tests nicht vom Austeilen abhängen. */
function mitKarte(z: PartieZustand, typ: JokerTyp, id = 's1'): PartieZustand {
  return {
    ...z,
    joker: { ...z.joker, karten: { ...z.joker.karten, [id]: { typ, benutzt: false } } },
  };
}

/** Lobby nach der Freigabe durch den Host; diese Spieler haben schon gezogen. */
function lobbyGezogen(gezogen: string[]): PartieZustand {
  return tu(
    partie(4, 'kurz', 1, 'lobby'),
    { typ: 'jokerVorgestellt' },
    ...gezogen.map((id): PartieAktion => ({ typ: 'jokerZiehen', spieler: id, index: 0 })),
  );
}

/** Setzt das Spiel der aktuellen Runde fest (mit Inhalt aus der Reserve oder dem Plan). */
function mitSpiel(z: PartieZustand, id: SpielId): PartieZustand {
  const alle = [...z.plan, ...z.reserve];
  const eintrag = alle.find((p) => p.id === id)!;
  const alt = z.plan[z.rundeIndex]!;
  return {
    ...z,
    plan: z.plan.map((p, i) => (i === z.rundeIndex ? eintrag : p.id === id ? alt : p)),
    reserve: z.reserve.map((r) => (r.id === id ? alt : r)),
  };
}

describe('Joker austeilen (SPEC 8)', () => {
  it('legt jedem Spieler alle vier Joker verdeckt und gemischt vor', () => {
    const haende = teileHaendeAus(['a', 'b', 'c'], 7);
    for (const hand of Object.values(haende))
      expect([...hand].sort()).toEqual([...JOKER_TYPEN].sort());
    expect(haende).toEqual(teileHaendeAus(['a', 'b', 'c'], 7));
  });

  it('gibt jedem die Karte, die er antippt, und nur einmal', () => {
    let z = partie();
    expect(z.joker.karten).toEqual({});
    expect(nochZiehen(z.joker, ['s1', 's2', 's3', 's4'])).toEqual(['s1', 's2', 's3', 's4']);
    const typ = z.joker.haende['s2']![2]!;
    z = tu(z, { typ: 'jokerZiehen', spieler: 's2', index: 2 });
    expect(z.joker.karten['s2']).toEqual({ typ, benutzt: false });
    expect(reducePartie(z, { typ: 'jokerZiehen', spieler: 's2', index: 1 })).toEqual({
      ok: false,
      grund: 'nicht-offen',
    });
    expect(reducePartie(z, { typ: 'jokerZiehen', spieler: 's1', index: 4 }).ok).toBe(false);
    expect(nochZiehen(z.joker, ['s1', 's2', 's3', 's4'])).toEqual(['s1', 's3', 's4']);
  });

  it('gibt bei „Los geht’s“ allen ohne Joker die erste verdeckte Karte', () => {
    const z = tu(partie(), { typ: 'losGehts' });
    for (const id of ['s1', 's2', 's3', 's4'])
      expect(z.joker.karten[id]?.typ).toBe(z.joker.haende[id]![0]);
  });

  it('teilt mit gleichem Seed gleich aus und ändert sonst nichts an der Partie', () => {
    expect(partie(5, 'normal', 3).joker).toEqual(partie(5, 'normal', 3).joker);
    const ohne = partie(5, 'normal', 3, 'einHandy', false);
    const mit = partie(5, 'normal', 3);
    expect(mit.plan).toEqual(ohne.plan);
    expect(mit.zufall).toBe(ohne.zufall);
  });

  it('hat mit der Hausregel „Joker aus“ keine Karten und kein Joker-Fenster', () => {
    const z = partie(4, 'kurz', 1, 'einHandy', false);
    expect(z.joker.karten).toEqual({});
    expect(z.joker.haende).toEqual({});
    expect(jokerFensterOffen(z)).toBe(false);
    expect(reducePartie(z, { typ: 'jokerZiehen', spieler: 's1', index: 0 }).ok).toBe(false);
    expect(reducePartie(z, { typ: 'joker', spieler: 's1' })).toEqual({
      ok: false,
      grund: 'kein-joker-fenster',
    });
  });

  it('merkt sich, dass die Erklärung gezeigt wurde', () => {
    const z = partie();
    expect(z.joker.vorgestellt).toBe(false);
    expect(tu(z, { typ: 'jokerVorgestellt' }).joker.vorgestellt).toBe(true);
    expect(tu(z, { typ: 'losGehts' }).joker.vorgestellt).toBe(true);
  });

  it('gibt Spielern, die später dazukommen, beim Einstieg eine Karte', () => {
    const z = tu(partie(), {
      typ: 'spielerHinzufuegen',
      spieler: { id: 'neu', name: 'Neu', avatar: null },
    });
    expect(z.joker.karten['neu']).toBeUndefined();
    const danach = tu(z, { typ: 'losGehts' });
    expect(danach.joker.karten['neu']).toMatchObject({ benutzt: false });
  });
});

describe('Lobby: Joker erst nach Freigabe durch den Host (DECISIONS.md)', () => {
  const ids = ['s1', 's2', 's3', 's4'];

  it('lässt erst ziehen, wenn der Host die Joker vorgestellt hat', () => {
    const z = partie(4, 'kurz', 1, 'lobby');
    expect(reducePartie(z, { typ: 'jokerZiehen', spieler: 's2', index: 0 })).toEqual({
      ok: false,
      grund: 'joker-nicht-freigegeben',
    });
    const frei = tu(z, { typ: 'jokerVorgestellt' });
    expect(
      tu(frei, { typ: 'jokerZiehen', spieler: 's2', index: 0 }).joker.karten['s2'],
    ).toBeDefined();
  });

  it('lässt im Ein-Handy-Modus wie bisher sofort ziehen', () => {
    const z = partie();
    expect(reducePartie(z, { typ: 'jokerZiehen', spieler: 's2', index: 0 }).ok).toBe(true);
  });

  it('lässt erst einsetzen, wenn alle gezogen haben', () => {
    let z = tu(partie(4, 'kurz', 1, 'lobby'), { typ: 'jokerVorgestellt' });
    z = mitSpiel(z, 'schaetzWette');
    for (const id of ids.slice(0, 3)) z = tu(z, { typ: 'jokerZiehen', spieler: id, index: 0 });
    z = mitKarte(z, 'doppelterEinsatz');
    expect(jokerSperre(z, 's1')).toBe('noch-nicht-alle');
    expect(reducePartie(z, { typ: 'joker', spieler: 's1' })).toEqual({
      ok: false,
      grund: 'noch-nicht-alle',
    });
    z = tu(z, { typ: 'jokerZiehen', spieler: 's4', index: 0 });
    expect(jokerSperre(z, 's1')).toBeNull();
    expect(tu(z, { typ: 'joker', spieler: 's1' }).joker.runde).toHaveLength(1);
  });

  it('zeigt einen schon benutzten Joker weiter als benutzt', () => {
    let z = tu(partie(4, 'kurz', 1, 'lobby'), { typ: 'jokerVorgestellt' });
    z = {
      ...z,
      joker: { ...z.joker, karten: { s1: { typ: 'doppelterEinsatz', benutzt: true } } },
    };
    expect(jokerSperre(z, 's1')).toBe('joker-benutzt');
  });
});

describe('Joker-Fenster (SPEC 4.4, 8)', () => {
  it('ist nur auf der Spielkarte offen, nicht in der Pause und nie vor dem Finale', () => {
    const z = partie();
    expect(jokerFensterOffen(z)).toBe(true);
    expect(jokerFensterOffen(tu(z, { typ: 'pause' }))).toBe(false);
    expect(jokerFensterOffen(tu(z, { typ: 'losGehts' }))).toBe(false);
    const vorFinale = { ...z, rundeIndex: z.plan.length - 1 };
    expect(aktuellerPlan(vorFinale)?.id).toBe('finale');
    expect(jokerFensterOffen(vorFinale)).toBe(false);
    expect(jokerSperre(mitKarte(vorFinale, 'doppelterEinsatz'), 's1')).toBe('kein-joker-fenster');
  });

  it('lässt jeden Joker nur einmal pro Partie zu', () => {
    const z = tu(mitKarte(partie(), 'doppelterEinsatz'), { typ: 'joker', spieler: 's1' });
    expect(z.joker.karten['s1']?.benutzt).toBe(true);
    expect(reducePartie(z, { typ: 'joker', spieler: 's1' })).toEqual({
      ok: false,
      grund: 'joker-benutzt',
    });
  });

  it('vergisst die eingesetzten Joker, sobald die nächste Runde angesagt wird', () => {
    let z = tu(mitKarte(partie(), 'doppelterEinsatz'), { typ: 'joker', spieler: 's1' });
    z = tu(z, { typ: 'losGehts' });
    expect(z.joker.runde).toHaveLength(1);
    z = { ...z, phase: 'zwischenstand' };
    z = tu(z, { typ: 'weiter' });
    expect(z.joker.runde).toEqual([]);
    expect(z.joker.karten['s1']?.benutzt).toBe(true);
  });

  it('verlangt bei Zeit halbieren und Antwort klauen einen Gegner, sonst keinen', () => {
    const z = mitSpiel(mitKarte(partie(), 'zeitHalbieren'), 'schaetzWette');
    expect(reducePartie(z, { typ: 'joker', spieler: 's1' }).ok).toBe(false);
    expect(reducePartie(z, { typ: 'joker', spieler: 's1', ziel: 's1' }).ok).toBe(false);
    expect(reducePartie(z, { typ: 'joker', spieler: 's1', ziel: 'xx' }).ok).toBe(false);
    expect(reducePartie(z, { typ: 'joker', spieler: 's1', ziel: 's2' }).ok).toBe(true);
    const doppelt = mitKarte(partie(), 'doppelterEinsatz');
    expect(reducePartie(doppelt, { typ: 'joker', spieler: 's1', ziel: 's2' })).toEqual({
      ok: false,
      grund: 'ziel-ungueltig',
    });
  });
});

describe('Zeit halbieren', () => {
  it('geht nur, wo man unter Zeitdruck eine Antwort treffen muss', () => {
    const erlaubt = ['schaetzWette', 'fachgebiet', 'hoeherOderTiefer'];
    for (const id of SPIEL_IDS) {
      const z = mitSpiel(mitKarte(partie(6, 'kurz', 4), 'zeitHalbieren'), id);
      expect([id, jokerSperre(z, 's1')]).toEqual([
        id,
        erlaubt.includes(id) ? null : 'joker-nicht-hier',
      ]);
    }
  });

  it('halbiert die Eingabe-Timer des Gegners in dieser Runde', () => {
    let z = mitSpiel(mitKarte(partie(), 'zeitHalbieren'), 'schaetzWette');
    z = tu(z, { typ: 'joker', spieler: 's1', ziel: 's2' });
    const halbiert = halbierteZeit(z.joker);
    expect([...halbiert]).toEqual(['s2']);
    expect(jokerTimer(30_000, 's2', halbiert)).toBe(15_000);
    expect(jokerTimer(15_000, 's2', halbiert)).toBe(8_000);
    expect(jokerTimer(30_000, 's3', halbiert)).toBe(30_000);
    expect(jokerTimer(null, 's2', halbiert)).toBeNull();
  });

  it('wirkt nicht doppelt auf denselben Gegner', () => {
    let z = mitSpiel(
      mitKarte(mitKarte(partie(), 'zeitHalbieren'), 'zeitHalbieren', 's3'),
      'schaetzWette',
    );
    z = tu(z, { typ: 'joker', spieler: 's1', ziel: 's2' });
    expect(jokerZiele(z, 's3')).toEqual(['s1', 's4']);
    expect(reducePartie(z, { typ: 'joker', spieler: 's3', ziel: 's2' }).ok).toBe(false);
  });
});

describe('Doppelter Einsatz', () => {
  it('verdoppelt nur Gewinne, Verluste zählen einfach, nur für den, der ihn einsetzt', () => {
    // Lars' Beispiel: 150 gesetzt. Gewonnen: +300 (statt +150). Verloren: −150.
    expect(verdopple({ a: 150, b: -150, c: 30 }, new Set(['a', 'b']))).toEqual({
      a: 300,
      b: -150,
      c: 30,
    });
    expect(verdopple(undefined, new Set(['a']))).toBeUndefined();
  });

  it('jeder Gewinn zählt doppelt, jeder Verlust einfach, auch in derselben Auflösung', () => {
    // Beste Schätzung +150, Wette verloren −100: +300 − 100 = +200 (nicht 2 × 50).
    const schaetzung: Posten[] = [
      { art: 'platz', betrag: 150, anzahl: 1 },
      { art: 'wetteVerloren', betrag: -100, ziel: 'b' },
    ];
    expect(jokerZusatz(50, schaetzung)).toBe(150);
    // Der Topf: 300 gegeben, 200 bekommen: +400 − 300 = +100 (nicht −100).
    const topf: Posten[] = [
      { art: 'anteil', betrag: 200 },
      { art: 'eingezahlt', betrag: -300 },
    ];
    expect(verdopple({ a: -100, b: -100 }, new Set(['a']), { a: topf, b: topf })).toEqual({
      a: 100,
      b: -100,
    });
    // Nur Verluste: einfach.
    expect(jokerZusatz(-150, [{ art: 'wetteVerloren', betrag: -150 }])).toBe(0);
    // Ein Abzug „höchstens“ verringert den Gewinn: 600 reingelegt, höchstens 500.
    const gedeckelt: Posten[] = [
      { art: 'reingelegt', betrag: 600, anzahl: 6 },
      { art: 'hoechstens', betrag: -100, anzahl: 500 },
    ];
    expect(jokerZusatz(500, gedeckelt)).toBe(500);
    // Passen die Posten nicht zur Summe, zählt die Summe.
    expect(jokerZusatz(80, [{ art: 'platz', betrag: 150 }])).toBe(80);
    expect(jokerZusatz(-20, undefined)).toBe(0);
  });

  it('zählt in der Partie doppelt und merkt den Zusatzgewinn für den Award', () => {
    let z = mitSpiel(mitKarte(partie(), 'doppelterEinsatz'), 'schaetzWette');
    z = tu(z, { typ: 'joker', spieler: 's1' }, { typ: 'losGehts' });
    expect([...doppelterEinsatz(z.joker)]).toEqual(['s1']);
    const runde = (aktion: { typ: string; [k: string]: unknown }): PartieAktion => ({
      typ: 'runde',
      aktion,
    });
    // s1 setzt 100 auf sich und schätzt genau: +150 Bonus, +100 Wette, doppelt = +500.
    const antwort = (z.runde!.zustand as { fragen: SchaetzFrage[] }).fragen[0]!.antwort;
    z = tu(
      z,
      runde({ typ: 'wette', spieler: 's1', auf: 's1', einsatz: 100 }),
      runde({ typ: 'schaetzung', spieler: 's1', wert: antwort }),
    );
    for (const id of ['s2', 's3', 's4']) {
      z = tu(
        z,
        runde({ typ: 'wette', spieler: id, auf: null, einsatz: 0 }),
        runde({ typ: 'schaetzung', spieler: id, wert: antwort + 1000 }),
      );
    }
    expect(z.spieler.find((s) => s.id === 's1')?.chips).toBe(1500);
    // s2 bis s4 liegen dahinter und bekommen nichts (nur der Beste bekommt den Bonus).
    expect(z.spieler.find((s) => s.id === 's2')?.chips).toBe(1000);
    expect(z.statistik['s1']?.['jokerGewinn']).toBe(250);
  });
});

describe('Ergebnis klauen (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“)', () => {
  it('ist überall erlaubt außer beim Bieten, Verhandeln und Abstimmen', () => {
    const ohne = Object.values(MINISPIELE)
      .filter((s) => !s.ergebnisKlauen)
      .map((s) => s.id)
      .sort();
    expect(ohne).toEqual(
      [
        'derTopf',
        'einerMeinung',
        'glaubstDuMir',
        'halbeHalbe',
        'handAufsHerz',
        'ichTrauMirDasZu',
        'kennstDuMich',
        'werVonUns',
        'wundertuete',
      ].sort(),
    );
    const z = mitKarte(partie(), 'ergebnisKlauen');
    expect(jokerSperre(mitSpiel(z, 'schaetzWette'), 's1')).toBeNull();
    expect(jokerSperre(mitSpiel(z, 'chipturm'), 's1')).toBeNull();
    expect(jokerSperre(mitSpiel(z, 'wundertuete'), 's1')).toBe('joker-nicht-hier');
    expect(jokerSperre(mitSpiel(z, 'werVonUns'), 's1')).toBe('joker-nicht-hier');
  });

  it('geht nicht, wenn sonst zu wenige mitspielen', () => {
    // Zu dritt blieben nur 2 Spieler übrig.
    const drei = mitKarte(partie(3), 'ergebnisKlauen');
    expect(jokerSperre(mitSpiel(drei, 'schaetzWette'), 's1')).toBe('zu-wenige');
    // Zu viert geht es, aber nicht bei Exot (erst ab 4) und nicht für einen zweiten Dieb.
    const vier = mitKarte(mitKarte(partie(4), 'ergebnisKlauen'), 'ergebnisKlauen', 's2');
    expect(jokerSperre(mitSpiel(vier, 'exot'), 's1')).toBe('zu-wenige');
    let z = mitSpiel(vier, 'schaetzWette');
    z = tu(z, { typ: 'joker', spieler: 's1', ziel: 's3' });
    expect(jokerSperre(z, 's2')).toBe('zu-wenige');
  });

  it('lässt den Dieb nur zusehen, und wer beklaut wird, spielt mit', () => {
    const fuenf = mitKarte(mitKarte(partie(5), 'ergebnisKlauen'), 'ergebnisKlauen', 's2');
    let z = mitSpiel(fuenf, 'schaetzWette');
    z = tu(z, { typ: 'joker', spieler: 's1', ziel: 's2' });
    expect(jokerSperre(z, 's2')).toBe('wird-beklaut');
    // Wer zuschaut, kann man nicht bremsen.
    expect(jokerZiele(mitKarte(z, 'zeitHalbieren', 's3'), 's3')).not.toContain('s1');
    z = tu(z, { typ: 'losGehts' });
    expect(klauPaare(z.joker)).toEqual({ s1: 's2' });
    const teilnehmer = (z.runde!.zustand as { teilnehmer: string[] }).teilnehmer;
    expect(teilnehmer).not.toContain('s1');
    expect(teilnehmer).toContain('s2');
  });

  it('gibt dem Dieb die Spielchips des Gegners, ohne dessen Wetten', () => {
    const posten = {
      s2: [
        { art: 'platz', betrag: 150, anzahl: 1 },
        { art: 'wetteVerloren', betrag: -50, ziel: 's3' },
      ] as Posten[],
    };
    expect(spielChipsOhneWetten(100, posten.s2)).toBe(150);
    // Ohne passende Posten zählt die ganze Änderung.
    expect(spielChipsOhneWetten(80, null)).toBe(80);
    expect(mitGeklautemErgebnis({ s2: 100, s3: 50 }, { s1: 's2' }, posten)).toEqual({
      s1: 150,
      s2: 100,
      s3: 50,
    });
    expect(mitGeklautemErgebnis({ s3: 50 }, { s1: 's2' }, posten)).toEqual({ s3: 50 });
  });

  it('Schätz & Wette in der Partie: Der Dieb bekommt die +150 des Besten, Wetten nicht', () => {
    let z = mitSpiel(mitKarte(partie(4), 'ergebnisKlauen'), 'schaetzWette');
    z = tu(z, { typ: 'joker', spieler: 's1', ziel: 's2' }, { typ: 'losGehts' });
    const vorher = Object.fromEntries(z.spieler.map((s) => [s.id, s.chips]));
    for (let i = 0; i < 200 && z.phase === 'spiel'; i += 1) {
      const sw = z.runde!.zustand as SchaetzWetteZustand;
      const offen = schaetzWette.schritt(sw).offen;
      const wer = offen[0];
      const antwort = sw.fragen[sw.index]?.antwort ?? 0;
      let aktion: { typ: string; [k: string]: unknown } = { typ: 'weiter' };
      if (sw.schritt === 'schaetzen' && wer) {
        aktion = !sw.wetten[wer]
          ? // s3 setzt 50 auf s2 und gewinnt; das bleibt bei s3.
            {
              typ: 'wette',
              spieler: wer,
              auf: wer === 's3' ? 's2' : null,
              einsatz: wer === 's3' ? 50 : 0,
            }
          : { typ: 'schaetzung', spieler: wer, wert: wer === 's2' ? antwort : antwort * 3 + 7 };
      }
      z = tu(z, { typ: 'runde', aktion });
    }
    const delta = (id: string) => z.spieler.find((s) => s.id === id)!.chips - vorher[id]!;
    expect(delta('s2')).toBe(3 * 150);
    expect(delta('s1')).toBe(3 * 150);
    expect(delta('s3')).toBe(3 * 50);
    expect(delta('s4')).toBe(0);
  });

  it('Schätz & Wette: der Dieb wertet mit der Schätzung des Gegners', () => {
    const frage = {
      id: 'sw-1',
      frage: 'Wie viele?',
      antwort: 100,
      einheit: 'Stück',
    } as SchaetzFrage;
    const spieler = spielerListe(3);
    const start = schaetzWette.start(
      { spieler, modus: 'einHandy', klauen: { s1: 's2' } },
      [frage],
      new Zufall(1),
    );
    const zug = (s: string, wert: number) => [
      { typ: 'wette' as const, spieler: s, auf: null, einsatz: 0 },
      { typ: 'schaetzung' as const, spieler: s, wert },
    ];
    // Der Dieb setzt nur, eine eigene Schätzung gibt er nicht ab (Wunsch des Nutzers 22.12.2026).
    const { zustand, chips } = spieleRunde(schaetzWette, start, spieler, [
      { typ: 'wette' as const, spieler: 's1', auf: null, einsatz: 0 },
      ...zug('s2', 99),
      ...zug('s3', 150),
    ]);
    const ergebnis = zustand.ergebnisse[0]!;
    expect(ergebnis.schaetzungen['s1']).toBe(99);
    expect(ergebnis.geklaut).toEqual({ s1: 's2' });
    expect(ergebnis.gewinner.sort()).toEqual(['s1', 's2']);
    // Dieb und Opfer bekommen beide den vollen Bonus, s3 nichts.
    expect(chips).toEqual({ s1: 150, s2: 150 });
  });

  it('Fachgebiet: der Dieb übernimmt alle Antworten samt Zeit', () => {
    const thema = {
      id: 'fg-1',
      thema: 'Test',
      fragen: [0, 1, 2].map((richtig) => ({
        frage: 'Welche?',
        optionen: ['A', 'B', 'C', 'D'],
        richtig,
      })),
    } as unknown as FachgebietThema;
    const spieler = spielerListe(3);
    const start = fachgebiet.start(
      { spieler, modus: 'einHandy', klauen: { s3: 's1' } },
      [thema],
      new Zufall(1),
    );
    const zug = (s: string, wahlen: number[], zeitMs: number) => [
      { typ: 'wette' as const, spieler: s, auf: null, einsatz: 0 },
      ...wahlen.map((wahl) => ({ typ: 'antwort' as const, spieler: s, wahl, zeitMs })),
    ];
    // Der Dieb setzt und beantwortet keine Frage (Wunsch des Nutzers 22.12.2026). Er sieht die
    // Fragen nur an und geht mit „Weiter“ zur nächsten (DECISIONS.md „Fachgebiet: Wer klaut, sieht
    // die Fragen“); antworten kann er nicht.
    const gesetzt = spieleRunde(fachgebiet, start, spieler, [
      { typ: 'wette' as const, spieler: 's3', auf: null, einsatz: 0 },
    ]).zustand;
    expect(fachgebiet.schritt(gesetzt).offen).toEqual(['s1', 's2', 's3']);
    const kontext = {
      spieler,
      modus: 'einHandy' as const,
      chips: { s1: 1000, s2: 1000, s3: 1000 },
    };
    expect(
      fachgebiet.reduce(
        gesetzt,
        { typ: 'antwort', spieler: 's3', wahl: 0, zeitMs: 1 },
        kontext as never,
      ).ok,
    ).toBe(false);
    const nachWette = spieleRunde(fachgebiet, gesetzt, spieler, [
      { typ: 'ansehen' as const, spieler: 's3' },
      { typ: 'ansehen' as const, spieler: 's3' },
      { typ: 'ansehen' as const, spieler: 's3' },
    ]).zustand;
    expect(fachgebiet.schritt(nachWette).offen).toEqual(['s1', 's2']);
    const { zustand } = spieleRunde(fachgebiet, nachWette, spieler, [
      ...zug('s1', [0, 1, 2], 1000),
      ...zug('s2', [0, 1, 3], 500),
    ]);
    const e = zustand.ergebnis!;
    expect(e.treffer).toEqual({ s1: 3, s2: 2, s3: 3 });
    expect(e.zeitMs['s3']).toBe(3000);
    expect(e.geklaut).toEqual({ s3: 's1' });
    expect(e.beste.sort()).toEqual(['s1', 's3']);
  });
});

describe('Veto', () => {
  it('ersetzt das angesagte Spiel durch eines aus der Reserve', () => {
    const z = mitKarte(partie(6, 'kurz', 4), 'veto');
    const alt = aktuellerPlan(z)!.id;
    const kandidaten = vetoKandidaten(z);
    expect(kandidaten.length).toBeGreaterThan(0);
    const danach = tu(z, { typ: 'joker', spieler: 's1' });
    const neuId = aktuellerPlan(danach)!.id;
    expect(neuId).not.toBe(alt);
    expect(kandidaten).toContain(neuId);
    expect(danach.reserve.map((r) => r.id)).toContain(alt);
    expect(danach.reserve.map((r) => r.id)).not.toContain(neuId);
    expect(danach.joker.runde[0]).toMatchObject({ typ: 'veto', vorher: alt, nachher: neuId });
    // Kein Spiel kommt doppelt vor (SPEC 4.3 Punkt 5).
    const ids = danach.plan.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('erlaubt höchstens ein Veto pro Runde', () => {
    let z = mitKarte(mitKarte(partie(6, 'kurz', 4), 'veto'), 'veto', 's2');
    z = tu(z, { typ: 'joker', spieler: 's1' });
    expect(jokerSperre(z, 's2')).toBe('schon-veto');
  });

  it('nennt die Spiele, die ein Veto bringen kann, ohne das angesagte', () => {
    const z = mitKarte(partie(6, 'kurz', 4), 'veto');
    const jetzt = z.plan[z.rundeIndex]!.id;
    expect(vetoUebrig(z)).not.toContain(jetzt);
    expect(vetoKandidaten(z).every((id) => vetoUebrig(z).includes(id))).toBe(true);
    expect(vetoUebrig({ ...z, reserve: [] })).toEqual([]);
  });

  it('geht immer, auch bei „Lang“: Dann kommt ein schon geplantes Spiel mit neuen Inhalten', () => {
    // „Lang“ plant alle Spiele ein; jedes liegt ein zweites Mal mit eigenen Inhalten bereit.
    let z = mitKarte(partie(4, 'lang'), 'veto');
    expect(jokerSperre(z, 's1')).toBeNull();
    const vorher = z.plan[z.rundeIndex]!;
    const benutzt = new Set(z.plan.flatMap((p) => p.inhalte.map((e) => e.id)));
    z = tu(z, { typ: 'joker', spieler: 's1' });
    const nachher = z.plan[z.rundeIndex]!;
    expect(nachher.id).not.toBe(vorher.id);
    expect(z.plan[z.rundeIndex + 1]?.id).not.toBe(nachher.id);
    expect(nachher.inhalte.some((e) => benutzt.has(e.id))).toBe(false);
    expect(z.plan).toHaveLength(partie(4, 'lang').plan.length);
  });

  it('bringt lieber ein Spiel, das in der Partie noch gar nicht vorkommt', () => {
    const z = mitKarte(partie(6, 'kurz', 4), 'veto');
    const geplant = new Set(z.plan.map((p) => p.id));
    expect(vetoKandidaten(z).every((id) => !geplant.has(id))).toBe(true);
  });

  it('gibt „Ergebnis klauen“ zurück, wenn das neue Spiel es nicht erlaubt', () => {
    let z = mitKarte(mitKarte(partie(6, 'kurz', 4), 'ergebnisKlauen'), 'veto', 's2');
    z = mitSpiel(z, 'schaetzWette');
    // Nur Spiele ohne Klauen in der Reserve lassen.
    const ohneKlauen = (id: string) => id === 'finale' || !MINISPIELE[id as SpielId].ergebnisKlauen;
    z = { ...z, reserve: z.reserve.filter((r) => ohneKlauen(r.id)) };
    z = tu(z, { typ: 'joker', spieler: 's1', ziel: 's3' }, { typ: 'joker', spieler: 's2' });
    expect(z.joker.karten['s1']).toEqual({ typ: 'ergebnisKlauen', benutzt: false });
    expect(z.joker.runde.map((e) => e.typ)).toEqual(['veto']);
  });
});

describe('Wundertüte (DECISIONS.md)', () => {
  it('erlaubt dort kein „Zeit halbieren“, weil niemand einen eigenen Timer hat', () => {
    const z = mitSpiel(mitKarte(partie(6, 'kurz', 4), 'zeitHalbieren'), 'wundertuete');
    expect(aktuellerPlan(z)?.id).toBe('wundertuete');
    expect(jokerSperre(z, 's1')).toBe('joker-nicht-hier');
  });

  it('gibt „Zeit halbieren“ zurück, wenn ein Veto die Wundertüte bringt', () => {
    let z = mitKarte(mitKarte(partie(6, 'kurz', 4), 'zeitHalbieren'), 'veto', 's2');
    z = mitSpiel(z, 'schaetzWette');
    // Nur die Wundertüte bleibt als Ersatz, auch wenn sie eingeplant war.
    const wt = [...z.plan, ...z.reserve].find((p) => p.id === 'wundertuete')!;
    z = {
      ...z,
      plan: z.plan.map((p) => (p.id === 'wundertuete' ? z.reserve[0]! : p)),
      reserve: [wt],
    };
    expect(z.reserve).toHaveLength(1);
    z = tu(z, { typ: 'joker', spieler: 's1', ziel: 's3' }, { typ: 'joker', spieler: 's2' });
    expect(aktuellerPlan(z)?.id).toBe('wundertuete');
    expect(z.joker.karten['s1']).toEqual({ typ: 'zeitHalbieren', benutzt: false });
    expect(z.joker.runde.map((e) => e.typ)).toEqual(['veto']);
  });
});

describe('Sichtbarkeit (SPEC 8)', () => {
  it('zeigt im Ein-Handy-Modus alle Karten offen', () => {
    const z = tu(partie(), { typ: 'jokerZiehen', spieler: 's1', index: 0 });
    expect(oeffentlicherZustand(z).joker.karten).toEqual(z.joker.karten);
    // Die noch verdeckten Karten sieht niemand.
    expect(oeffentlicherZustand(z).joker.haende).toEqual({});
  });

  it('verdeckt in der Lobby unbenutzte Karten und zeigt eingesetzte', () => {
    let z = mitKarte(lobbyGezogen(['s3', 's4']), 'doppelterEinsatz');
    z = tu(z, { typ: 'jokerZiehen', spieler: 's2', index: 0 }, { typ: 'joker', spieler: 's1' });
    const karten = oeffentlicherZustand(z).joker.karten;
    expect(oeffentlicherZustand(z).joker.haende).toEqual({});
    expect(karten['s1']).toEqual({ typ: 'doppelterEinsatz', benutzt: true });
    expect(karten['s2']).toEqual({ benutzt: false });
    expect(JSON.stringify(oeffentlicherZustand(z))).not.toContain('reserve');
  });

  it('verrät in der Lobby bis zum Zwischenstand nicht, gegen wen ein Joker geht', () => {
    let z = mitSpiel(mitKarte(lobbyGezogen(['s2', 's3', 's4']), 'zeitHalbieren'), 'schaetzWette');
    z = tu(z, { typ: 'joker', spieler: 's1', ziel: 's2' });
    const vorher = oeffentlicherZustand(z).joker;
    expect(vorher.runde).toEqual([{ typ: 'zeitHalbieren', spieler: 's1' }]);
    expect(JSON.stringify(vorher.runde)).not.toContain('s2');
    const nachher = oeffentlicherZustand({ ...z, phase: 'zwischenstand' }).joker;
    expect(nachher.runde).toEqual([{ typ: 'zeitHalbieren', spieler: 's1', ziel: 's2' }]);
    expect(nachher.karten['s1']).toEqual({ typ: 'zeitHalbieren', benutzt: true });
  });
});
