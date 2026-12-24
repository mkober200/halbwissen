import '@/i18n';

import { act, render, screen } from '@testing-library/react-native';

import { spielerListe, spieleRunde } from '@/engine/testhilfen';
import { Zufall } from '@/engine/zufall';
import { schaetzWette, type SchaetzWetteAktion } from '@/games/schaetzWette/logic';
import type { SchaetzEintrag } from '@/games/schaetzWette/inhalt';

import { SchaetzWetteLobby } from './SchaetzWetteLobby';

const leute = spielerListe(3);

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const frage = {
  id: 'sw-test-1',
  frage: 'Wie viele Testfragen gibt es?',
  antwort: 42,
  einheit: 'Stück',
  zusatzfakt: 'Das ist ein kurzer Fakt dazu.',
  quelle: 'Testquelle',
} as unknown as SchaetzEintrag;

describe('Schätz & Wette in der Lobby: Gut zu wissen', () => {
  it('steht bei der Auflösung auf jedem Handy, vorher nirgends öffentlich', async () => {
    const start = schaetzWette.start({ spieler: leute, modus: 'lobby' }, [frage], new Zufall(1));
    expect(JSON.stringify(schaetzWette.oeffentlich(start))).not.toContain('kurzer Fakt');
    const aktionen: SchaetzWetteAktion[] = leute.flatMap((s, i) => [
      { typ: 'wette', spieler: s.id, auf: null, einsatz: 0 },
      { typ: 'schaetzung', spieler: s.id, wert: 40 + i },
    ]);
    const z = spieleRunde(schaetzWette, start, leute, aktionen).zustand;
    expect(z.schritt).toBe('aufloesung');
    await render(
      <SchaetzWetteLobby
        ansicht={JSON.parse(JSON.stringify(schaetzWette.oeffentlich(z))) as never}
        eigenes={schaetzWette.privat(z, 's2') as never}
        ich="s2"
        spieler={leute}
        pausiert={false}
        frist={null}
        senden={() => {}}
      />,
    );
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    expect(screen.getByTestId('gut-zu-wissen').props.children).toBe(
      'Gut zu wissen: Das ist ein kurzer Fakt dazu.',
    );
  });
});
