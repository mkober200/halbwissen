import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Zufall } from '@/engine/zufall';
import { ProbeDienst } from '@/lobby/probe';
import { legePartieAn, setzeLobbyDienst, useLobbyStore, verlasseLobby } from '@/lobby/store';
import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';

import LobbyBeitreten from '../../app/lobby/beitreten';
import LobbyErstellen from '../../app/lobby/erstellen';
import LobbyRaum from '../../app/lobby/raum';
import Spielen from '../../app/spielen';

let mockParameter: { code?: string; sofort?: string } = {};
jest.mock('expo-router', () => ({
  router: {
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
    canDismiss: jest.fn(() => false),
    dismissTo: jest.fn(),
  },
  useLocalSearchParams: () => mockParameter,
}));
const mockRouter = (jest.requireMock('expo-router') as { router: Record<string, jest.Mock> })
  .router;

/** Lässt Zeit vergehen, Schritt für Schritt, damit Nachrichten dazwischen ankommen. */
async function warte(ms: number) {
  for (let t = 0; t < ms; t += 250) {
    await act(async () => {
      jest.advanceTimersByTime(250);
    });
  }
}

function probe(seed = 2) {
  const zufall = new Zufall(seed);
  setzeLobbyDienst(new ProbeDienst({ anlegen: legePartieAn, zufall: () => zufall.zahl() }), true);
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockParameter = {};
  useEinstellungsStore.setState({
    geladen: true,
    werte: { ...STANDARD_EINSTELLUNGEN, name: 'Lars', musik: false },
  });
});

afterEach(async () => {
  await act(async () => {
    await verlasseLobby();
  });
  setzeLobbyDienst(null);
  jest.useRealTimers();
});

describe('Modus wählen mit Lobby', () => {
  it('führt zu „Lobby erstellen“ und „Lobby beitreten“, sobald die Lobby verfügbar ist', async () => {
    probe();
    await render(<Spielen />);
    expect(screen.queryByText('Bald')).toBeNull();
    await fireEvent.press(screen.getByTestId('modus-lobby-erstellen'));
    expect(mockRouter.push).toHaveBeenCalledWith('/lobby/erstellen');
    await fireEvent.press(screen.getByTestId('modus-lobby-beitreten'));
    expect(mockRouter.push).toHaveBeenCalledWith('/lobby/beitreten');
  });
});

