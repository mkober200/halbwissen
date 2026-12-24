import '@/i18n';

import { render, screen } from '@testing-library/react-native';

import { spielerListe, spieleRunde } from '@/engine/testhilfen';
import { Zufall } from '@/engine/zufall';
import { innereUhr } from '@/games/innereUhr/logic';

import { WarteUhrKontext } from '../zug';
import { InnereUhrLobby } from './InnereUhrLobby';

const leute = spielerListe(3);

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('Innere Uhr in der Lobby', () => {
  it('zeigt beim Warten auf die anderen die Restzeit (Lars 24.12.2026)', async () => {
    const start = innereUhr.start({ spieler: leute, modus: 'lobby' }, [], new Zufall(3));
    const z = spieleRunde(innereUhr, start, leute, [
      { typ: 'wette', spieler: 's1', auf: null, einsatz: 0 },
      { typ: 'gestartet', spieler: 's1' },
      { typ: 'messung', spieler: 's1', dauerMs: 9_000 },
    ]).zustand;
    const uhr = { name: 'start-0', dauerMs: 30_000, endet: Date.now() + 21_000, restMs: 30_000 };
    await render(
      <WarteUhrKontext.Provider value={uhr}>
        <InnereUhrLobby
          ansicht={innereUhr.oeffentlich(z) as never}
          eigenes={innereUhr.privat(z, 's1') as never}
          ich="s1"
          spieler={leute}
          pausiert={false}
          frist={null}
          senden={() => {}}
        />
      </WarteUhrKontext.Provider>,
    );
    expect(screen.getByTestId('lobby-warten')).toBeTruthy();
    expect(screen.getByTestId('warten-timer')).toHaveTextContent('21');
  });
});
