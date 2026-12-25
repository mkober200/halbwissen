import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { WeiterKnopf } from './gemeinsam';
import { LOBBY_WEITER_SPERRE_MS, WeiterKontext } from './WeiterKontext';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('Weiter nach einer Auflösung (DECISIONS.md „Mehr Zeit beim Wählen und nach Auflösungen“)', () => {
  it('ist beim Lobby-Host 5 Sekunden gesperrt und zählt sichtbar herunter', async () => {
    const weiter = jest.fn();
    await render(
      <WeiterKontext.Provider value={{ wartenAuf: null }}>
        <WeiterKnopf onPress={weiter} />
      </WeiterKontext.Provider>,
    );
    expect(LOBBY_WEITER_SPERRE_MS).toBe(5_000);
    expect(screen.getByText('Weiter (5)')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('partie-weiter'));
    expect(weiter).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(4_000);
    });
    expect(screen.getByText('Weiter (1)')).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(1_100);
    });
    expect(screen.getByText('Weiter')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('partie-weiter'));
    expect(weiter).toHaveBeenCalledTimes(1);
  });

  it('wartet am einen Handy und mit „sofort“ nicht', async () => {
    const weiter = jest.fn();
    const { rerender } = await render(<WeiterKnopf onPress={weiter} />);
    expect(screen.getByText('Weiter')).toBeOnTheScreen();
    await rerender(
      <WeiterKontext.Provider value={{ wartenAuf: null }}>
        <WeiterKnopf onPress={weiter} sofort key="neu" />
      </WeiterKontext.Provider>,
    );
    expect(screen.getByText('Weiter')).toBeOnTheScreen();
  });

  it('zeigt den anderen Handys weiter, auf wen sie warten', async () => {
    await render(
      <WeiterKontext.Provider value={{ wartenAuf: 'Mia' }}>
        <WeiterKnopf onPress={() => {}} />
      </WeiterKontext.Provider>,
    );
    expect(screen.getByTestId('partie-wartet')).toBeOnTheScreen();
    expect(screen.queryByTestId('partie-weiter')).toBeNull();
  });
});
