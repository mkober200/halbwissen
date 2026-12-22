import '@/i18n';

import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '../einstellungen/schema';
import { useEinstellungsStore } from '../einstellungen/store';
import { useMitOnlineGrenze, useNachWerbung, werbeDienst } from './index';
import { WerbeEbene } from './WerbeEbene';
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
        new Promise<boolean>((fertig) => {
          schliessen = () => fertig(true);
        }),
    );
    const art = jest.replaceProperty(werbeDienst(), 'art', 'admob');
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
    art.restore();
  });

  it('zeigt in der Testversion eine Probe-Werbung, die man schließen kann', async () => {
    const dienst = erstelleProbeWerbung();
    await render(<ProbeWerbung />);
    expect(screen.queryByTestId('probe-werbung')).toBeNull();
    let fertig = false;
    let gezeigt: Promise<unknown> = Promise.resolve();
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

jest.mock('./netz', () => ({ istOnline: jest.fn(() => Promise.resolve(true)) }));
// eslint-disable-next-line @typescript-eslint/no-require-imports
const netz = require('./netz') as { istOnline: jest.Mock };

describe('Werbung ohne Internet (DECISIONS „Werbung ohne Internet: eigene Werbung und Grenze“)', () => {
  const warte = () =>
    act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  afterEach(() => {
    netz.istOnline.mockImplementation(() => Promise.resolve(true));
  });

  it('zeigt ohne Werbung die eigene Werbung und zählt die Partie mit', async () => {
    useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN, geladen: true });
    const zeige = jest.spyOn(werbeDienst(), 'zeige').mockResolvedValue(false);
    const art = jest.replaceProperty(werbeDienst(), 'art', 'admob');
    const weiter = jest.fn();
    const { result } = await renderHook(() => useNachWerbung());
    await render(<WerbeEbene />);
    result.current(weiter);
    await warte();
    expect(screen.getByTestId('eigene-werbung')).toBeTruthy();
    expect(weiter).not.toHaveBeenCalled();
    expect(useEinstellungsStore.getState().werte.partienOhneWerbung).toBe(1);
    await fireEvent.press(screen.getByTestId('eigene-werbung-weiter'));
    await warte();
    expect(weiter).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('eigene-werbung')).toBeNull();
    zeige.mockRestore();
    art.restore();
  });

  it('setzt den Zähler nach einer echten Werbung zurück', async () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, partienOhneWerbung: 1 },
      geladen: true,
    });
    const zeige = jest.spyOn(werbeDienst(), 'zeige').mockResolvedValue(true);
    const art = jest.replaceProperty(werbeDienst(), 'art', 'admob');
    const weiter = jest.fn();
    const { result } = await renderHook(() => useNachWerbung());
    result.current(weiter);
    await warte();
    expect(weiter).toHaveBeenCalledTimes(1);
    expect(useEinstellungsStore.getState().werte.partienOhneWerbung).toBe(0);
    zeige.mockRestore();
    art.restore();
  });

  it('startet nach zwei Partien ohne Werbung offline erst, wenn das Handy online ist', async () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, partienOhneWerbung: 2 },
      geladen: true,
    });
    netz.istOnline.mockImplementation(() => Promise.resolve(false));
    const starten = jest.fn();
    const { result } = await renderHook(() => useMitOnlineGrenze());
    await render(<WerbeEbene />);
    result.current(starten);
    await warte();
    expect(screen.getByTestId('online-grenze')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('online-grenze-pruefen'));
    await warte();
    expect(screen.getByTestId('online-grenze-offline')).toBeTruthy();
    expect(starten).not.toHaveBeenCalled();
    netz.istOnline.mockImplementation(() => Promise.resolve(true));
    await fireEvent.press(screen.getByTestId('online-grenze-pruefen'));
    await warte();
    expect(starten).toHaveBeenCalledTimes(1);
    expect(useEinstellungsStore.getState().werte.partienOhneWerbung).toBe(0);
  });

  it('startet unter der Grenze und mit Vollversion sofort', async () => {
    const starten = jest.fn();
    const { result } = await renderHook(() => useMitOnlineGrenze());
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, partienOhneWerbung: 1 },
      geladen: true,
    });
    result.current(starten);
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, partienOhneWerbung: 7, vollversion: true },
      geladen: true,
    });
    result.current(starten);
    expect(starten).toHaveBeenCalledTimes(2);
  });
});
