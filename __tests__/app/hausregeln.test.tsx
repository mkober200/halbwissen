import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';
import { SPIEL_IDS } from '@/games';
import { TempoKontext } from '@/ui/tempo';
import { Timer } from '@/ui/Timer';

import Hausregeln from '../../app/hausregeln';

jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

const werte = () => useEinstellungsStore.getState().werte;

beforeEach(() => useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN }));

describe('Hausregeln', () => {
  it('stellt Tempo, Startchips und Wortfilter ein (Wortfilter erst aus)', async () => {
    await render(<Hausregeln />);
    const filter = screen.getByTestId('hausregeln-wortfilter');
    expect(filter).not.toBeChecked();
    await fireEvent.press(filter);
    expect(werte().wortfilter).toBe(true);
    await fireEvent.press(screen.getByText('Gemütlich'));
    expect(werte().tempo).toBe('gemuetlich');
    expect(screen.getByText('1,5× Zeit')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('1.500'));
    expect(werte().startchips).toBe(1500);
  });

  it('Timer rechnen mit dem Tempo, feste Zeiten nicht', async () => {
    await render(
      <TempoKontext.Provider value={1.5}>
        <Timer dauerMs={30_000} laeuft={false} testID="t1" />
        <Timer dauerMs={30_000} laeuft={false} festeZeit testID="t2" />
      </TempoKontext.Provider>,
    );
    expect(screen.getByTestId('t1')).toHaveTextContent(/45/);
    expect(screen.getByTestId('t2')).toHaveTextContent(/30/);
  });

  it('schaltet die Joker aus und wieder an', async () => {
    await render(<Hausregeln />);
    const joker = screen.getByTestId('hausregeln-joker');
    expect(joker).toBeChecked();
    await fireEvent.press(joker);
    expect(werte().joker).toBe(false);
    expect(joker).not.toBeChecked();
    await fireEvent.press(joker);
    expect(werte().joker).toBe(true);
  });

  it('wählt einzelne Spiele ab und zählt mit', async () => {
    await render(<Hausregeln />);
    expect(
      screen.getByText(`Spiele (${SPIEL_IDS.length} von ${SPIEL_IDS.length} an)`),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('hausregeln-spiel-chipturm'));
    expect(werte().abgewaehlteSpiele).toEqual(['chipturm']);
    expect(screen.getByTestId('hausregeln-spiel-chipturm')).not.toBeChecked();
    expect(
      screen.getByText(`Spiele (${SPIEL_IDS.length - 1} von ${SPIEL_IDS.length} an)`),
    ).toBeOnTheScreen();
    // Spiele ab 4 Spielern sagen das dazu.
    expect(screen.getByTestId('hausregeln-spiel-werVonUns')).toHaveTextContent(
      /Nur ab 4 Spielern\./,
    );
  });

  it('schaltet ganze Säulen, lässt aber immer 4 Spiele an', async () => {
    await render(<Hausregeln />);
    for (const saeule of ['wissen', 'bluff', 'soziales']) {
      await fireEvent.press(screen.getByTestId(`hausregeln-saeule-${saeule}`));
    }
    expect(screen.queryByTestId('hausregeln-letztes')).toBeNull();
    await fireEvent.press(screen.getByTestId('hausregeln-saeule-skill'));
    expect(screen.getByTestId('hausregeln-letztes')).toHaveTextContent(
      /Mindestens 4 Spiele, die schon zu dritt gehen, bleiben an\./,
    );
    expect(werte().abgewaehlteSpiele.length).toBeLessThan(SPIEL_IDS.length);
    // „Alle an“ holt eine Säule zurück.
    await fireEvent.press(screen.getByTestId('hausregeln-saeule-wissen'));
    expect(screen.getByTestId('hausregeln-spiel-schaetzWette')).toBeChecked();
  });
});
