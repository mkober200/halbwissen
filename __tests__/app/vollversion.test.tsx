import '@/i18n';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';
import { kaufDienst } from '@/kauf';

import Einstellungen from '../../app/einstellungen';
import Vollversion from '../../app/vollversion';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));
const mockRouter = (jest.requireMock('expo-router') as { router: Record<string, jest.Mock> })
  .router;

beforeEach(() => {
  jest.clearAllMocks();
  useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN, geladen: true });
});

describe('Vollversion (DECISIONS „Werbung und Vollversion zum Start“)', () => {
  it('ist aus den Einstellungen erreichbar', async () => {
    await render(<Einstellungen />);
    expect(screen.getByText('Vollversion')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('einstellungen-vollversion'));
    expect(mockRouter.push).toHaveBeenLastCalledWith('/vollversion');
  });

  it('zeigt in den Einstellungen, wenn sie gekauft ist', async () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, vollversion: true },
      geladen: true,
    });
    await render(<Einstellungen />);
    expect(screen.getByText('Vollversion: gekauft')).toBeTruthy();
  });

  it('zeigt den Preis aus dem Store und meldet einen Fehler', async () => {
    const dienst = kaufDienst();
    jest.spyOn(dienst, 'preis').mockResolvedValue('4,99 €');
    jest.spyOn(dienst, 'kaufe').mockResolvedValue('fehler');
    await render(<Vollversion />);
    await waitFor(() => expect(screen.getByText('Kaufen für 4,99 €')).toBeTruthy());
    expect(screen.getByText('Keine Werbung, mehr Fragen')).toBeTruthy();
    expect(screen.getByText(/Liebe & Beziehung/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('vollversion-kaufen'));
    await waitFor(() => expect(screen.getByTestId('vollversion-meldung')).toBeTruthy());
    expect(screen.getByText(/Das hat nicht geklappt/)).toBeTruthy();
  });

  it('sagt beim Wiederherstellen, ob ein Kauf gefunden wurde', async () => {
    const dienst = kaufDienst();
    jest.spyOn(dienst, 'wiederherstellen').mockResolvedValue(false);
    await render(<Vollversion />);
    await fireEvent.press(screen.getByTestId('vollversion-wiederherstellen'));
    await waitFor(() => expect(screen.getByText(/Kein Kauf gefunden/)).toBeTruthy());
  });

  it('bietet mit Vollversion keinen Kauf mehr an', async () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, vollversion: true },
      geladen: true,
    });
    await render(<Vollversion />);
    expect(screen.getByText('Du hast die Vollversion. Danke!')).toBeTruthy();
    expect(screen.queryByTestId('vollversion-kaufen')).toBeNull();
  });
});
