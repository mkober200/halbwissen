import { findeDubletten } from './dubletten';

const e = (id: string, text: string, spiel = 'schaetzWette') => ({ id, spiel, text });

describe('Dubletten (SPEC 17.9)', () => {
  it('findet gleiche Fragen trotz anderer Schreibweise', () => {
    const d = findeDubletten([
      e('a', 'Wie viele Kühe leben in Deutschland?'),
      e('b', 'Wie viele Kuehe leben in Deutschland'),
      e('c', 'Wie hoch ist die Zugspitze?'),
    ]);
    expect(d.map((x) => [x.erster, x.zweiter])).toEqual([['a', 'b']]);
  });

  it('findet Fragen mit vertauschten Wörtern', () => {
    expect(
      findeDubletten([
        e('a', 'Wer würde am ehesten im Kino einschlafen?'),
        e('b', 'Wer würde im Kino am ehesten einschlafen?'),
      ]),
    ).toHaveLength(1);
  });

  it('lässt verschiedene Fragen und andere Spiele in Ruhe', () => {
    expect(
      findeDubletten([
        e('a', 'Wie viele Kühe leben in Deutschland?'),
        e('b', 'Wie viele Schweine leben in Deutschland?'),
        e('c', 'Wie viele Kühe leben in Deutschland?', 'finale'),
      ]),
    ).toEqual([]);
  });
});
