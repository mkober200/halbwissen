import '@/i18n';

import { fireEvent, render, screen, within } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';

import Einstellungen from '../../app/einstellungen';
import Profil from '../../app/einstellungen/profil';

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

describe('Einstellungen', () => {
  it('ändert Sound, Haptik, Schriftgröße und Bewegung sofort', async () => {
    await render(<Einstellungen />);
    expect(werte().sound).toBe(true);
    await fireEvent.press(screen.getByTestId('einstellungen-sound'));
    expect(werte().sound).toBe(false);
    await fireEvent.press(screen.getByTestId('einstellungen-haptik'));
    expect(werte().haptik).toBe(false);
    await fireEvent.press(screen.getByText('Groß'));
    expect(werte().schriftgroesse).toBe('gross');
    await fireEvent.press(within(screen.getByTestId('einstellungen-bewegung')).getByText('An'));
    expect(werte().bewegung).toBe('reduziert');
  });

  it('zeigt keine Altersstufe mehr, die wählt man beim Spielstart', async () => {
    await render(<Einstellungen />);
    expect(screen.queryByText('18+')).toBeNull();
    expect(screen.queryByText('Familie')).toBeNull();
  });

  it('öffnet die Einführung und zeigt keine Bausteine in der Store-Version', async () => {
    await render(<Einstellungen />);
    await fireEvent.press(screen.getByTestId('einstellungen-einfuehrung'));
    expect(mockRouter.push).toHaveBeenCalledWith('/einfuehrung');
    expect(screen.queryByTestId('einstellungen-bausteine')).toBeNull();
  });
});

describe('Profil', () => {
  it('kürzt Namen auf 16 Zeichen und speichert ohne Leerzeichen am Rand', async () => {
    await render(<Profil />);
    await fireEvent.changeText(screen.getByTestId('profil-name'), 'Maximilian-Alexander ');
    expect(screen.getByText('16 von 16 Zeichen')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('profil-speichern'));
    expect(werte().name).toBe('Maximilian-Alexa');
    expect(werte().avatar).not.toBeNull();
  });

  it('speichert keinen leeren Namen', async () => {
    await render(<Profil />);
    await fireEvent.changeText(screen.getByTestId('profil-name'), '  ');
    await fireEvent.press(screen.getByTestId('profil-speichern'));
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});
