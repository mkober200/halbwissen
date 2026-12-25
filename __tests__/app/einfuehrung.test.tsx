import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';

import Einfuehrung from '../../app/einfuehrung';

jest.mock('expo-router', () => ({
  router: {
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
    canDismiss: jest.fn(() => false),
    dismissTo: jest.fn(),
  },
}));
const mockRouter = (jest.requireMock('expo-router') as { router: Record<string, jest.Mock> })
  .router;

const werte = () => useEinstellungsStore.getState().werte;

beforeEach(() => {
  jest.clearAllMocks();
  useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN, geladen: true });
});

async function weiter() {
  await fireEvent.press(screen.getByTestId('einfuehrung-weiter'));
}

describe('Einführung', () => {
  it('führt durch Willkommen, drei Karten, Probierrunde und Name/Avatar und speichert alles', async () => {
    await render(<Einfuehrung />);
    expect(screen.getByTestId('einfuehrung-willkommen')).toBeOnTheScreen();
    expect(screen.getByText('Schritt 1 von 4')).toBeOnTheScreen();

    await weiter();
    expect(
      screen.getByText('Jeder startet mit 1.000 Chips. Wissen, Bluffen und Wetten bringen mehr.'),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Spielt mit einem Handy, das ihr herumreicht, oder jeder an seinem eigenen.',
      ),
    ).toBeOnTheScreen();
    expect(
      screen.getByText('Vor jeder Runde erklärt eine Karte das Spiel. Das „?“ hilft jederzeit.'),
    ).toBeOnTheScreen();
    await weiter();
    await weiter();
    await weiter();

    // Probierrunde (SPEC 11 Schritt 3): echte Spielkarte, dann allein stoppen.
    expect(screen.getByText('Schritt 3 von 4')).toBeOnTheScreen();
    expect(screen.getByTestId('spielkarte-innereUhr')).toBeOnTheScreen();
    expect(screen.queryByTestId('einfuehrung-weiter')).toBeNull();
    await fireEvent.press(screen.getByTestId('spielkarte-los'));
    expect(screen.getByTestId('probe-timer')).toBeOnTheScreen();
    expect(screen.getByTestId('probe-chips')).toHaveTextContent(/1\.000/);
    await fireEvent.press(screen.getByTestId('uhr-start'));
    expect(screen.queryByTestId('probe-timer')).toBeNull();
    await fireEvent.press(screen.getByTestId('uhr-stopp'));
    expect(screen.getByTestId('probe-abweichung')).toHaveTextContent(/s daneben!/);
    expect(screen.getByText(/bekommt, wer am genauesten stoppt, \+150 Chips/)).toBeOnTheScreen();
    expect(screen.getByTestId('probe-chips')).toHaveTextContent(/1\.000/);
    await fireEvent.press(screen.getByTestId('probe-weiter'));

    expect(screen.getByText('Wer spielt hier?')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByTestId('profil-name'), '  Lisa  ');
    await fireEvent.press(screen.getByTestId('teil-frisur-5'));
    await fireEvent.press(screen.getByTestId('reiter-kleidung'));
    await fireEvent.press(screen.getByTestId('teil-farbe-5'));
    await fireEvent.press(screen.getByText('Fertig'));

    expect(werte().name).toBe('Lisa');
    expect(werte().avatar).toMatchObject({ frisur: 5, farbe: 5 });
    expect(werte().einfuehrungGesehen).toBe(true);
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
  });

  it('zählt in der Probierrunde ohne Stopp als keine Eingabe und lässt nochmal spielen', async () => {
    jest.useFakeTimers();
    try {
      await render(<Einfuehrung />);
      for (let i = 0; i < 4; i += 1) await weiter();
      await fireEvent.press(screen.getByTestId('spielkarte-los'));
      await act(async () => {
        jest.advanceTimersByTime(31_000);
      });
      expect(screen.getByText('Diesmal keine Zeit gestoppt.')).toBeOnTheScreen();
      await fireEvent.press(screen.getByTestId('probe-nochmal'));
      expect(screen.getByTestId('uhr-start')).toBeOnTheScreen();
    } finally {
      jest.useRealTimers();
    }
  });

  it.each([0, 1, 2, 4])(
    '„Überspringen“ nach %i-mal „Weiter“ führt zu Name und Avatar, nicht zum Start',
    async (schritte) => {
      await render(<Einfuehrung />);
      for (let i = 0; i < schritte; i += 1) await weiter();
      await fireEvent.press(screen.getByTestId('einfuehrung-ueberspringen'));
      expect(screen.getByText('Wer spielt hier?')).toBeOnTheScreen();
      expect(screen.queryByTestId('einfuehrung-ueberspringen')).toBeNull();
      expect(werte().einfuehrungGesehen).toBe(false);
      expect(mockRouter.replace).not.toHaveBeenCalled();
    },
  );

  it('geht ohne Namen nicht weiter', async () => {
    await render(<Einfuehrung />);
    await fireEvent.press(screen.getByTestId('einfuehrung-ueberspringen'));
    expect(screen.getByText('Gib deinen Namen ein, dann geht es los.')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByTestId('profil-name'), '   ');
    await weiter();
    expect(werte().einfuehrungGesehen).toBe(false);
    expect(mockRouter.replace).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId('profil-name'), 'Tom');
    await weiter();
    expect(werte().name).toBe('Tom');
    expect(werte().avatar).not.toBeNull();
    expect(werte().einfuehrungGesehen).toBe(true);
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
  });

  it('springt aus den Einstellungen zurück zum vorhandenen Startbildschirm', async () => {
    mockRouter.canDismiss.mockReturnValue(true);
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, name: 'Lisa', einfuehrungGesehen: true },
      geladen: true,
    });
    await render(<Einfuehrung />);
    await fireEvent.press(screen.getByTestId('einfuehrung-ueberspringen'));
    await weiter();
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/start');
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });
});
