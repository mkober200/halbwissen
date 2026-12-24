import '@/i18n';

import { render, screen } from '@testing-library/react-native';

import { ok } from '@/engine/testhilfen';
import { testwelt } from '@/net/testwelt';

import { LobbyPartie } from './LobbyPartie';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
}));

/** Vier Handys spielen schon, „Neu“ tritt mitten in der Partie als Spieler bei. */
async function nachruecker() {
  const w = testwelt(7, { erstesSpiel: 'schaetzWette', joker: false });
  const { host, code } = await w.raumMit(4);
  ok(await host.verbindung.starte());
  await w.setze();
  host.verbindung.sende({ typ: 'gelost' });
  host.verbindung.sende({ typ: 'losGehts' });
  await w.setze();
  const neu = await w.tritBei(code, 'Neu');
  await w.setze();
  return neu.verbindung.sicht();
}

describe('Lobby: Wer während der Partie beitritt (Lobby-Test 24.12.)', () => {
  it('erfährt, dass er beim nächsten Spiel dabei ist', async () => {
    const sicht = await nachruecker();
    expect(sicht.partie?.wartend.map((s) => s.name)).toEqual(['Neu']);
    await render(<LobbyPartie sicht={sicht} onVerlassen={() => {}} />);
    expect(screen.getByTestId('lobby-nachruecker')).toHaveTextContent(
      'Die Partie läuft schon. Beim nächsten Spiel bist du dabei.',
    );
  });

  it('geht nach dem Endstand nicht von selbst zum Start, sondern wartet auf die Revanche', async () => {
    const sicht = await nachruecker();
    const partie = sicht.partie!;
    const endstand = partie.spieler.map((s, i) => ({
      spieler: s.id,
      platz: i + 1,
      chips: s.chips,
    }));
    await render(
      <LobbyPartie
        sicht={{ ...sicht, partie: { ...partie, phase: 'endstand', endstand } }}
        onVerlassen={() => {}}
      />,
    );
    expect(screen.queryByTestId('zuschauer-ende')).toBeNull();
    expect(screen.getByTestId('lobby-revanche-hinweis')).toBeOnTheScreen();
  });
});
