import '@/i18n';

import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '../einstellungen/schema';
import { useEinstellungsStore } from '../einstellungen/store';
import { useNachWerbung, werbeDienst } from './index';
import { erstelleProbeWerbung, useProbeWerbung } from './probe';
import { ProbeWerbung } from './ProbeWerbung';

describe('Werbung nach der Partie', () => {
  it('geht mit Vollversion sofort weiter', async () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, vollversion: true },
      geladen: true,
    });
    const zeige = jest.spyOn(werbeDienst(), 'zeige');
    const weiter = jest.fn();
    const { result } = await renderHook(() => useNachWerbung());
    result.current(weiter);
    expect(weiter).toHaveBeenCalledTimes(1);
    expect(zeige).not.toHaveBeenCalled();
    zeige.mockRestore();
  });

  it('zeigt ohne Vollversion erst die Werbung, dann geht es weiter', async () => {
    useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN, geladen: true });
    let schliessen: () => void = () => undefined;
    const zeige = jest.spyOn(werbeDienst(), 'zeige').mockImplementation(
      () =>
        new Promise<void>((fertig) => {
          schliessen = fertig;
        }),
    );
    const weiter = jest.fn();
    const { result } = await renderHook(() => useNachWerbung());
    result.current(weiter);
    expect(zeige).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    expect(weiter).not.toHaveBeenCalled();
    await act(async () => {
      schliessen();
      await Promise.resolve();
    });
    expect(weiter).toHaveBeenCalledTimes(1);
    zeige.mockRestore();
  });

  it('zeigt in der Testversion eine Probe-Werbung, die man schließen kann', async () => {
    const dienst = erstelleProbeWerbung();
    await render(<ProbeWerbung />);
    expect(screen.queryByTestId('probe-werbung')).toBeNull();
    let fertig = false;
    let gezeigt: Promise<void> = Promise.resolve();
    await act(async () => {
      gezeigt = dienst.zeige().then(() => {
        fertig = true;
      });
    });
    expect(screen.getByText('Hier kommt Werbung')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('probe-werbung-zu'));
    await gezeigt;
    expect(fertig).toBe(true);
    expect(useProbeWerbung.getState().offen).toBe(false);
    expect(screen.queryByTestId('probe-werbung')).toBeNull();
  });
});
