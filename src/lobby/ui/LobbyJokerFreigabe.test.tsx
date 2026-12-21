/**
 * Lobby: Joker erst nach Freigabe durch den Host (DECISIONS.md). Ein Mitspieler-Handy bleibt die
 * ganze Zeit eingeschaltet, die echte Engine spielt den Host.
 */
import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { neuePartie, type PartieAktion, type PartieZustand, reducePartie } from '@/engine/partie';
import { oeffentlicheSicht, privateSicht } from '@/engine/sicht';
import { testInhalte } from '@/engine/simulation';
import type { LobbySicht } from '@/net/sitzung';

import { sammleSichten } from '../probewelt';
import { LOBBY_SPIELE } from '../spiele';
import { sendeLobby } from '../store';
import { LobbyPartie } from './LobbyPartie';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
}));
jest.mock('../store', () => ({
  ...jest.requireActual('../store'),
  sendeLobby: jest.fn(),
}));

const senden = sendeLobby as jest.Mock;
let vorlage: LobbySicht;

beforeAll(async () => {
  vorlage = (await sammleSichten('gast', 3))[0]!;
}, 60_000);

afterEach(() => {
  jest.useRealTimers();
  senden.mockReset();
});

/** Eine frische Partie mit den Spielern der Vorlage; `rolle` bestimmt, wessen Handy man sieht. */
async function partie(rolle: 'gast' | 'host') {
  jest.useFakeTimers();
  const spieler = vorlage.partie!.spieler.map((s) => ({ ...s }));
  const neu = neuePartie({
    modus: 'lobby',
    laenge: 'kurz',
    spieler,
    seed: 5,
    inhalte: testInhalte(),
    nurSpiele: LOBBY_SPIELE,
  });
  if (!neu.ok) throw new Error(neu.grund);
  let z: PartieZustand = neu.wert;
  const hostId = vorlage.raum.hostId;
  const ich = rolle === 'host' ? hostId : vorlage.ich;
  const sicht = (): LobbySicht => ({
    ...vorlage,
    ich,
    istHost: rolle === 'host',
    partie: oeffentlicheSicht(z),
    privat: privateSicht(z, ich),
  });
  const abgelehnt: string[] = [];
  const tu = (a: PartieAktion) => {
    const r = reducePartie(z, a);
    if (r.ok) z = r.wert;
    else abgelehnt.push(r.grund);
  };
  senden.mockImplementation(tu);
  const r = await render(<LobbyPartie sicht={sicht()} onVerlassen={() => {}} />);
  /** Der Host schickt den neuen Stand; die Uhr läuft weiter. */
  const neuerStand = async (ms = 300) => {
    await r.rerender(<LobbyPartie sicht={sicht()} onVerlassen={() => {}} />);
    await act(async () => {
      jest.advanceTimersByTime(ms);
    });
  };
  const andere = spieler.map((s) => s.id).filter((id) => id !== ich);
  const hostName = spieler.find((s) => s.id === hostId)!.name;
  return { tu, neuerStand, andere, hostId, hostName, abgelehnt, zustand: () => z };
}

describe('Lobby: Joker erst nach Freigabe durch den Host', () => {
  it('lässt Mitspieler warten, bis der Host freigibt, dann geht es gleich zu den Karten', async () => {
    const p = await partie('gast');
    expect(screen.getByTestId('joker-erklaerung')).toBeOnTheScreen();
    expect(screen.queryByTestId('joker-verstanden')).toBeNull();
    expect(screen.getByTestId('joker-wartet')).toHaveTextContent(`Warten auf ${p.hostName}`);
    // Ein paar Sekunden später: immer noch dieselbe Erklärung, keine Karten.
    await p.neuerStand(10_000);
    expect(screen.queryByTestId('joker-ziehen')).toBeNull();

    p.tu({ typ: 'jokerVorgestellt' });
    await p.neuerStand();
    expect(screen.queryByTestId('joker-erklaerung')).toBeNull();
    expect(screen.getByTestId('joker-ziehen')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('joker-verdeckt-1'));
    expect(senden).toHaveBeenCalledWith({ typ: 'jokerZiehen', spieler: vorlage.ich, index: 1 });
    expect(p.abgelehnt).toEqual([]);
  });

  it('zeigt dem Host die Erklärung mit „Joker ziehen“; sein Tipp gibt für alle frei', async () => {
    const p = await partie('host');
    expect(screen.queryByTestId('joker-wartet')).toBeNull();
    await fireEvent.press(screen.getByTestId('joker-verstanden'));
    expect(senden).toHaveBeenCalledWith({ typ: 'jokerVorgestellt' });
    expect(p.zustand().joker.vorgestellt).toBe(true);
    await p.neuerStand();
    expect(screen.getByTestId('joker-ziehen')).toBeOnTheScreen();
  });

  it('gibt von selbst frei, wenn der Host nicht mehr ziehen muss (neuer Host)', async () => {
    const p = await partie('host');
    // Der neue Host hatte schon gezogen, bevor er Host wurde; die Freigabe fehlt noch.
    p.tu({ typ: 'jokerVorgestellt' });
    p.tu({ typ: 'jokerZiehen', spieler: p.hostId, index: 0 });
    const ohneFreigabe = { ...p.zustand(), joker: { ...p.zustand().joker, vorgestellt: false } };
    senden.mockClear();
    const sicht: LobbySicht = {
      ...vorlage,
      ich: p.hostId,
      istHost: true,
      partie: oeffentlicheSicht(ohneFreigabe),
      privat: privateSicht(ohneFreigabe, p.hostId),
    };
    await render(<LobbyPartie sicht={sicht} onVerlassen={() => {}} />);
    expect(senden).toHaveBeenCalledWith({ typ: 'jokerVorgestellt' });
  });

  it('lässt Joker erst einsetzen, wenn alle gezogen haben', async () => {
    const p = await partie('gast');
    p.tu({ typ: 'jokerVorgestellt' });
    await p.neuerStand();
    await fireEvent.press(screen.getByTestId('joker-verdeckt-2'));
    await p.neuerStand(2_000);
    await fireEvent.press(screen.getByTestId('joker-weiter'));
    // Auslosung läuft aus, dann die Spielkarte.
    await p.neuerStand(6_000);
    expect(screen.getByTestId('spielkarte-los')).toBeOnTheScreen();
    expect(screen.queryByTestId('joker-einsetzen')).toBeNull();
    expect(screen.getByTestId('joker-gesperrt')).toHaveTextContent(
      /geht, sobald alle gezogen haben/,
    );
    expect(screen.getByTestId('lobby-joker-offen')).toBeOnTheScreen();

    for (const id of p.andere) p.tu({ typ: 'jokerZiehen', spieler: id, index: 0 });
    await p.neuerStand();
    expect(screen.queryByTestId('lobby-joker-offen')).toBeNull();
    // Ob der eigene Joker in diesem Spiel geht, hängt am Spiel; die Sperre „alle“ ist weg.
    expect(screen.queryByText(/geht, sobald alle gezogen haben/)).toBeNull();
    expect(p.abgelehnt).toEqual([]);
  });
});
