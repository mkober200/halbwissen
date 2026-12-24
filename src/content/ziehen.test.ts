import { Zufall } from '../engine/zufall';
import { inhaltsQuelle, ziehe, type Poolauswahl } from './ziehen';
import type { BasisEintrag } from './schema';

type E = Pick<BasisEintrag, 'id' | 'kategorie' | 'schwierigkeit' | 'altersstufe'>;
const e = (id: string, extra: Partial<E> = {}): E => ({
  id,
  kategorie: 'Geografie',
  schwierigkeit: 1,
  altersstufe: 'familie',
  ...extra,
});

const auswahl = (extra: Partial<Poolauswahl> = {}): Poolauswahl => ({
  anzahl: 2,
  ausgeschlossen: new Set(),
  gesehen: {},
  stufe: { schwierigkeit: 2, ab18: false },
  zufall: new Zufall(1),
  ...extra,
});

describe('Inhalte ziehen (SPEC 17.7)', () => {
  it('zieht zuerst Ungesehenes', () => {
    const pool = ['a', 'b', 'c', 'd'].map((id) => e(id));
    for (let seed = 1; seed < 30; seed += 1) {
      const ids = ziehe(pool, auswahl({ gesehen: { a: 1, b: 2 }, zufall: new Zufall(seed) })).map(
        (x) => x.id,
      );
      expect(ids.sort()).toEqual(['c', 'd']);
    }
  });

  it('nimmt erst bei leerem Pool Gesehenes, das am längsten her ist', () => {
    const pool = ['a', 'b', 'c'].map((id) => e(id));
    const ids = ziehe(pool, auswahl({ anzahl: 3, gesehen: { a: 30, b: 10, c: 20 } })).map(
      (x) => x.id,
    );
    expect(ids).toEqual(['b', 'c', 'a']);
    const gemischt = ziehe(pool, auswahl({ anzahl: 2, gesehen: { a: 30, b: 10 } })).map(
      (x) => x.id,
    );
    expect(gemischt).toEqual(['c', 'b']);
  });

  it('zeigt Einträge für Erwachsene nur mit 18+-Schalter (SPEC 15.3)', () => {
    const pool = [
      e('f'),
      e('s', { altersstufe: 'standard' }),
      e('x', { altersstufe: 'erwachsen' }),
    ];
    const ids = (ab18: boolean) =>
      ziehe(pool, auswahl({ anzahl: 3, stufe: { schwierigkeit: 2, ab18 } }))
        .map((x) => x.id)
        .sort();
    expect(ids(false)).toEqual(['f', 's']);
    expect(ids(true)).toEqual(['f', 's', 'x']);
  });

  it('zieht in Spielen mit Stufen zuerst die gewählte, dann Mittel, dann den Rest', () => {
    const pool = [
      e('l1'),
      e('l2'),
      e('m1', { schwierigkeit: 2 }),
      e('s1', { schwierigkeit: 3 }),
      e('s2', { schwierigkeit: 3 }),
    ];
    for (let seed = 1; seed < 20; seed += 1) {
      const ids = (schwierigkeit: 1 | 2 | 3, anzahl: number, mitStufen = true) =>
        ziehe(
          pool,
          auswahl({
            anzahl,
            stufe: { schwierigkeit, ab18: false },
            mitStufen,
            zufall: new Zufall(seed),
          }),
        )
          .map((x) => x.id)
          .sort();
      expect(ids(3, 2)).toEqual(['s1', 's2']);
      expect(ids(3, 3)).toEqual(['m1', 's1', 's2']);
      expect(ids(1, 3)).toEqual(['l1', 'l2', 'm1']);
      expect(ids(2, 1)).toEqual(['m1']);
      expect(ids(1, 5)).toHaveLength(5);
    }
  });

  it('bringt mit 18+-Schalter bei frechen Spielen die Erwachsenen-Fragen zuerst', () => {
    const pool = [e('f1'), e('f2'), e('x1', { altersstufe: 'erwachsen' })];
    for (let seed = 1; seed < 20; seed += 1) {
      const gezogen = ziehe(
        pool,
        auswahl({
          anzahl: 1,
          stufe: { schwierigkeit: 2, ab18: true },
          frechZuerst: true,
          zufall: new Zufall(seed),
        }),
      );
      expect(gezogen.map((x) => x.id)).toEqual(['x1']);
    }
  });

  it('lässt Ausgeschlossenes weg', () => {
    const pool = ['a', 'b'].map((id) => e(id));
    expect(ziehe(pool, auswahl({ ausgeschlossen: new Set(['a']) })).map((x) => x.id)).toEqual([
      'b',
    ]);
  });

  it('mischt nach Kategorie und Schwierigkeit', () => {
    const pool = [
      ...['g1', 'g2', 'g3', 'g4'].map((id) => e(id)),
      e('s1', { kategorie: 'Sport', schwierigkeit: 2 }),
      e('m1', { kategorie: 'Musik', schwierigkeit: 3 }),
    ];
    for (let seed = 1; seed < 30; seed += 1) {
      const gezogen = ziehe(pool, auswahl({ anzahl: 3, zufall: new Zufall(seed) }));
      expect(new Set(gezogen.map((x) => x.kategorie)).size).toBe(3);
    }
  });

  it('liefert fürs Stechen Schätzfragen und für „Glaubst du mir?“ Behauptungen', () => {
    const quelle = inhaltsQuelle(
      {
        schaetzWette: [e('sw-1')],
        werVonUns: [e('wvu-1')],
        glaubstDuMir: [e('wou-1')],
        handAufsHerz: [],
        fachgebiet: [],
        kennstDuMich: [],
        hoeherOderTiefer: [],
        finale: [e('fin-1')],
        zeitstrahl: [],
        summen: [],
        geraeuschemacher: [],
        umrisseFlaggen: [],
        topZehn: [],
        knappDaneben: [],
        exot: [],
        erfundeneWahrheit: [],
        einerMeinung: [],
        fuenfHinweise: [],
        ichTrauMirDasZu: [],
      },
      {},
      { schwierigkeit: 2, ab18: false },
    );
    expect(quelle('stechen', 3, new Set(), new Zufall(1)).map((x) => x.id)).toEqual(['sw-1']);
    expect(quelle('glaubstDuMir', 3, new Set(), new Zufall(1)).map((x) => x.id)).toEqual(['wou-1']);
    expect(quelle('glaubstDuMir', 3, new Set(['wou-1']), new Zufall(1))).toEqual([]);
    expect(quelle('innereUhr', 3, new Set(), new Zufall(1))).toEqual([]);
  });

  it('zieht fürs Finale nur die verlangte Stufe, danach deren älteste wieder', () => {
    const finale = [
      e('fin-1', { schwierigkeit: 1 }),
      e('fin-2', { schwierigkeit: 2 }),
      e('fin-3', { schwierigkeit: 3 }),
      e('fin-4', { schwierigkeit: 3 }),
    ];
    const leer = Object.fromEntries(
      [
        'schaetzWette',
        'werVonUns',
        'glaubstDuMir',
        'handAufsHerz',
        'fachgebiet',
        'kennstDuMich',
        'hoeherOderTiefer',
        'zeitstrahl',
        'summen',
        'geraeuschemacher',
        'umrisseFlaggen',
        'topZehn',
        'knappDaneben',
        'exot',
        'erfundeneWahrheit',
        'einerMeinung',
        'fuenfHinweise',
        'ichTrauMirDasZu',
      ].map((s) => [s, []]),
    );
    const quelle = inhaltsQuelle(
      { ...leer, finale } as never,
      { 'fin-4': 5 },
      { schwierigkeit: 1, ab18: false },
    );
    const ids = (stufe: 1 | 2 | 3, anzahl: number) =>
      quelle('finale', anzahl, new Set(), new Zufall(1), stufe).map((x) => x.id);
    expect(ids(3, 2)).toEqual(['fin-3', 'fin-4']);
    expect(ids(3, 5)).toEqual(['fin-3', 'fin-4']);
    expect(ids(2, 3)).toEqual(['fin-2']);
  });
});
