import '@/i18n';

import { act, render, screen } from '@testing-library/react-native';

import type { Spieler } from '@/engine/typen';

import { LOBBY_RUNDEN } from './runden';
import { Warten, WarteUhrKontext } from './zug';

const SPIELER: Spieler[] = ['a', 'b'].map((id) => ({ id, name: id, avatar: null, chips: 1_000 }));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

/** DECISIONS.md „Timer: genug Zeit und Eingetipptes zählt“. */
describe('Warten in der Lobby', () => {
  it('zeigt, wie lange die anderen noch haben, mit der schon gelaufenen Zeit', async () => {
    const uhr = { name: 'x', dauerMs: 30_000, endet: Date.now() + 12_000, restMs: 30_000 };
    await render(
      <WarteUhrKontext.Provider value={uhr}>
        <Warten offen={['b']} spieler={SPIELER} abgegeben={null} />
      </WarteUhrKontext.Provider>,
    );
    expect(screen.getByTestId('warten-timer')).toHaveTextContent('12');
    await act(async () => {
      jest.advanceTimersByTime(2_000);
    });
    expect(screen.getByTestId('warten-timer')).toHaveTextContent('10');
  });

  it('zeigt keine Uhr, wenn keine Zeit läuft', async () => {
    await render(<Warten offen={['b']} spieler={SPIELER} abgegeben={null} />);
    expect(screen.queryByTestId('warten-timer')).toBeNull();
  });

  it('zeigt „ist am Zug“, wenn einer allein dran ist, sonst „Noch 1 überlegt“', async () => {
    await render(<Warten offen={['b']} spieler={SPIELER} amZug />);
    expect(screen.getByTestId('lobby-noch-dran')).toHaveTextContent('b ist am Zug');
    await screen.unmount();
    await render(<Warten offen={['b']} spieler={SPIELER} />);
    expect(screen.getByTestId('lobby-noch-dran')).toHaveTextContent('Noch 1 überlegt');
    await screen.unmount();
    // Sind mehrere offen, passt „ist am Zug“ nicht.
    await render(<Warten offen={['a', 'b']} spieler={SPIELER} amZug />);
    expect(screen.getByTestId('lobby-noch-dran')).toHaveTextContent('Noch 2 überlegen');
  });

  it('„Glaubst du mir?“: Der Sprecher ist am Zug, beim Wetten überlegen die anderen', () => {
    const amZug = LOBBY_RUNDEN.glaubstDuMir?.amZug;
    expect(amZug?.({ schritt: 'sprechen' })).toBe(true);
    expect(amZug?.({ schritt: 'wetten' })).toBe(false);
    expect(amZug?.(null)).toBe(false);
  });
});
