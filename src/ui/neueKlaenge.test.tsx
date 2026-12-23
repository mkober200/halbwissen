import '@/i18n';
import { act, render, renderHook, screen } from '@testing-library/react-native';

import { useErgebnisKlang } from './ergebnisKlang';
import { Timer } from './Timer';
import { ZEIT_UM_MS, ZeitUmEinblendung } from './ZeitUmEinblendung';

const mockKlang = jest.fn();
jest.mock('@/ui/klang', () => ({ useKlang: () => mockKlang, stoppeKlang: jest.fn() }));

const gespielt = (name: string) => mockKlang.mock.calls.filter(([k]) => k === name).length;

describe('Neue Klänge (DECISIONS.md „Neue Klänge“)', () => {
  beforeEach(() => mockKlang.mockClear());

  it('spielt richtig oder falsch einmal pro Tipp', async () => {
    const { rerender } = await renderHook(
      ({ e, k }: { e: boolean | null; k: number }) => useErgebnisKlang(e, k),
      { initialProps: { e: null as boolean | null, k: 0 } },
    );
    expect(mockKlang).not.toHaveBeenCalled();
    await rerender({ e: true, k: 1 });
    await rerender({ e: true, k: 1 });
    expect(gespielt('richtig')).toBe(1);
    await rerender({ e: false, k: 2 });
    expect(gespielt('falsch')).toBe(1);
    // Ohne neuen Schlüssel erst wieder nach einer Pause (null).
    await rerender({ e: null, k: 2 });
    await rerender({ e: false, k: 2 });
    expect(gespielt('falsch')).toBe(2);
  });

  it('klopft in den letzten 5 Sekunden je Sekunde einmal, von countdown5 bis countdown1', async () => {
    jest.useFakeTimers();
    await render(<Timer dauerMs={8_000} laeuft />);
    await act(() => jest.advanceTimersByTime(8_500));
    const folge = mockKlang.mock.calls.map(([k]) => k).filter((k) => k.startsWith('countdown'));
    expect(folge).toEqual(['countdown5', 'countdown4', 'countdown3', 'countdown2', 'countdown1']);
    jest.useRealTimers();
  });

  it('zeigt „Zeit um!“ mit Klang nur, wo man etwas verpasst; sonst und bei den anderen bleibt es still', async () => {
    jest.useFakeTimers();
    for (const props of [{ leise: true, zeitUm: true }, {}]) {
      const still = await render(
        <>
          <Timer dauerMs={2_000} laeuft {...props} />
          <ZeitUmEinblendung />
        </>,
      );
      await act(() => jest.advanceTimersByTime(2_500));
      expect(screen.queryByTestId('zeit-um')).toBeNull();
      expect(gespielt('zeitUm')).toBe(0);
      await still.unmount();
    }

    await render(
      <>
        <Timer dauerMs={2_000} laeuft zeitUm />
        <ZeitUmEinblendung />
      </>,
    );
    await act(() => jest.advanceTimersByTime(2_500));
    expect(screen.getByText('Zeit um!')).toBeOnTheScreen();
    expect(gespielt('zeitUm')).toBe(1);
    await act(() => jest.advanceTimersByTime(ZEIT_UM_MS + 500));
    expect(screen.queryByTestId('zeit-um')).toBeNull();
    jest.useRealTimers();
  });
});
