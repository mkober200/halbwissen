import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';

import EigeneFragen from '../../app/eigene-fragen';
import Einstellungen from '../../app/einstellungen';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));
const mockRouter = (jest.requireMock('expo-router') as { router: Record<string, jest.Mock> })
  .router;

const mitVollversion = () =>
  useEinstellungsStore.setState({
    werte: { ...STANDARD_EINSTELLUNGEN, vollversion: true },
    geladen: true,
  });

beforeEach(() => {
  jest.clearAllMocks();
  useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN, geladen: true });
});

describe('Eigene Fragen (DECISIONS „Insider-Paket: eigene Fragen der Runde“)', () => {
  it('ist aus den Einstellungen erreichbar', async () => {
    await render(<Einstellungen />);
    await fireEvent.press(screen.getByTestId('einstellungen-eigene-fragen'));
    expect(mockRouter.push).toHaveBeenLastCalledWith('/eigene-fragen');
  });

  it('verweist ohne Vollversion auf die Vollversion', async () => {
    await render(<EigeneFragen />);
    expect(screen.getByText('Eigene Fragen gibt es mit der Vollversion.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('eigene-fragen-vollversion'));
    expect(mockRouter.replace).toHaveBeenLastCalledWith('/vollversion');
  });

  it('speichert eine Frage für Wer von uns …? und löscht sie wieder', async () => {
    mitVollversion();
    await render(<EigeneFragen />);
    expect(screen.getByTestId('eigene-fragen-speichern')).toBeDisabled();
    await fireEvent.changeText(
      screen.getByTestId('eigene-fragen-text'),
      'Wer von uns lacht am lautesten?',
    );
    await fireEvent.press(screen.getByTestId('eigene-fragen-speichern'));
    expect(useEinstellungsStore.getState().werte.eigeneFragen).toEqual([
      { nr: 1, spiel: 'werVonUns', text: 'Wer von uns lacht am lautesten?', ab18: false },
    ]);
    expect(screen.getByText('Wer von uns lacht am lautesten?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('eigene-frage-loeschen-1'));
    expect(useEinstellungsStore.getState().werte.eigeneFragen).toEqual([]);
  });

  it('braucht bei Glaubst du mir? „Stimmt“ oder „Unsinn“', async () => {
    mitVollversion();
    await render(<EigeneFragen />);
    await fireEvent.press(screen.getByText('Glaubst du mir?'));
    await fireEvent.changeText(
      screen.getByTestId('eigene-fragen-text'),
      'Lena hat einen Preis im Sackhüpfen gewonnen.',
    );
    expect(screen.getByTestId('eigene-fragen-speichern')).toBeDisabled();
    await fireEvent.press(screen.getByText('Unsinn'));
    await fireEvent.press(screen.getByTestId('eigene-fragen-speichern'));
    expect(useEinstellungsStore.getState().werte.eigeneFragen[0]).toMatchObject({
      spiel: 'glaubstDuMir',
      wahr: false,
    });
  });

  it('füllt einen Satzanfang ein und zeigt die Frage live als Karte', async () => {
    mitVollversion();
    await render(<EigeneFragen />);
    await fireEvent.press(screen.getByTestId('eigene-fragen-idee-1'));
    expect(screen.getByTestId('eigene-fragen-text').props.value).toBe(
      'Wer von uns würde am ehesten ',
    );
    await fireEvent.changeText(screen.getByTestId('eigene-fragen-text'), 'Wer von uns tanzt?');
    expect(screen.getByTestId('eigene-fragen-vorschau')).toHaveTextContent(
      /Eigene Frage · Wer von uns …\?.*Wer von uns tanzt\?/,
    );
    expect(screen.getByTestId('eigene-fragen-anzahl')).toHaveTextContent('0 eigene Fragen');
  });
});
