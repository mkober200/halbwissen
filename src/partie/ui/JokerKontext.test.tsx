import { render, screen } from '@testing-library/react-native';
import '@/i18n';

import { zeitHalbiertVon } from '@/engine/joker';
import { HinweisEinblendung } from '@/ui/HinweisEinblendung';

import { JokerKontext, useHalbiertHinweis } from './JokerKontext';

function Zug({ spieler, aktiv }: { spieler: string; aktiv: boolean }) {
  useHalbiertHinweis(spieler, aktiv);
  return null;
}

const wirkung = {
  halbiert: new Set(['lea']),
  halbiertVon: new Map([['lea', 'Mia']]),
  doppelt: new Set<string>(),
};

describe('Zeit halbieren: Hinweis für den Getroffenen (Lars 24.12.2026)', () => {
  it('findet, wer wessen Zeit halbiert hat', () => {
    const runde = [{ typ: 'zeitHalbieren' as const, spieler: 'mia', ziel: 'lea' }];
    expect([...zeitHalbiertVon({ runde } as never)]).toEqual([['lea', 'mia']]);
  });

  it('zeigt „Mia hat deine Zeit halbiert!“ nur dem Getroffenen in seinem Zug', async () => {
    await render(
      <JokerKontext.Provider value={wirkung}>
        <HinweisEinblendung />
        <Zug spieler="ben" aktiv />
        <Zug spieler="lea" aktiv={false} />
      </JokerKontext.Provider>,
    );
    expect(screen.queryByTestId('hinweis')).toBeNull();
    await screen.unmount();
    await render(
      <JokerKontext.Provider value={wirkung}>
        <HinweisEinblendung />
        <Zug spieler="lea" aktiv />
      </JokerKontext.Provider>,
    );
    expect(screen.getByTestId('hinweis')).toHaveTextContent('Mia hat deine Zeit halbiert!');
  });
});
