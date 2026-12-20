import '@/i18n';

import { fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';

import { KopfKnoepfe } from '@/bildschirme/StartKopf';
import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';
import { useTheme } from '@/ui/theme';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const werte = () => useEinstellungsStore.getState().werte;

beforeEach(() => {
  jest.restoreAllMocks();
  useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN, geladen: true });
});

describe('Hell/Dunkel', () => {
  it('folgt anfangs dem System', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    expect(werte().farbschema).toBe('system');
    expect((await renderHook(() => useTheme())).result.current.modus).toBe('dunkel');
  });

  it('nimmt die eigene Wahl vor dem System', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    useEinstellungsStore.setState({ werte: { ...STANDARD_EINSTELLUNGEN, farbschema: 'hell' } });
    expect((await renderHook(() => useTheme())).result.current.modus).toBe('hell');
  });

  it('der Knopf oben wechselt hin und her', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
    await render(<KopfKnoepfe />);
    expect(screen.getByLabelText('Zum dunklen Design wechseln')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('start-farbschema'));
    expect(werte().farbschema).toBe('dunkel');
    expect(screen.getByLabelText('Zum hellen Design wechseln')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('start-farbschema'));
    expect(werte().farbschema).toBe('hell');
  });
});
