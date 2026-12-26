import '@/i18n';

import { act, render, screen } from '@testing-library/react-native';

import { ok } from '@/engine/testhilfen';
import { OFFLINE_RAUS_MS } from '@/net/sitzung';
import { testwelt } from '@/net/testwelt';

import { LobbyPartie } from './LobbyPartie';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
}));

/**
 * Fünf Handys mitten in Schätz & Wette; „Gast 4“ war 10 Sekunden offline und ist wieder da
 * (DECISIONS.md „Lobby: Wer offline ist, setzt aus“).
 */
async function nachOffline() {
  const w = testwelt(7, { erstesSpiel: 'schaetzWette', joker: false });
  const { host, gaeste, code } = await w.raumMit(5);
  ok(await host.verbindung.starte());
  await w.setze();
  host.verbindung.sende({ typ: 'gelost' });
  host.verbindung.sende({ typ: 'losGehts' });
  await w.setze();
  const weg = gaeste[3]!;
  w.server.vermittler.setzeVerbunden(code, weg.ich, false);
  await w.vor(OFFLINE_RAUS_MS);
  const waehrend = gaeste[0]!.verbindung.sicht();
  w.server.vermittler.setzeVerbunden(code, weg.ich, true);
  await w.vor(3_000);
  return { waehrend, zurueck: weg.verbindung.sicht(), danach: gaeste[0]!.verbindung.sicht() };
}

/** „Gast 1“ war offline, ist wieder da und wird Host, weil der Host den Raum verlässt. */
async function rueckkehrerWirdHost() {
  const w = testwelt(7, { erstesSpiel: 'schaetzWette', joker: false });
  const { host, gaeste, code } = await w.raumMit(5);
  ok(await host.verbindung.starte());
  await w.setze();
  host.verbindung.sende({ typ: 'gelost' });
  host.verbindung.sende({ typ: 'losGehts' });
  await w.setze();
  const gast = gaeste[0]!;
  w.server.vermittler.setzeVerbunden(code, gast.ich, false);
  await w.vor(OFFLINE_RAUS_MS);
  w.server.vermittler.setzeVerbunden(code, gast.ich, true);
  await w.vor(3_000);
  await host.verbindung.verlasse();
  await w.vor(8_000);
  return gast.verbindung.sicht();
}

describe('Lobby: Anzeige, wenn jemand offline ist', () => {
  afterEach(() => jest.useRealTimers());

  it('sagt „hat den Raum verlassen“, wenn jemand selbst gegangen ist (Lobby-Test 25.12., B15)', async () => {
    const w = testwelt(7, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, gaeste } = await w.raumMit(5);
    ok(await host.verbindung.starte());
    await w.setze();
    host.verbindung.sende({ typ: 'gelost' });
    host.verbindung.sende({ typ: 'losGehts' });
    await w.setze();
    await gaeste[3]!.verbindung.verlasse();
    await w.vor(OFFLINE_RAUS_MS + 1_000);
    const sicht = gaeste[0]!.verbindung.sicht();
    expect(sicht.partie?.abwesend?.map((s) => s.name)).toEqual(['Gast 4']);
    await render(<LobbyPartie sicht={sicht} onVerlassen={() => {}} />);
    expect(screen.getByTestId('lobby-offline')).toHaveTextContent('Gast 4 hat den Raum verlassen.');
  });

  it('sagt den anderen kurz, wer aussetzt', async () => {
    const { waehrend, danach } = await nachOffline();
    jest.useFakeTimers();
    const ansicht = await render(<LobbyPartie sicht={waehrend} onVerlassen={() => {}} />);
    expect(screen.getByTestId('lobby-offline')).toHaveTextContent(
      'Gast 4 ist offline und setzt aus.',
    );
    // Die anderen spielen normal weiter.
    expect(screen.getByTestId('mein-zug')).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(6_100);
    });
    expect(screen.queryByTestId('lobby-offline')).toBeNull();
    // Ist er wieder da, steht nichts mehr da.
    await ansicht.rerender(<LobbyPartie sicht={danach} onVerlassen={() => {}} />);
    expect(screen.queryByTestId('lobby-offline')).toBeNull();
  });

  it('wer aussetzt, kann trotzdem Host werden und das Spiel leiten', async () => {
    const sicht = await rueckkehrerWirdHost();
    expect(sicht.istHost).toBe(true);
    expect(sicht.partie?.wartend.map((s) => s.name)).toEqual(['Gast 1']);
    jest.useFakeTimers();
    await render(<LobbyPartie sicht={sicht} onVerlassen={() => {}} />);
    expect(screen.getByTestId('lobby-setzt-aus')).toBeOnTheScreen();
    expect(screen.getByTestId('partie-menue')).toBeOnTheScreen();
    expect(screen.queryByTestId('mein-zug')).toBeNull();
  });

  it('sagt dem, der zurückkommt, dass er aussetzt, und zeigt weiter seine Chips', async () => {
    const { zurueck } = await nachOffline();
    jest.useFakeTimers();
    await render(<LobbyPartie sicht={zurueck} onVerlassen={() => {}} />);
    expect(screen.getByTestId('lobby-setzt-aus')).toHaveTextContent(
      'Du warst kurz weg und setzt dieses Spiel aus. Ab dem nächsten Spiel bist du wieder dabei.',
    );
    expect(screen.getByTestId('lobby-meine-chips')).toHaveTextContent('1.000');
    expect(screen.queryByTestId('lobby-zuschauer-schild')).toBeNull();
    // Er hat in diesem Spiel nichts einzugeben.
    expect(screen.queryByTestId('mein-zug')).toBeNull();
    // Für ihn selbst gibt es keinen Hinweis „… ist offline“.
    expect(screen.queryByTestId('lobby-offline')).toBeNull();
  });
});
