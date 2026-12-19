import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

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
  it('ändert Haptik, Schriftgröße und Bewegung sofort', async () => {
    await render(<Einstellungen />);
    await fireEvent.press(screen.getByTestId('einstellungen-haptik'));
    expect(werte().haptik).toBe(false);
    await fireEvent.press(screen.getByText('Groß'));
    expect(werte().schriftgroesse).toBe('gross');
    await fireEvent.press(screen.getByText('An'));
    expect(werte().bewegung).toBe('reduziert');
  });

  it('stellt 18+ erst nach Bestätigung ein', async () => {
    await render(<Einstellungen />);
    await fireEvent.press(screen.getByText('18+'));
    expect(werte().altersstufe).toBe('standard');
    await fireEvent.press(screen.getByText('Abbrechen'));
    expect(werte().altersstufe).toBe('standard');
    await fireEvent.press(screen.getByText('18+'));
    await fireEvent.press(screen.getByText('Alle hier sind mindestens 18'));
    expect(werte().altersstufe).toBe('erwachsen');
    await fireEvent.press(screen.getByText('Familie'));
    expect(werte().altersstufe).toBe('familie');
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
