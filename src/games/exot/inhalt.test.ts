import { ladeGebuendeltePools } from '../../content/gebuendelt';
import { normalisiere } from '../../content/antwort';
import { anfangsbuchstabe, type ExotEintrag, exotEintragSchema, hatWortMit } from './inhalt';
import { findeInListe } from './logic';

const aufgaben = ladeGebuendeltePools().exot as unknown as ExotEintrag[];

describe('Exot-Inhalte (SPEC 6.5, 17.4)', () => {
  it('hat genug Aufgaben', () => {
    expect(aufgaben.length).toBeGreaterThanOrEqual(150);
  });

  it('hat jede Kombination aus Thema und Buchstabe nur einmal', () => {
    const paare = aufgaben.map((a) => `${a.thema}|${a.buchstabe}`);
    expect(new Set(paare).size).toBe(paare.length);
  });

  it('hat in keiner Liste eine Antwort oder einen Alias doppelt', () => {
    for (const a of aufgaben) {
      const formen = a.antworten.flatMap((x) => [x.antwort, ...x.aliase]).map(normalisiere);
      expect({ id: a.id, doppelt: formen.filter((f, i) => formen.indexOf(f) !== i) }).toEqual({
        id: a.id,
        doppelt: [],
      });
    }
  });

  it('findet jede Antwort der Liste bei sich selbst wieder', () => {
    for (const a of aufgaben) {
      a.antworten.forEach((x, i) => {
        expect({ id: a.id, antwort: x.antwort, index: findeInListe(x.antwort, a) }).toEqual({
          id: a.id,
          antwort: x.antwort,
          index: i,
        });
      });
    }
  });

  it('prüft Anfangsbuchstaben und Aliase im Schema', () => {
    expect(anfangsbuchstabe('Ärmel')).toBe('A');
    expect(anfangsbuchstabe('Świątek')).toBe('S');
    expect(hatWortMit('Johann Sebastian Bach', 'B')).toBe(true);
    expect(hatWortMit('Eisbär', 'P')).toBe(false);
    const basis = {
      id: 'ex-000999',
      spiel: 'exot',
      kategorie: 'Natur & Tiere',
      schwierigkeit: 1,
      altersstufe: 'familie',
      sprache: 'de',
      tags: [],
      version: 1,
      thema: 'Tier',
      buchstabe: 'P',
      antworten: Array.from({ length: 15 }, (_, i) => ({ antwort: `P${i}tier`, aliase: [] })),
    };
    expect(exotEintragSchema.safeParse(basis).success).toBe(true);
    const toterAlias = {
      ...basis,
      antworten: [{ antwort: 'Polarbär', aliase: ['Eisbär'] }, ...basis.antworten.slice(1)],
    };
    expect(exotEintragSchema.safeParse(toterAlias).success).toBe(false);
  });
});
