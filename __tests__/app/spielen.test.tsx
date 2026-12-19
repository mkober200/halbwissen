import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

import Spielen from '../../app/spielen';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));
const mockRouter = (jest.requireMock('expo-router') as { router: Record<string, jest.Mock> })
  .router;

describe('Modus wählen', () => {
  it('zeigt die drei Modi aus SPEC 4.1, die Lobby noch mit dem Schild „Bald“', async () => {
    await render(<Spielen />);
    expect(screen.getByText('Modus wählen')).toBeOnTheScreen();
    for (const [id, name] of [
      ['modus-lobby-erstellen', 'Lobby erstellen'],
      ['modus-lobby-beitreten', 'Lobby beitreten'],
    ] as const) {
      const karte = screen.getByTestId(id);
      expect(karte).toBeDisabled();
      expect(karte).toHaveAccessibleName(`${name}. Noch nicht verfügbar.`);
    }
    expect(screen.getAllByText('Bald')).toHaveLength(2);
  });

  it('führt mit „Ein Handy“ zur Spielerauswahl', async () => {
    await render(<Spielen />);
    expect(screen.getByTestId('modus-ein-handy')).toBeEnabled();
    await fireEvent.press(screen.getByTestId('modus-ein-handy'));
    expect(mockRouter.push).toHaveBeenCalledWith('/ein-handy');
  });

  it('führt mit „Zurück“ zum Startbildschirm', async () => {
    await render(<Spielen />);
    await fireEvent.press(screen.getByLabelText('Zurück'));
    expect(mockRouter.back).toHaveBeenCalled();
  });
});
