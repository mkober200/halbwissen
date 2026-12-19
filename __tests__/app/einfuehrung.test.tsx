import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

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
  it('führt durch Willkommen, drei Karten und Name/Avatar und speichert alles', async () => {
    await render(<Einfuehrung />);
    expect(screen.getByTestId('einfuehrung-willkommen')).toBeOnTheScreen();
    expect(screen.getByText('Schritt 1 von 3')).toBeOnTheScreen();

    await weiter();
    expect(
      screen.getByText('Jeder startet mit 1.000 Chips. Wissen, Bluffen und Wetten bringen mehr.'),
    ).toBeOnTheScreen();
    expect(
      screen.getByText('Spielt mit einem Handy zum Herumreichen oder jeder mit seinem eigenen.'),
    ).toBeOnTheScreen();
    expect(
      screen.getByText('Vor jeder Runde erklärt eine Karte das Spiel. Das ‚?‘ hilft jederzeit.'),
    ).toBeOnTheScreen();
    await weiter();
    await weiter();
    await weiter();

    expect(screen.getByText('Wer spielt hier?')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByTestId('profil-name'), '  Lisa  ');
    await fireEvent.press(screen.getByTestId('figur-pinguin'));
    await fireEvent.press(screen.getByTestId('farbe-gold'));
    await fireEvent.press(screen.getByText('Fertig'));

    expect(werte().name).toBe('Lisa');
    expect(werte().avatar).toEqual({ figur: 5, farbe: 5 });
    expect(werte().einfuehrungGesehen).toBe(true);
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
  });

  it.each([0, 1, 2])('„Überspringen“ geht nach %i-mal „Weiter“ zum Start', async (schritte) => {
    await render(<Einfuehrung />);
    for (let i = 0; i < schritte; i += 1) await weiter();
    await fireEvent.press(screen.getByTestId('einfuehrung-ueberspringen'));
    expect(werte().einfuehrungGesehen).toBe(true);
    expect(werte().name).toBe('');
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
  });

  it('springt aus den Einstellungen zurück zum vorhandenen Startbildschirm', async () => {
    mockRouter.canDismiss.mockReturnValue(true);
    await render(<Einfuehrung />);
    await fireEvent.press(screen.getByTestId('einfuehrung-ueberspringen'));
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/start');
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });
});