describe('Lobby erstellen', () => {
  it('verlangt einen Namen', async () => {
    probe();
    await render(<LobbyErstellen />);
    expect(screen.getByTestId('lobby-raum-erstellen')).toBeEnabled();
    await fireEvent.changeText(screen.getByTestId('lobby-name'), '  ');
    expect(screen.getByTestId('lobby-raum-erstellen')).toBeDisabled();
  });

  it('sagt, wenn die Lobby auf diesem Handy noch fehlt', async () => {
    await render(<LobbyErstellen />);
    await fireEvent.press(screen.getByTestId('lobby-raum-erstellen'));
    await warte(250);
    expect(screen.getByTestId('lobby-fehler')).toHaveTextContent(
      'Die Lobby ist auf diesem Handy noch nicht verfügbar.',
    );
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('erstellt den Raum, zeigt den Code, wartet auf 3 Spieler und startet die Partie', async () => {
    probe();
    const erstellen = await render(<LobbyErstellen />);
    await fireEvent.press(screen.getByTestId('lobby-raum-erstellen'));
    await warte(250);
    expect(mockRouter.replace).toHaveBeenCalledWith('/lobby/raum');
    await erstellen.unmount();

    await render(<LobbyRaum />);
    const sicht = useLobbyStore.getState().sicht!;
    expect(sicht.istHost).toBe(true);
    expect(screen.getByTestId('warteraum')).toBeOnTheScreen();
    expect(screen.getByTestId('lobby-raum-code')).toHaveAccessibleName(
      `Raum-Code ${sicht.raum.code.split('').join(' ')}`,
    );
    expect(screen.getByText('Du leitest')).toBeOnTheScreen();
    expect(screen.getByTestId('lobby-starten')).toBeDisabled();
    expect(screen.getByText('Ihr braucht mindestens 3 Spieler.')).toBeOnTheScreen();

    await warte(5_000);
    expect(useLobbyStore.getState().sicht!.raum.mitglieder).toHaveLength(4);
    expect(screen.getByTestId('lobby-mitglied-u1')).toBeOnTheScreen();
    expect(screen.getByTestId('lobby-starten')).toBeEnabled();

    await fireEvent.press(screen.getByTestId('lobby-starten'));
    await warte(500);
    expect(screen.getByTestId('lobby-partie')).toBeOnTheScreen();
    expect(screen.getByTestId('lobby-meine-chips')).toHaveTextContent('1.000');
    expect(screen.queryByTestId('weitergabe')).toBeNull();
  });
});

describe('Lobby beitreten', () => {
  it('„Zurück in den Raum“ tritt gleich bei, ohne Klick (Nachtest 10a)', async () => {
    probe();
    mockParameter = { code: 'ABCD', sofort: '1' };
    await render(<LobbyBeitreten />);
    await warte(500);
    expect(mockRouter.replace).toHaveBeenCalledWith('/lobby/raum');
  });

  it('nimmt den Code aus dem Einladungslink und braucht 4 Zeichen', async () => {
    probe();
    mockParameter = { code: 'ab' };
    await render(<LobbyBeitreten />);
    expect(screen.getByTestId('lobby-beitreten-knopf')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('lobby-code'), 'abcd');
    expect(screen.getByTestId('lobby-beitreten-knopf')).toBeEnabled();
  });

  it('tritt bei, wartet auf den Host und spielt dann mit', async () => {
    probe();
    const beitreten = await render(<LobbyBeitreten />);
    await fireEvent.changeText(screen.getByTestId('lobby-code'), 'ABCD');
    await fireEvent.press(screen.getByTestId('lobby-beitreten-knopf'));
    await warte(500);
    expect(mockRouter.replace).toHaveBeenCalledWith('/lobby/raum');
    await beitreten.unmount();

    await render(<LobbyRaum />);
    const sicht = useLobbyStore.getState().sicht!;
    expect(sicht.istHost).toBe(false);
    const host = sicht.raum.mitglieder.find((m) => m.id === sicht.raum.hostId)!;
    expect(screen.getByTestId('lobby-wartet')).toHaveTextContent(`${host.name} startet das Spiel.`);
    expect(screen.queryByTestId('lobby-starten')).toBeNull();
    // Einstellen darf nur der Host.
    expect(screen.queryByTestId('lobby-laenge')).toBeNull();
    expect(screen.getByTestId('lobby-einstellungen')).toBeOnTheScreen();

    await warte(7_000);
    expect(screen.getByTestId('lobby-partie')).toBeOnTheScreen();
    expect(screen.queryByTestId('partie-weiter')).toBeNull();
  });

  it('tritt als Zuschauer bei', async () => {
    probe();
    const beitreten = await render(<LobbyBeitreten />);
    await fireEvent.changeText(screen.getByTestId('lobby-code'), 'ABCD');
    await fireEvent.press(screen.getByTestId('lobby-zuschauen'));
    expect(screen.getByTestId('lobby-beitreten-knopf')).toHaveTextContent('Zuschauen');
    await fireEvent.press(screen.getByTestId('lobby-beitreten-knopf'));
    await warte(500);
    await beitreten.unmount();
    await render(<LobbyRaum />);
    expect(screen.getByTestId('lobby-zuschauer')).toHaveTextContent('1 Zuschauer');
    // Ohne den Schalter „Großer Bildschirm“ bleibt es die normale Zuschauer-Ansicht.
    expect(useLobbyStore.getState().gross).toBe(false);
    expect(screen.queryByTestId('grosser-bildschirm')).toBeNull();
  });

  it('startet als Zuschauer den großen Bildschirm (DECISIONS.md „Großer Bildschirm: Stufe 1“)', async () => {
    probe();
    const beitreten = await render(<LobbyBeitreten />);
    await fireEvent.changeText(screen.getByTestId('lobby-code'), 'ABCD');
    // Den Schalter gibt es nur für Zuschauer: Ein Mitspieler-Handy zeigt Geheimes.
    expect(screen.queryByTestId('lobby-gross')).toBeNull();
    await fireEvent.press(screen.getByTestId('lobby-zuschauen'));
    await fireEvent.press(screen.getByTestId('lobby-gross'));
    expect(screen.getByTestId('lobby-beitreten-knopf')).toHaveTextContent(
      'Großen Bildschirm starten',
    );
    await fireEvent.press(screen.getByTestId('lobby-beitreten-knopf'));
    await warte(500);
    await beitreten.unmount();
    expect(useLobbyStore.getState().gross).toBe(true);
    expect(useLobbyStore.getState().sicht?.privat).toBeNull();
    await render(<LobbyRaum />);
    expect(screen.getByTestId('grosser-bildschirm')).toBeOnTheScreen();
    expect(screen.getByTestId('gross-warteraum')).toBeOnTheScreen();
    expect(screen.getByTestId('gross-code')).toHaveTextContent(
      useLobbyStore.getState().sicht!.raum.code,
    );
    // Der normale Warteraum mit seinen Knöpfen ist nicht da.
    expect(screen.queryByTestId('lobby-verlassen')).toBeNull();

    // „Beenden“ fragt nach, verlässt den Raum und führt zum Start.
    await fireEvent.press(screen.getByTestId('gross-beenden'));
    await fireEvent.press(screen.getByTestId('gross-beenden-ja'));
    await warte(500);
    expect(useLobbyStore.getState().sicht).toBeNull();
    expect(useLobbyStore.getState().gross).toBe(false);
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
  });

  it('wer erst „Großer Bildschirm“ wählt und dann doch mitspielt, bekommt die normale Ansicht', async () => {
    probe();
    const beitreten = await render(<LobbyBeitreten />);
    await fireEvent.changeText(screen.getByTestId('lobby-code'), 'ABCD');
    await fireEvent.press(screen.getByTestId('lobby-zuschauen'));
    await fireEvent.press(screen.getByTestId('lobby-gross'));
    await fireEvent.press(screen.getByTestId('lobby-zuschauen'));
    expect(screen.queryByTestId('lobby-gross')).toBeNull();
    expect(screen.getByTestId('lobby-beitreten-knopf')).toHaveTextContent('Beitreten');
    await fireEvent.press(screen.getByTestId('lobby-beitreten-knopf'));
    await warte(500);
    await beitreten.unmount();
    expect(useLobbyStore.getState().gross).toBe(false);
    await render(<LobbyRaum />);
    expect(screen.queryByTestId('grosser-bildschirm')).toBeNull();
  });
});

describe('Raum', () => {
  it('führt ohne Raum zurück zur Moduswahl', async () => {
    await render(<LobbyRaum />);
    expect(mockRouter.replace).toHaveBeenCalledWith('/spielen');
  });

  it('geht nach dem Neuladen im Browser von selbst zurück in den Raum, bis 30 Minuten danach', async () => {
    // Im Browser startet ein Neuladen direkt auf dieser Seite, nicht beim Intro (Durchspieltest 10b).
    probe();
    useEinstellungsStore.setState({
      geladen: true,
      werte: {
        ...STANDARD_EINSTELLUNGEN,
        name: 'Lars',
        letzterRaum: 'ABCD',
        letzterRaumZeit: Date.now() - 10 * 60_000,
      },
    });
    await render(<LobbyRaum />);
    expect(mockRouter.replace).toHaveBeenCalledWith({
      pathname: '/lobby/beitreten',
      params: { code: 'ABCD', sofort: '1' },
    });
    expect(mockRouter.replace).not.toHaveBeenCalledWith('/spielen');
  });

  it('geht nach mehr als 30 Minuten zur Moduswahl', async () => {
    probe();
    useEinstellungsStore.setState({
      geladen: true,
      werte: {
        ...STANDARD_EINSTELLUNGEN,
        letzterRaum: 'ABCD',
        letzterRaumZeit: Date.now() - 40 * 60_000,
      },
    });
    await render(<LobbyRaum />);
    expect(mockRouter.replace).toHaveBeenCalledWith('/spielen');
  });

  it('wartet auf die gespeicherten Einstellungen, bevor es entscheidet', async () => {
    useEinstellungsStore.setState({ geladen: false });
    await render(<LobbyRaum />);
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('fragt vor dem Verlassen nach und geht dann zum Start', async () => {
    probe();
    const erstellen = await render(<LobbyErstellen />);
    await fireEvent.press(screen.getByTestId('lobby-raum-erstellen'));
    await warte(250);
    await erstellen.unmount();
    await render(<LobbyRaum />);
    await fireEvent.press(screen.getByTestId('lobby-verlassen'));
    expect(screen.getByText('Raum verlassen?')).toBeOnTheScreen();
    expect(
      screen.getByText('Du leitest das Spiel. Wenn du gehst, übernimmt ein anderer Spieler.'),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('lobby-verlassen-frage-ja'));
    await warte(500);
    expect(useLobbyStore.getState().sicht).toBeNull();
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
  });
});
