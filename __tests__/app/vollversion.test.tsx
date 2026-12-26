import '@/i18n';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';
import { kaufDienst } from '@/kauf';

import Einstellungen from '../../app/einstellungen';
import Spielen from '../../app/spielen';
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
    await waitFor(() => expect(screen.getByText('Freischalten für 4,99 €')).toBeTruthy());
    expect(screen.getByText('Keine Werbung, mehr Fragen')).toBeTruthy();
    expect(screen.getAllByText(/Liebe & Beziehung/).length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByTestId('vollversion-kaufen'));
    await waitFor(() => expect(screen.getByTestId('vollversion-meldung')).toBeTruthy());
    expect(screen.getByText(/Das hat nicht funktioniert/)).toBeTruthy();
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
    expect(screen.getByText('Alles freigeschaltet. Danke!')).toBeTruthy();
    expect(screen.queryByTestId('vollversion-kaufen')).toBeNull();
  });
});

describe('Vorschau der Vollversion auf „Spiel starten“ (DECISIONS „Vorschau der Vollversion“)', () => {
  it('zeigt unter „Lobby beitreten“ die Karte zur Vollversion', async () => {
    await render(<Spielen />);
    await fireEvent.press(screen.getByTestId('modus-vollversion'));
    expect(mockRouter.push).toHaveBeenLastCalledWith('/vollversion');
  });

  it('zeigt nach dem Kauf an derselben Stelle „Eigene Fragen“ und führt zum Schreiben', async () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, vollversion: true },
      geladen: true,
    });
    await render(<Spielen />);
    expect(screen.queryByTestId('modus-vollversion')).toBeNull();
    expect(screen.getByTestId('modus-eigene-fragen')).toHaveTextContent(/Eigene Fragen/);
    await fireEvent.press(screen.getByTestId('modus-eigene-fragen'));
    expect(mockRouter.push).toHaveBeenLastCalledWith('/eigene-fragen');
  });

  it('zählt auf der Karte die schon geschriebenen eigenen Fragen', async () => {
    useEinstellungsStore.setState({
      werte: {
        ...STANDARD_EINSTELLUNGEN,
        vollversion: true,
        eigeneFragen: [
          { nr: 1, spiel: 'werVonUns', text: 'Wer von uns tanzt am liebsten?', ab18: false },
        ],
      },
      geladen: true,
    });
    await render(<Spielen />);
    expect(screen.getByTestId('modus-eigene-fragen')).toHaveTextContent(/Eigene Fragen \(1\)/);
  });

  it('zeigt alle Vorteile und je Paket eine Kachel mit Beispielfrage', async () => {
    await render(<Vollversion />);
    expect(screen.getByText('Keine Werbung')).toBeTruthy();
    expect(screen.getByText('Eure eigenen Fragen')).toBeTruthy();
    expect(screen.getByText('Eure Rundenzahl')).toBeTruthy();
    expect(screen.getByTestId('vollversion-paket-neunziger')).toHaveTextContent(/Nokia 3310/);
    expect(screen.getByTestId('vollversion-paket-mitternacht')).toHaveTextContent(/Nur mit 18\+/);
  });
});
