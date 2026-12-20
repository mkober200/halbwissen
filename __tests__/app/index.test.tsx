import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';

import Intro, { INTRO_DAUER, WECHSEL_DAUER } from '../../app/index';
import Startbildschirm from '../../app/start';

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

function setzeGesehen(gesehen: boolean) {
  useEinstellungsStore.setState({
    werte: { ...STANDARD_EINSTELLUNGEN, einfuehrungGesehen: gesehen },
    geladen: true,
  });
}

describe('Intro', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });
  afterEach(() => jest.useRealTimers());

  it('dauert etwa 5,3 Sekunden (Karten ruhig austeilen und umdrehen)', () => {
    expect(INTRO_DAUER).toBeGreaterThanOrEqual(5000);
    expect(INTRO_DAUER).toBeLessThanOrEqual(5600);
  });

  it('führt beim ersten Start in die Einführung', async () => {
    setzeGesehen(false);
    await render(<Intro />);
    expect(
      screen.getByLabelText('HALBWISSEN-Logo: Pokerchip, oben schwarz, unten rot'),
    ).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(INTRO_DAUER - 100));
    expect(mockRouter.replace).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTime(200));
    expect(mockRouter.replace).toHaveBeenCalledWith('/einfuehrung');
  });

  it('führt später zum Startbildschirm, nachdem das Logo nach oben gewandert ist', async () => {
    setzeGesehen(true);
    await render(<Intro />);
    await act(() => jest.advanceTimersByTime(INTRO_DAUER + 100));
    expect(mockRouter.replace).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTime(WECHSEL_DAUER));
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
    expect(mockRouter.replace).toHaveBeenCalledTimes(1);
  });

  it('lässt sich mit einem Tipp überspringen', async () => {
    setzeGesehen(true);
    await render(<Intro />);
    await fireEvent.press(screen.getByTestId('intro'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
    await act(() => jest.advanceTimersByTime(INTRO_DAUER + WECHSEL_DAUER + 100));
    expect(mockRouter.replace).toHaveBeenCalledTimes(1);
  });
});

describe('Startbildschirm', () => {
  beforeEach(() => jest.clearAllMocks());

  it('zeigt Logo oben, Slogan, die vier Säulen und das Zahnrad „Einstellungen“ und „Spiel starten“', async () => {
    setzeGesehen(true);
    await render(<Startbildschirm />);
    expect(screen.getByLabelText('HALBWISSEN')).toBeOnTheScreen();
    expect(
      screen.getByText('Das Partyspiel für alle, die von allem ein bisschen Ahnung haben.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('22 Minispiele in vier Säulen')).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('kartenfaecher'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 342, height: 200 } },
    });
    for (const name of ['Wissen', 'Bluff', 'Soziales', 'Skill']) {
      expect(screen.getByLabelText(`Säule ${name}`)).toBeOnTheScreen();
    }
    await fireEvent.press(screen.getByTestId('start-einstellungen'));
    expect(mockRouter.push).toHaveBeenCalledWith('/einstellungen');
    await fireEvent.press(screen.getByText('Spiel starten'));
    expect(mockRouter.push).toHaveBeenCalledWith('/spielen');
    await fireEvent.press(screen.getByLabelText('Anleitung'));
    expect(mockRouter.push).toHaveBeenCalledWith('/anleitung');
  });
});
