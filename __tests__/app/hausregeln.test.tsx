import '@/i18n';

import { fireEvent, render, screen, within } from '@testing-library/react-native';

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

  it('stellt die Zahl der Chaos-Runden ein oder schaltet sie aus (erst Auto)', async () => {
    await render(<Hausregeln />);
    expect(werte().chaos).toBe('auto');
    const chaos = within(screen.getByTestId('hausregeln-chaos'));
    await fireEvent.press(chaos.getByText('Aus'));
    expect(werte().chaos).toBe('aus');
    const anzahl = within(screen.getByTestId('hausregeln-chaos-anzahl'));
    await fireEvent.press(anzahl.getByText('5'));
    expect(werte().chaos).toBe(5);
    await fireEvent.press(chaos.getByText('Auto'));
    expect(werte().chaos).toBe('auto');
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

  it('schaltet Zusatzpakete nur mit Vollversion einzeln aus und wieder an', async () => {
    const { unmount } = await render(<Hausregeln />);
    expect(screen.queryByTestId('hausregeln-pakete')).toBeNull();
    await unmount();
    useEinstellungsStore.setState({ werte: { ...STANDARD_EINSTELLUNGEN, vollversion: true } });
    await render(<Hausregeln />);
    expect(screen.getByText('Zusatzpakete (11 von 11 an)')).toBeOnTheScreen();
    const sport = screen.getByTestId('hausregeln-paket-sport');
    await fireEvent.press(sport);
    expect(werte().abgewaehltePakete).toEqual(['sport']);
    expect(screen.getByText('Zusatzpakete (10 von 11 an)')).toBeOnTheScreen();
    await fireEvent.press(sport);
    expect(werte().abgewaehltePakete).toEqual([]);
    await fireEvent.press(screen.getByTestId('hausregeln-pakete-alle'));
    expect(werte().abgewaehltePakete).toHaveLength(11);
  });

  it('schaltet bei eigener Rundenzahl das Finale aus', async () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, vollversion: true, rundenzahl: 5 },
    });
    await render(<Hausregeln />);
    expect(screen.getByText('Runden: 4 Spiele und das Finale')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('hausregeln-finale'));
    expect(werte().finale).toBe(false);
    expect(screen.getByText('Runden: 5 Spiele, kein Finale')).toBeOnTheScreen();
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
    expect(screen.getByTestId('hausregeln-spiel-werVonUns-zeile')).toHaveTextContent(
      /Nur ab 4 Spielern\./,
    );
  });

  it('lässt ohne Vollversion höchstens 5 Spiele abwählen und zeigt den Weg zur Vollversion', async () => {
    await render(<Hausregeln />);
    expect(screen.getByTestId('hausregeln-abwahl-hinweis')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('hausregeln-saeule-wissen'));
    expect(screen.getByTestId('hausregeln-letztes')).toHaveTextContent(
      /Kostenlos könnt ihr höchstens 5 Spiele ausschalten\./,
    );
    expect(werte().abgewaehlteSpiele).toEqual([]);
    expect(screen.getByTestId('hausregeln-zur-vollversion')).toBeOnTheScreen();
  });

  it('stellt die eigene Rundenzahl nur mit Vollversion ein', async () => {
    useEinstellungsStore.setState({ werte: { ...STANDARD_EINSTELLUNGEN, vollversion: true } });
    await render(<Hausregeln />);
    await fireEvent.press(screen.getByTestId('hausregeln-eigene-runden'));
    expect(werte().rundenzahl).toBe(12);
    await fireEvent.press(screen.getByTestId('hausregeln-runden-plus'));
    expect(werte().rundenzahl).toBe(13);
    await fireEvent.press(screen.getByTestId('hausregeln-runden-minus'));
    await fireEvent.press(screen.getByTestId('hausregeln-runden-minus'));
    expect(werte().rundenzahl).toBe(11);
  });

  it('schaltet mit Vollversion ganze Säulen, lässt aber immer ein Spiel an', async () => {
    useEinstellungsStore.setState({ werte: { ...STANDARD_EINSTELLUNGEN, vollversion: true } });
    await render(<Hausregeln />);
    for (const saeule of ['wissen', 'bluff', 'soziales']) {
      await fireEvent.press(screen.getByTestId(`hausregeln-saeule-${saeule}`));
    }
    expect(screen.queryByTestId('hausregeln-letztes')).toBeNull();
    await fireEvent.press(screen.getByTestId('hausregeln-saeule-skill'));
    expect(screen.getByTestId('hausregeln-letztes')).toHaveTextContent(
      /Mindestens ein Spiel, das schon zu dritt spielbar ist, bleibt an\./,
    );
    expect(werte().abgewaehlteSpiele.length).toBeLessThan(SPIEL_IDS.length);
    // „Alle an“ holt eine Säule zurück.
    await fireEvent.press(screen.getByTestId('hausregeln-saeule-wissen'));
    expect(screen.getByTestId('hausregeln-spiel-schaetzWette')).toBeChecked();
  });
});
