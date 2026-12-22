import { act, fireEvent, render, screen } from '@testing-library/react-native';
const SplashScreen = jest.requireMock<{ hideAsync: jest.Mock }>('expo-splash-screen');
import * as ScreenOrientation from 'expo-screen-orientation';

import { useEinstellungsStore } from '@/einstellungen/store';

// Schriften und Einstellungen kommen nie an: So hing der Start auf Android in Expo Go.
jest.mock('expo-font', () => ({ useFonts: () => [false, null] }));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve()),
  hideAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('expo-router', () => {
  const Stack = () => null;
  Stack.Screen = () => null;
  return { Stack };
});
jest.mock('@/einstellungen/laden', () => ({
  ladeGespeicherteEinstellungen: () => new Promise(() => undefined),
}));
jest.mock('@/lobby/einrichten', () => ({ richteLobbyEin: () => undefined }));
jest.mock('@/partie/dienste', () => ({ richtePartieDiensteEin: () => undefined }));
jest.mock('@/ui/klang', () => ({ ladeKlaenge: () => undefined }));
jest.mock('@/kauf', () => ({ richteKaufEin: () => Promise.resolve() }));
jest.mock('@/werbung', () => ({ richteWerbungEin: () => undefined }));
jest.mock('@/werbung/ProbeWerbung', () => ({ ProbeWerbung: () => null }));
jest.mock('@/ui/ZeitUmEinblendung', () => ({ ZeitUmEinblendung: () => null }));

// eslint-disable-next-line import/first
import RootLayout, { ErrorBoundary, START_HOECHSTENS_MS } from '../../app/_layout';

describe('App-Start (Splash)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    useEinstellungsStore.setState({ geladen: false });
  });
  afterEach(() => jest.useRealTimers());

  it('gibt den Splash spätestens nach der Notbremse frei und sperrt erst danach aufs Hochformat', async () => {
    const warnung = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const ansicht = await render(<RootLayout />);
    await act(() => jest.advanceTimersByTime(START_HOECHSTENS_MS - 1));
    expect(SplashScreen.hideAsync).not.toHaveBeenCalled();
    expect(ScreenOrientation.lockAsync).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTime(1));
    expect(SplashScreen.hideAsync).toHaveBeenCalled();
    expect(ScreenOrientation.lockAsync).toHaveBeenCalled();
    await ansicht.unmount();
    jest.clearAllTimers();
    warnung.mockRestore();
  });

  it('zeigt einen Absturz beim Start mit Meldung statt eines hängenden Splash', async () => {
    const retry = jest.fn(() => Promise.resolve());
    await render(<ErrorBoundary error={new Error('Modul fehlt')} retry={retry} />);
    expect(SplashScreen.hideAsync).toHaveBeenCalled();
    expect(screen.getByText('Modul fehlt')).toBeTruthy();
    await fireEvent.press(screen.getByText('Noch einmal versuchen'));
    expect(retry).toHaveBeenCalled();
  });
});
