import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';
import {
  ANTWORT_FRIST_MS,
  erstelleLobby,
  setzeLobbyDienst,
  tritLobbyBei,
  useLobbyStore,
  verlasseLobby,
} from '@/lobby/store';
import { SpeicherServer } from '@/net/dienst';
import type { SpeicherDienst } from '@/net/dienst';
import { TEST_EINSTELLUNGEN } from '@/net/testwelt';

import LobbyBeitreten from '../../app/lobby/beitreten';
import LobbyErstellen from '../../app/lobby/erstellen';

let mockParameter: { code?: string; sofort?: string } = {};
jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => mockParameter,
}));
const mockRouter = (jest.requireMock('expo-router') as { router: Record<string, jest.Mock> })
  .router;

/** Ein Handy, dessen Server bei Erstellen und Beitreten erst nach `spaetMs` antwortet. */
function langsamesHandy(server: SpeicherServer, spaetMs: number) {
  const handy: SpeicherDienst = server.handy();
  const verlassen: string[] = [];
  const spaeter =
    <A extends unknown[], R>(f: (...a: A) => Promise<R>) =>
    (...a: A) =>
      new Promise<R>((fertig) => setTimeout(() => void f(...a).then(fertig), spaetMs));
  handy.erstelleRaum = spaeter(handy.erstelleRaum.bind(handy));
  handy.tritBei = spaeter(handy.tritBei.bind(handy));
  const verlasse = handy.verlasse.bind(handy);
  handy.verlasse = (code) => {
    verlassen.push(code);
    return verlasse(code);
  };
  return { handy, verlassen };
}

let server: SpeicherServer;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockParameter = {};
  server = new SpeicherServer(() => Date.now());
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

async function fremderRaum(): Promise<string> {
  const z = await server.handy().erstelleRaum({ name: 'Ben', avatar: null }, TEST_EINSTELLUNGEN);
  if (!z.ok) throw new Error(z.grund);
  return z.wert.raum.code;
}

describe('Lobby: Knöpfe hängen nie (Nachtest 10c)', () => {
  it('„Raum erstellen“ meldet nach 15 Sekunden ohne Antwort einen Fehler', async () => {
    setzeLobbyDienst(langsamesHandy(server, 60_000).handy);
    const ergebnis = erstelleLobby({ name: 'Lars', avatar: null }, TEST_EINSTELLUNGEN);
    await jest.advanceTimersByTimeAsync(ANTWORT_FRIST_MS);
    expect(await ergebnis).toEqual({ ok: false, grund: 'keine-antwort' });
  });

  it('gibt einen zu spät angelegten Raum gleich wieder frei und geht nicht hinein', async () => {
    const { handy, verlassen } = langsamesHandy(server, 20_000);
    setzeLobbyDienst(handy);
    const ergebnis = erstelleLobby({ name: 'Lars', avatar: null }, TEST_EINSTELLUNGEN);
    await jest.advanceTimersByTimeAsync(ANTWORT_FRIST_MS);
    expect(await ergebnis).toEqual({ ok: false, grund: 'keine-antwort' });
    await jest.advanceTimersByTimeAsync(10_000);
    expect(verlassen).toHaveLength(1);
    expect(server.raeume.size).toBe(0);
    expect(useLobbyStore.getState().sicht).toBeNull();
  });

  it('„Beitreten“ meldet nach 15 Sekunden ohne Antwort einen Fehler und tritt später nicht bei', async () => {
    const code = await fremderRaum();
    const { handy, verlassen } = langsamesHandy(server, 20_000);
    setzeLobbyDienst(handy);
    const ergebnis = tritLobbyBei(code, { name: 'Mia', avatar: null }, false);
    await jest.advanceTimersByTimeAsync(ANTWORT_FRIST_MS);
    expect(await ergebnis).toEqual({ ok: false, grund: 'keine-antwort' });
    await jest.advanceTimersByTimeAsync(10_000);
    expect(verlassen).toEqual([code]);
    expect(useLobbyStore.getState().sicht).toBeNull();
  });

  it('antwortet der Server rechtzeitig, geht es wie bisher in den Raum', async () => {
    setzeLobbyDienst(langsamesHandy(server, 3_000).handy);
    const ergebnis = erstelleLobby({ name: 'Lars', avatar: null }, TEST_EINSTELLUNGEN);
    await jest.advanceTimersByTimeAsync(3_000);
    expect((await ergebnis).ok).toBe(true);
    expect(useLobbyStore.getState().sicht).not.toBeNull();
  });

  it('Bildschirm „Lobby erstellen“: Meldung erscheint, der Knopf geht wieder', async () => {
    setzeLobbyDienst(langsamesHandy(server, 60_000).handy);
    await render(<LobbyErstellen />);
    await fireEvent.press(screen.getByTestId('lobby-raum-erstellen'));
    expect(screen.getByTestId('lobby-raum-erstellen')).toBeDisabled();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(ANTWORT_FRIST_MS);
    });
    expect(screen.getByTestId('lobby-fehler')).toHaveTextContent(/Keine Antwort vom Server/);
    expect(screen.getByTestId('lobby-raum-erstellen')).toBeEnabled();
  });

  it('„Zurück in den Raum“: Meldung erscheint, der Knopf geht wieder', async () => {
    const code = await fremderRaum();
    setzeLobbyDienst(langsamesHandy(server, 60_000).handy);
    mockParameter = { code, sofort: '1' };
    await render(<LobbyBeitreten />);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(ANTWORT_FRIST_MS);
    });
    expect(screen.getByTestId('lobby-fehler')).toHaveTextContent(/Keine Antwort vom Server/);
    expect(screen.getByTestId('lobby-beitreten-knopf')).toBeEnabled();
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });
});
