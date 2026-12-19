import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

import Spielen from '../../app/spielen';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
const mockRouter = (jest.requireMock('expo-router') as { router: Record<string, jest.Mock> })
  .router;

describe('Modus wählen', () => {
  it('zeigt die drei Modi aus SPEC 4.1, noch mit dem Schild „Bald“', async () => {
    await render(<Spielen />);
    expect(screen.getByText('Modus wählen')).toBeOnTheScreen();
    for (const [id, name] of [
      ['modus-ein-handy', 'Ein Handy'],
      ['modus-lobby-erstellen', 'Lobby erstellen'],
      ['modus-lobby-beitreten', 'Lobby beitreten'],
    ] as const) {
      const karte = screen.getByTestId(id);
      expect(karte).toBeDisabled();
      expect(karte).toHaveAccessibleName(`${name}. Noch nicht verfügbar.`);
    }
    expect(screen.getAllByText('Bald')).toHaveLength(3);
  });

  it('führt mit „Zurück“ zum Startbildschirm', async () => {
    await render(<Spielen />);
    await fireEvent.press(screen.getByLabelText('Zurück'));
    expect(mockRouter.back).toHaveBeenCalled();
  });
});
