import { MINISPIELE, SPIEL_IDS } from '../games';
import { fachgebiet } from '../games/fachgebiet/logic';
import type { FachgebietThema } from '../games/fachgebiet/inhalt';
import { schaetzWette } from '../games/schaetzWette/logic';
import type { SchaetzFrage } from '../games/schaetzWette/inhalt';
import type { SchaetzWetteZustand } from '../games/schaetzWette/logic';
import { diebSzeneMs } from './timer';
import {
  diebeImZwischenstand,
  doppelterEinsatz,
  halbierteZeit,
  JOKER_TYPEN,
  jokerTimer,
  type JokerTyp,
  diebPaare,
  taschendiebBeute,
  nochZiehen,
  teileHaendeAus,
  jokerZusatz,
  verdopple,
} from './joker';
import type { Posten } from './posten';
import { privateSicht } from './sicht';
import {
  aktuellerPlan,
  erlaubteJoker,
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

  it('verlangt bei Zeit halbieren und Taschendieb einen Gegner, sonst keinen', () => {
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

  it('Lobby: Nur der Getroffene erfährt vor der Auflösung, wer seine Zeit halbiert hat (Durchspieltest 9z)', () => {
    let z = mitSpiel(
      mitKarte(lobbyGezogen(['s1', 's2', 's3', 's4']), 'zeitHalbieren'),
      'fachgebiet',
    );
    z = tu(z, { typ: 'joker', spieler: 's1', ziel: 's2' });
    expect(oeffentlicherZustand(z).joker.runde[0]).not.toHaveProperty('ziel');
    expect(privateSicht(z, 's2').joker.halbiertVon).toBe('s1');
    expect(privateSicht(z, 's3').joker.halbiertVon).toBeNull();
    expect(privateSicht(z, 's1').joker.halbiertVon).toBeNull();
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

describe('Taschendieb (DECISIONS.md „Joker: Taschendieb statt Ergebnis klauen“)', () => {
  it('ist in jedem Spiel erlaubt, auch zu dritt und beim Bieten, Verhandeln und Abstimmen', () => {
    const drei = mitKarte(partie(3), 'taschendieb');
    for (const id of SPIEL_IDS) {
      if (MINISPIELE[id].minSpieler > 3) continue;
      expect([id, jokerSperre(mitSpiel(drei, id), 's1')]).toEqual([id, null]);
    }
  });

  it('nimmt dem Ziel die Hälfte seines Gewinns, höchstens 300', () => {
    const paare = { s1: 's2' };
    expect(taschendiebBeute({ s1: 50, s2: 150 }, paare)).toEqual({
      chips: { s1: 75, s2: -75 },
      beute: { s1: 75 },
    });
    // Geht es nicht auf: auf 5 abgerundet, der Rest bleibt beim Ziel.
    expect(taschendiebBeute({ s2: 15 }, paare).chips).toEqual({ s1: 5, s2: -5 });
    expect(taschendiebBeute({ s2: 175 }, paare).chips).toEqual({ s1: 85, s2: -85 });
    expect(taschendiebBeute({ s2: 900 }, paare).chips).toEqual({ s1: 300, s2: -300 });
  });

  it('nimmt nichts, wenn das Ziel nichts gewinnt oder verliert', () => {
    expect(taschendiebBeute({ s2: 0 }, { s1: 's2' })).toEqual({ chips: {}, beute: { s1: 0 } });
    expect(taschendiebBeute({ s2: -100 }, { s1: 's2' })).toEqual({
      chips: {},
      beute: { s1: 0 },
    });
  });

  it('lässt mehrere Diebe beim selben Ziel die eine Hälfte teilen', () => {
    const { chips, beute } = taschendiebBeute({ s3: 300 }, { s1: 's3', s2: 's3' });
    expect(chips).toEqual({ s1: 75, s2: 75, s3: -150 });
    expect(beute).toEqual({ s1: 75, s2: 75 });
    // Höchstens 300 zusammen, nicht pro Dieb.
    expect(taschendiebBeute({ s3: 1000 }, { s1: 's3', s2: 's3' }).chips.s3).toBe(-300);
  });

  it('rechnet gegenseitiges Bestehlen mit dem Spielgewinn, nicht mit der Beute', () => {
    expect(taschendiebBeute({ s1: 100, s2: 200 }, { s1: 's2', s2: 's1' }).chips).toEqual({
      s1: 100 - 50,
      s2: -100 + 50,
    });
  });

  it('erlaubt, einen Dieb zu bestehlen, und alle spielen mit', () => {
    const fuenf = mitKarte(mitKarte(partie(5), 'taschendieb'), 'taschendieb', 's2');
    let z = mitSpiel(fuenf, 'schaetzWette');
    z = tu(z, { typ: 'joker', spieler: 's1', ziel: 's2' });
    expect(jokerSperre(z, 's2')).toBeNull();
    expect(jokerZiele(z, 's2')).toContain('s1');
    z = tu(z, { typ: 'joker', spieler: 's2', ziel: 's1' }, { typ: 'losGehts' });
    expect(diebPaare(z.joker)).toEqual({ s1: 's2', s2: 's1' });
    const teilnehmer = (z.runde!.zustand as { teilnehmer: string[] }).teilnehmer;
    expect(teilnehmer).toEqual(expect.arrayContaining(['s1', 's2', 's3', 's4', 's5']));
  });

  it('Schätz & Wette in der Partie: Hälfte der +150 und der gewonnenen Wette', () => {
    let z = mitSpiel(mitKarte(partie(4), 'taschendieb'), 'schaetzWette');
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
          ? // s2 setzt 20 auf sich und gewinnt; s3 setzt 50 auf s2 und gewinnt.
            {
              typ: 'wette',
              spieler: wer,
              auf: wer === 's3' || wer === 's2' ? 's2' : null,
              einsatz: wer === 's3' ? 50 : wer === 's2' ? 20 : 0,
            }
          : { typ: 'schaetzung', spieler: wer, wert: wer === 's2' ? antwort : antwort * 3 + 7 };
      }
      z = tu(z, { typ: 'runde', aktion });
    }
    expect(z.phase).toBe('zwischenstand');
    const delta = (id: string) => z.spieler.find((s) => s.id === id)!.chips - vorher[id]!;
    // s2 gewinnt 3 × (150 + 20) = 510, die Hälfte (255) geht an s1.
    expect(delta('s2')).toBe(510 - 255);
    expect(delta('s1')).toBe(255);
    expect(delta('s3')).toBe(3 * 50);
    expect(delta('s4')).toBe(0);
    expect(z.joker.runde[0]?.beute).toBe(255);
    expect(z.statistik['s1']?.['jokerGewinn']).toBe(255);
  });

  it.each([
    ['dieb', 's1'],
    ['ziel', 's2'],
  ] as const)(
    'setzt der Taschendieb oder sein Ziel aus, gibt es keine Beute und der Grund steht dabei (%s)',
    (wer, raus) => {
      let z = mitSpiel(mitKarte(partie(5), 'taschendieb'), 'schaetzWette');
      z = tu(z, { typ: 'joker', spieler: 's1', ziel: 's2' }, { typ: 'losGehts' });
      const vorher = Object.fromEntries(z.spieler.map((s) => [s.id, s.chips]));
      z = tu(z, { typ: 'spielerAussetzen', spieler: raus });
      for (let i = 0; i < 300 && z.phase === 'spiel'; i += 1) {
        const sw = z.runde!.zustand as SchaetzWetteZustand;
        const dran = schaetzWette.schritt(sw).offen[0];
        const antwort = sw.fragen[sw.index]?.antwort ?? 0;
        let aktion: { typ: string; [k: string]: unknown } = { typ: 'weiter' };
        if (sw.schritt === 'schaetzen' && dran) {
          aktion = !sw.wetten[dran]
            ? { typ: 'wette', spieler: dran, auf: null, einsatz: 0 }
            : // s2 und s3 schätzen genau, die anderen weit daneben.
              {
                typ: 'schaetzung',
                spieler: dran,
                wert: dran === 's2' || dran === 's3' ? antwort : antwort * 3 + 7,
              };
        }
        z = tu(z, { typ: 'runde', aktion });
      }
      expect(z.phase).toBe('zwischenstand');
      expect(z.joker.runde[0]).toMatchObject({ typ: 'taschendieb', beute: 0, ausgefallen: wer });
      // Niemand verliert etwas an den Dieb, niemand bekommt Beute.
      for (const sp of z.spieler) expect(sp.chips).toBeGreaterThanOrEqual(vorher[sp.id]!);
      expect(z.statistik['s1']?.['jokerGewinn'] ?? 0).toBe(0);
    },
  );
});

describe('Antwort klauen in der Spiellogik (alter Joker, nur noch in den Spielen)', () => {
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

  it('tauscht mit einem später kommenden Spiel, statt es doppelt zu bringen', () => {
    let z = mitKarte(partie(6, 'kurz', 4), 'veto');
    const alt = z.plan[0]!.id;
    // Nur noch ein Spiel aus dem Plan liegt in der Reserve (z. B. viele Spiele abgewählt).
    const spaeter = z.plan.findIndex(
      (p, i) => i >= 2 && p.id !== 'finale' && MINISPIELE[p.id].minSpieler <= 6,
    );
    const ersatz = z.plan[spaeter]!.id;
    z = { ...z, reserve: z.reserve.filter((r) => r.id === ersatz) };
    z = tu(z, { typ: 'joker', spieler: 's1' });
    expect(z.plan[0]!.id).toBe(ersatz);
    // Das abgelehnte Spiel rückt an die spätere Stelle, keins kommt doppelt.
    expect(z.plan[spaeter]!.id).toBe(alt);
    const ids = z.plan.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(z.reserve.map((r) => r.id)).toEqual([ersatz]);
  });

  it('bringt lieber ein kommendes Spiel (Tausch) als ein schon gespieltes', () => {
    const z = mitKarte(partie(6, 'kurz', 4), 'veto');
    const gespielt = z.plan[0]!;
    const spaeter = z.plan.find((p, i) => i >= 3 && p.id !== 'finale')!;
    const weiter = { ...z, rundeIndex: 1, reserve: [gespielt, spaeter] };
    expect(vetoKandidaten(weiter)).toEqual([spaeter.id]);
  });

  it('behält den Taschendieb, wenn ein Veto das Spiel tauscht', () => {
    let z = mitKarte(mitKarte(partie(6, 'kurz', 4), 'taschendieb'), 'veto', 's2');
    z = mitSpiel(z, 'schaetzWette');
    z = tu(z, { typ: 'joker', spieler: 's1', ziel: 's3' }, { typ: 'joker', spieler: 's2' });
    expect(z.joker.runde.map((e) => e.typ)).toEqual(['taschendieb', 'veto']);
  });
});

describe('Doppelter Einsatz nur, wo gewettet wird (DECISIONS.md)', () => {
  const MIT_WETTE = [
    'schaetzWette',
    'werVonUns',
    'innereUhr',
    'glaubstDuMir',
    'fachgebiet',
    'kennstDuMich',
    'hoeherOderTiefer',
    'chipturm',
    'reaktion',
    'buchstabensalat',
    'ruhigeHand',
    'zeitstrahl',
    'merkDirDas',
    'ichTrauMirDasZu',
  ];

  it('geht genau in den 14 Spielen mit Wette, sonst „keine Wette“', () => {
    for (const id of SPIEL_IDS) {
      const z = mitSpiel(mitKarte(partie(6, 'kurz', 4), 'doppelterEinsatz'), id);
      expect([id, jokerSperre(z, 's1')]).toEqual([
        id,
        MIT_WETTE.includes(id) ? null : 'keine-wette',
      ]);
    }
  });

  it('gibt „Doppelter Einsatz“ zurück, wenn ein Veto ein Spiel ohne Wette bringt', () => {
    let z = mitKarte(mitKarte(partie(6, 'kurz', 4), 'doppelterEinsatz'), 'veto', 's2');
    z = mitSpiel(z, 'schaetzWette');
    const wt = [...z.plan, ...z.reserve].find((p) => p.id === 'wundertuete')!;
    z = {
      ...z,
      plan: z.plan.map((p) => (p.id === 'wundertuete' ? z.reserve[0]! : p)),
      reserve: [wt],
    };
    z = tu(z, { typ: 'joker', spieler: 's1' }, { typ: 'joker', spieler: 's2' });
    expect(aktuellerPlan(z)?.id).toBe('wundertuete');
    expect(z.joker.karten['s1']).toEqual({ typ: 'doppelterEinsatz', benutzt: false });
    expect(z.joker.runde.map((e) => e.typ)).toEqual(['veto']);
  });

  it('lost die Chaos-Regel neu, wenn ein Veto ein unpassendes Spiel bringt', () => {
    let z = mitKarte(partie(6, 'kurz', 4), 'veto', 's2');
    z = mitSpiel(z, 'schaetzWette');
    const ohne = [...z.plan.slice(z.rundeIndex + 1), ...z.reserve].find(
      (p) =>
        p.id !== 'finale' &&
        !['wundertuete', 'derTopf'].includes(p.id) &&
        MINISPIELE[p.id].wette !== true,
    )!;
    const tausch = z.reserve.find((p) => p !== ohne) ?? z.plan[z.rundeIndex]!;
    z = {
      ...z,
      plan: z.plan.map((p) => (p === ohne ? tausch : p)),
      reserve: [ohne],
      chaosRunden: [{ runde: z.rundeIndex, regel: 'allesDoppelt' }],
    };
    z = tu(z, { typ: 'joker', spieler: 's2' });
    expect(aktuellerPlan(z)?.id).toBe(ohne.id);
    expect(['aufholjagd', 'jackpot']).toContain(z.chaosRunden![0]!.regel);
    // Merkt sich, für welches Spiel neu gelost wurde: Dann kommt die Ansage noch einmal
    // (DECISIONS.md „Chaos-Ansage nach einem Veto“).
    expect(z.chaosRunden![0]!.neuFuer).toBe(ohne.id);
  });

  it('lässt eine passende Chaos-Regel nach einem Veto stehen, ohne neue Ansage', () => {
    let z = mitKarte(partie(6, 'kurz', 4), 'veto', 's2');
    z = { ...z, chaosRunden: [{ runde: z.rundeIndex, regel: 'aufholjagd' }] };
    z = tu(z, { typ: 'joker', spieler: 's2' });
    expect(z.chaosRunden![0]).toEqual({ runde: z.rundeIndex, regel: 'aufholjagd' });
  });
});

describe('Veto mit Ansage und neuer Walze (DECISIONS.md)', () => {
  it('startet in der Lobby die Walze neu und „bereit“ gilt für das neue Spiel neu', () => {
    let z = mitKarte(lobbyGezogen(['s2', 's3', 's4']), 'veto');
    z = { ...z, vorspann: 'karte', bereit: ['s2', 's3'] };
    const vorher = aktuellerPlan(z)!.id;
    z = tu(z, { typ: 'joker', spieler: 's1' });
    expect(aktuellerPlan(z)!.id).not.toBe(vorher);
    expect(z.vorspann).toBe('walze');
    expect(z.bereit).toEqual([]);
    // Nach der Walze schaltet der Host wie sonst zur Karte.
    z = tu(z, { typ: 'gelost' });
    expect(z.vorspann).toBe('karte');
  });

  it('lässt am einen Handy den Vorspann in Ruhe (die Walze läuft dort im Bild)', () => {
    let z = mitKarte(partie(6, 'kurz', 4), 'veto');
    z = tu(z, { typ: 'joker', spieler: 's1' });
    expect(z.vorspann).toBeUndefined();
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

describe('Taschendieb: Szene im Zwischenstand (DECISIONS)', () => {
  it('zeigt nur Diebstähle unter Spielern, die noch mitspielen', () => {
    const z = {
      spieler: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      joker: {
        runde: [
          { typ: 'taschendieb' as const, spieler: 'a', ziel: 'b', beute: 75 },
          { typ: 'veto' as const, spieler: 'b' },
          { typ: 'taschendieb' as const, spieler: 'c', ziel: 'x', beute: 50 },
        ],
      },
    };
    expect(diebeImZwischenstand(z)).toEqual([{ dieb: 'a', ziel: 'b', beute: 75 }]);
  });

  it('der Host der Lobby wartet die Szene ab: 2,9 Sekunden je Diebstahl', () => {
    expect(diebSzeneMs(0)).toBe(0);
    expect(diebSzeneMs(2)).toBe(5_800);
  });
});

describe('Nur Joker, die in einem geplanten Spiel gehen (Vorschlag 3 des Prüfberichts)', () => {
  const plan = (...ids: string[]) => [...ids, 'finale'].map((id) => ({ id }));

  it('lässt „Zeit halbieren“ und „Doppelter Einsatz“ weg, wenn kein Spiel passt', () => {
    expect(erlaubteJoker(plan('schaetzWette'))).toEqual([...JOKER_TYPEN]);
    // Wundertüte und Summen: keine Wette, kein Zeit halbieren.
    expect(erlaubteJoker(plan('wundertuete', 'summen'))).toEqual(['taschendieb', 'veto']);
    // Innere Uhr: Wette ja, Zeit halbieren nein.
    expect(erlaubteJoker(plan('innereUhr'))).toEqual(['taschendieb', 'doppelterEinsatz', 'veto']);
  });

  it('teilt trotzdem vier Karten aus, nur aus den erlaubten', () => {
    const haende = teileHaendeAus(['a', 'b', 'c'], 7, ['taschendieb', 'veto']);
    for (const hand of Object.values(haende)) {
      expect(hand).toHaveLength(4);
      expect(hand.every((typ) => typ === 'taschendieb' || typ === 'veto')).toBe(true);
      expect(new Set(hand).size).toBe(2);
    }
  });

  it('mit allen vier erlaubt bleibt das Austeilen wie bisher', () => {
    expect(teileHaendeAus(['a', 'b'], 7, JOKER_TYPEN)).toEqual(teileHaendeAus(['a', 'b'], 7));
  });

  it('in einer echten Partie zieht niemand eine Niete', () => {
    const z = ok(
      neuePartie({
        modus: 'einHandy',
        laenge: 'kurz',
        spieler: ['Ana', 'Ben', 'Cem'].map((name, i) => ({ id: `s${i}`, name, avatar: null })),
        seed: 3,
        inhalte: testInhalte(),
        nurSpiele: ['wundertuete'],
      }),
    );
    const typen = new Set(Object.values(z.joker.haende).flat());
    expect([...typen].sort()).toEqual(['taschendieb', 'veto']);
  });
});
