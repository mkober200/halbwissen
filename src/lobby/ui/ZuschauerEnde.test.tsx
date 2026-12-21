import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import LobbyRaum from '../../../app/lobby/raum';
import { useLobbyStore } from '../store';
import { ZUSCHAUER_ENDE_SEKUNDEN, ZuschauerEnde } from './ZuschauerEnde';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
}));
jest.mock('@/bildschirme/zumStart', () => ({ zumStart: jest.fn() }));

const { zumStart } = jest.requireMock('@/bildschirme/zumStart') as { zumStart: jest.Mock };

beforeEach(() => jest.clearAllMocks());

describe('Zuschauer nach der Partie (DECISIONS.md)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('geht nach der Wartezeit von selbst zum Start und zählt sichtbar herunter', async () => {
    const start = jest.fn();
    await render(<ZuschauerEnde host="Mia" onZumStart={start} />);
    expect(screen.getByTestId('zuschauer-ende-text')).toHaveTextContent(
      `In ${ZUSCHAUER_ENDE_SEKUNDEN} Sekunden geht es zum Start.`,
    );
    await act(async () => {
      jest.advanceTimersByTime((ZUSCHAUER_ENDE_SEKUNDEN - 1) * 1000);
    });
    expect(screen.getByTestId('zuschauer-ende-text')).toHaveTextContent(
      'In 1 Sekunde geht es zum Start.',
    );
    expect(start).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('bleibt mit „Weiter zuschauen“ im Raum', async () => {
    const start = jest.fn();
    await render(<ZuschauerEnde host="Mia" onZumStart={start} />);
    await fireEvent.press(screen.getByTestId('weiter-zuschauen'));
    expect(screen.getByTestId('zuschauer-bleibt')).toHaveTextContent(
      /Startet Mia eine Revanche, geht es hier weiter\./,
    );
    expect(screen.queryByTestId('weiter-zuschauen')).toBeNull();
    await act(async () => {
      jest.advanceTimersByTime(ZUSCHAUER_ENDE_SEKUNDEN * 2000);
    });
    expect(start).not.toHaveBeenCalled();
  });
});

describe('Raum geschlossen', () => {
  afterEach(() => useLobbyStore.setState({ sicht: null, ende: null, zuschauer: false }));

  it('bringt Zuschauer ohne Nachfrage zum Start', async () => {
    useLobbyStore.setState({ sicht: null, ende: 'raum-weg', zuschauer: true });
    await render(<LobbyRaum />);
    expect(zumStart).toHaveBeenCalledTimes(1);
    expect(useLobbyStore.getState().ende).toBeNull();
    expect(screen.queryByTestId('lobby-ende')).toBeNull();
  });

  it('zeigt Spielern weiter den Grund', async () => {
    useLobbyStore.setState({ sicht: null, ende: 'raum-weg', zuschauer: false });
    await render(<LobbyRaum />);
    expect(screen.getByTestId('lobby-ende')).toHaveTextContent(/Raum geschlossen/);
    expect(zumStart).not.toHaveBeenCalled();
  });

  it('zeigt auch Zuschauern, wenn sie entfernt wurden', async () => {
    useLobbyStore.setState({ sicht: null, ende: 'entfernt', zuschauer: true });
    await render(<LobbyRaum />);
    expect(screen.getByTestId('lobby-ende')).toBeOnTheScreen();
    expect(zumStart).not.toHaveBeenCalled();
  });
});
