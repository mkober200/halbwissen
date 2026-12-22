import '@/i18n';
import { act, render } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';

import { Timer } from './Timer';

/** DECISIONS.md „Timer: in den letzten 5 Sekunden vibriert es jede Sekunde“. */
describe('Timer: Vibration in den letzten 5 Sekunden', () => {
  let takt: jest.SpyInstance;
  let ende: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    takt = jest.spyOn(Haptics, 'impactAsync').mockResolvedValue();
    ende = jest.spyOn(Haptics, 'notificationAsync').mockResolvedValue();
    haptik(true);
  });
  afterEach(() => jest.useRealTimers());

  function haptik(an: boolean) {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, haptik: an },
      geladen: true,
    });
  }

  it('vibriert bei 5, 4, 3, 2 und 1 Sekunde je einmal und am Ende noch einmal', async () => {
    await render(<Timer dauerMs={10_000} laeuft />);
    await act(() => jest.advanceTimersByTime(4_900));
    expect(takt).not.toHaveBeenCalled();
    // Mit jeder weiteren Sekunde genau eine Vibration mehr.
    for (let n = 1; n <= 5; n += 1) {
      await act(() => jest.advanceTimersByTime(n === 1 ? 200 : 1_000));
      expect(takt).toHaveBeenCalledTimes(n);
    }
    expect(takt).toHaveBeenLastCalledWith(Haptics.ImpactFeedbackStyle.Medium);
    expect(ende).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTime(1_000));
    expect(takt).toHaveBeenCalledTimes(5);
    expect(ende).toHaveBeenCalledTimes(1);
    expect(ende).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Warning);
  });

  it('vibriert in der Pause nicht und danach nicht doppelt', async () => {
    const ansicht = await render(<Timer dauerMs={10_000} laeuft />);
    await act(() => jest.advanceTimersByTime(6_500));
    // Noch 3,5 Sekunden: vibriert hat es bei 5 und bei 4.
    expect(takt).toHaveBeenCalledTimes(2);
    await ansicht.rerender(<Timer dauerMs={10_000} laeuft={false} />);
    await act(() => jest.advanceTimersByTime(30_000));
    expect(takt).toHaveBeenCalledTimes(2);
    await ansicht.rerender(<Timer dauerMs={10_000} laeuft />);
    await act(() => jest.advanceTimersByTime(4_000));
    // Dazu kommen nur noch 3, 2 und 1.
    expect(takt).toHaveBeenCalledTimes(5);
    expect(ende).toHaveBeenCalledTimes(1);
  });

  it('ein kurzer Timer vibriert nur für die Sekunden, die er hat', async () => {
    await render(<Timer dauerMs={3_000} laeuft />);
    await act(() => jest.advanceTimersByTime(3_500));
    expect(takt).toHaveBeenCalledTimes(3);
    expect(ende).toHaveBeenCalledTimes(1);
  });

  it('bleibt ruhig, wenn Haptik aus ist oder die Uhr nur die Zeit der anderen zeigt', async () => {
    haptik(false);
    const aus = await render(<Timer dauerMs={6_000} laeuft />);
    await act(() => jest.advanceTimersByTime(7_000));
    aus.unmount();
    haptik(true);
    await render(<Timer dauerMs={6_000} laeuft leise />);
    await act(() => jest.advanceTimersByTime(7_000));
    expect(takt).not.toHaveBeenCalled();
    expect(ende).not.toHaveBeenCalled();
  });
});
