import '@/i18n';
import { act, render, screen } from '@testing-library/react-native';

import { NACHSTELLEN_AB_MS, Timer } from './Timer';

/**
 * Lobby-Test 25.12., A8: Stellt die Spielleitung dieselbe Frist neu (Wechsel der Spielleitung,
 * Neuladen), folgt die Uhr auf dem Handy, statt mit der alten Zeit weiterzuzählen.
 */
describe('Timer: folgt der Frist der Spielleitung', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(1_000_000);
  });
  afterEach(() => jest.useRealTimers());

  const uhr = (endet: number | null, restMs: number, abgelaufen?: () => void) => (
    <Timer
      dauerMs={30_000}
      festeZeit
      leise
      bis={{ endet, restMs }}
      laeuft={endet !== null}
      onAbgelaufen={abgelaufen}
      testID="uhr"
    />
  );
  const sekunden = () => screen.getByTestId('uhr').props.accessibilityLabel as string;

  it('zeigt die volle Zeit, wenn die neue Spielleitung die Frist von vorn beginnt', async () => {
    const ansicht = await render(uhr(Date.now() + 12_000, 12_000));
    await act(() => jest.advanceTimersByTime(4_000));
    expect(sekunden()).toContain('8');
    // Die neue Spielleitung gibt wieder die ganzen 30 Sekunden.
    await ansicht.rerender(uhr(Date.now() + 30_000, 30_000));
    await act(() => jest.advanceTimersByTime(200));
    expect(sekunden()).toContain('30');
    await act(() => jest.advanceTimersByTime(10_000));
    expect(sekunden()).toContain('20');
  });

  it('zeigt weniger Zeit, wenn das Handy zuerst einen alten Stand bekam', async () => {
    const ansicht = await render(uhr(Date.now() + 27_000, 27_000));
    await ansicht.rerender(uhr(Date.now() + 23_000, 23_000));
    await act(() => jest.advanceTimersByTime(200));
    expect(sekunden()).toContain('23');
  });

  it('läuft noch einmal, wenn sie schon bei 0 stand und es wieder Zeit gibt', async () => {
    const abgelaufen = jest.fn();
    const ansicht = await render(uhr(Date.now() + 2_000, 2_000, abgelaufen));
    await act(() => jest.advanceTimersByTime(2_500));
    expect(sekunden()).toContain('0');
    expect(abgelaufen).toHaveBeenCalledTimes(1);
    await ansicht.rerender(uhr(Date.now() + 30_000, 30_000, abgelaufen));
    await act(() => jest.advanceTimersByTime(5_200));
    expect(sekunden()).toContain('25');
    await act(() => jest.advanceTimersByTime(25_000));
    expect(abgelaufen).toHaveBeenCalledTimes(2);
  });

  it('springt nicht bei kleinen Unterschieden, die nur vom Netz kommen', async () => {
    const ansicht = await render(uhr(Date.now() + 20_000, 20_000));
    await act(() => jest.advanceTimersByTime(5_000));
    // Derselbe Stand kommt noch einmal an, das Ende liegt nur wenig anders.
    await ansicht.rerender(uhr(Date.now() + 15_000 + NACHSTELLEN_AB_MS - 100, 15_900));
    await act(() => jest.advanceTimersByTime(4_000));
    expect(sekunden()).toContain('11');
  });

  it('übernimmt in der Pause den Rest der Spielleitung und läuft danach damit weiter', async () => {
    const ansicht = await render(uhr(Date.now() + 20_000, 20_000));
    await act(() => jest.advanceTimersByTime(5_000));
    // Pause: Die Spielleitung meldet 12 Sekunden Rest (das Handy hätte 15 gezeigt).
    await ansicht.rerender(uhr(null, 12_000));
    await act(() => jest.advanceTimersByTime(60_000));
    expect(sekunden()).toContain('12');
    await ansicht.rerender(uhr(Date.now() + 12_000, 12_000));
    await act(() => jest.advanceTimersByTime(2_000));
    expect(sekunden()).toContain('10');
  });
});
