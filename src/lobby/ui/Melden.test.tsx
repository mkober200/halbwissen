import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { sendeMeldung } from '@/kontakt/meldung';
import { sammleSichten } from '../probewelt';
import { LobbyPartie } from './LobbyPartie';

jest.mock('@/kontakt/meldung', () => ({
  ...jest.requireActual('@/kontakt/meldung'),
  sendeMeldung: jest.fn(),
}));

const senden = sendeMeldung as jest.MockedFunction<typeof sendeMeldung>;

beforeEach(() => {
  senden.mockReset();
  senden.mockResolvedValue({ ok: true, wert: null });
});

describe('Melden in der Lobby', () => {
  it('Mitspieler meldet den Inhalt der Runde mit Grund und Kommentar', async () => {
    const sicht = (await sammleSichten('gast', 3)).find((s) => s.partie?.phase === 'spiel')!;
    await render(<LobbyPartie sicht={sicht} onVerlassen={jest.fn()} />);
    await fireEvent.press(screen.getByTestId('partie-menue'));
    await fireEvent.press(screen.getByTestId('lobby-menue-melden'));
    await fireEvent.press(screen.getByTestId('melden-inhalt'));
    await fireEvent.press(screen.getByTestId('melden-grund-falsch'));
    await fireEvent.changeText(screen.getByTestId('melden-kommentar'), 'Die Zahl stimmt nicht');
    await fireEvent.press(screen.getByTestId('melden-senden'));
    expect(senden).toHaveBeenCalledTimes(1);
    const [, meldung] = senden.mock.calls[0]!;
    const partie = sicht.partie!;
    expect(meldung).toEqual({
      art: 'inhalt',
      grund: 'falsch',
      raum: sicht.raum.code,
      spiel: partie.plan[partie.rundeIndex]!.id,
      runde: partie.rundeIndex + 1,
      kommentar: 'Die Zahl stimmt nicht',
    });
    expect(screen.getByTestId('melden-fertig')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('melden-schliessen'));
    expect(screen.queryByTestId('melden')).toBeNull();
  });

  it('Host meldet einen Mitspieler über das Host-Menü und sieht den Hinweis zum Entfernen', async () => {
    const sicht = (await sammleSichten('host', 3)).find((s) => s.partie?.phase === 'spiel')!;
    const anderer = sicht.raum.mitglieder.find((m) => m.id !== sicht.ich)!;
    await render(<LobbyPartie sicht={sicht} onVerlassen={jest.fn()} />);
    await fireEvent.press(screen.getByTestId('partie-menue'));
    await fireEvent.press(screen.getByTestId('menue-melden'));
    // Sich selbst kann man nicht melden.
    expect(screen.queryByTestId(`melden-spieler-${sicht.ich}`)).toBeNull();
    await fireEvent.press(screen.getByTestId(`melden-spieler-${anderer.id}`));
    await fireEvent.press(screen.getByTestId('melden-grund-name'));
    await fireEvent.press(screen.getByTestId('melden-senden'));
    expect(senden.mock.calls[0]![1]).toMatchObject({
      art: 'spieler',
      grund: 'name',
      name: anderer.name,
      kommentar: '',
    });
    expect(screen.getByText(/Der Host kann Mitspieler über das Menü entfernen/)).toBeOnTheScreen();
  });

  it('zeigt den Grund, wenn das Senden nicht klappt, und bleibt beim Formular', async () => {
    senden.mockResolvedValue({ ok: false, grund: 'zu-schnell' });
    const sicht = (await sammleSichten('gast', 3)).find((s) => s.partie?.phase === 'spiel')!;
    await render(<LobbyPartie sicht={sicht} onVerlassen={jest.fn()} />);
    await fireEvent.press(screen.getByTestId('partie-menue'));
    await fireEvent.press(screen.getByTestId('lobby-menue-melden'));
    await fireEvent.press(screen.getByTestId('melden-inhalt'));
    await fireEvent.press(screen.getByTestId('melden-grund-tippfehler'));
    await fireEvent.press(screen.getByTestId('melden-senden'));
    expect(screen.getByTestId('melden-fehler')).toHaveTextContent(/Warte bitte eine Minute/);
    expect(screen.getByTestId('melden-senden')).toBeOnTheScreen();
  });
});

describe('Host-Menü in der Lobby: Raum verlassen (DECISIONS)', () => {
  it('der Host kann den Raum nach einer Rückfrage verlassen', async () => {
    const sicht = (await sammleSichten('host', 3)).find((s) => s.partie?.phase === 'spiel')!;
    const verlassen = jest.fn();
    await render(<LobbyPartie sicht={sicht} onVerlassen={verlassen} />);
    await fireEvent.press(screen.getByTestId('partie-menue'));
    await fireEvent.press(screen.getByTestId('menue-raum-verlassen'));
    expect(
      screen.getByText('Du leitest das Spiel. Wenn du gehst, übernimmt ein anderer Spieler.'),
    ).toBeOnTheScreen();
    expect(verlassen).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('Raum verlassen'));
    expect(verlassen).toHaveBeenCalledTimes(1);
  });
});
