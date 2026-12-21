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
  altersstufe: 'standard',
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

  it('zeigt nur die eigene Altersstufe und darunter (SPEC 15.3)', () => {
    const pool = [
      e('f'),
      e('s', { altersstufe: 'standard' }),
      e('x', { altersstufe: 'erwachsen' }),
    ];
    const ids = (stufe: Poolauswahl['altersstufe']) =>
      ziehe(pool, auswahl({ anzahl: 3, altersstufe: stufe }))
        .map((x) => x.id)
        .sort();
    expect(ids('familie')).toEqual(['f']);
    expect(ids('standard')).toEqual(['f', 's']);
    expect(ids('erwachsen')).toEqual(['f', 's', 'x']);
  });

  it('zieht zuerst Einträge genau der eingestellten Stufe, dann die darunter', () => {
    const pool = [
      e('f1'),
      e('f2'),
      e('s1', { altersstufe: 'standard' }),
      e('x1', { altersstufe: 'erwachsen' }),
      e('x2', { altersstufe: 'erwachsen' }),
    ];
    for (let seed = 1; seed < 20; seed += 1) {
      const ids = (stufe: Poolauswahl['altersstufe'], anzahl: number) =>
        ziehe(pool, auswahl({ anzahl, altersstufe: stufe, zufall: new Zufall(seed) }))
          .map((x) => x.id)
          .sort();
      expect(ids('erwachsen', 2)).toEqual(['x1', 'x2']);
      expect(ids('erwachsen', 3)).toHaveLength(3);
      expect(ids('erwachsen', 3).slice(-2)).toEqual(['x1', 'x2']);
      expect(ids('standard', 1)).toEqual(['s1']);
      expect(ids('familie', 2)).toEqual(['f1', 'f2']);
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
        emojiRaetsel: [],
        umrisseFlaggen: [],
        topZehn: [],
        exot: [],
        erfundeneWahrheit: [],
        einerMeinung: [],
        fuenfHinweise: [],
        ichTrauMirDasZu: [],
      },
      {},
      'standard',
    );
    expect(quelle('stechen', 3, new Set(), new Zufall(1)).map((x) => x.id)).toEqual(['sw-1']);
    expect(quelle('glaubstDuMir', 3, new Set(), new Zufall(1)).map((x) => x.id)).toEqual(['wou-1']);
    expect(quelle('glaubstDuMir', 3, new Set(['wou-1']), new Zufall(1))).toEqual([]);
    expect(quelle('innereUhr', 3, new Set(), new Zufall(1))).toEqual([]);
  });
});
