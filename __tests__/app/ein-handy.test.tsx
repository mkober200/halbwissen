import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { FluechtigerGesehenSpeicher } from '@/content/gesehen';
import { useEinstellungsStore } from '@/einstellungen/store';
import { SPIEL_IDS } from '@/games';
import { passendeLaenge } from '@/partie/hausregeln';
import { useSpielerAuswahl } from '@/partie/auswahl';
import { FluechtigerMitspielerSpeicher, ICH } from '@/partie/mitspieler';
import { setzeDienste, usePartieStore, verlassePartie } from '@/partie/store';

import EinHandy from '../../app/ein-handy/index';
import NeuerSpieler from '../../app/ein-handy/neuer-spieler';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({}),
}));
jest.mock('@/partie/dienste', () => ({ richtePartieDiensteEin: jest.fn() }));
const mockRouter = (jest.requireMock('expo-router') as { router: Record<string, jest.Mock> })
  .router;

let mitspieler: FluechtigerMitspielerSpeicher;

async function geladen() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

beforeEach(() => {
  Object.values(mockRouter).forEach((f) => f.mockClear());
  useSpielerAuswahl.setState({ spieler: [], vorbelegt: false });
  useEinstellungsStore.setState((z) => ({
    werte: { ...z.werte, name: 'Lars', avatar: { figur: 'fuchs', farbe: 'rot' } as never },
  }));
  mitspieler = new FluechtigerMitspielerSpeicher();
  setzeDienste({
    gesehen: () => Promise.resolve(new FluechtigerGesehenSpeicher()),
    mitspieler: () => Promise.resolve(mitspieler),
    seed: () => 1,
  });
});

afterEach(() => {
  verlassePartie();
  useEinstellungsStore.setState((z) => ({
    werte: {
      ...z.werte,
      joker: true,
      abgewaehlteSpiele: [],
      startchips: 1000,
      tempo: 'normal',
    },
  }));
});

describe('Ein Handy: Spieler wählen', () => {
  it('hat das eigene Profil schon drin und startet erst ab 3 Spielern', async () => {
    await render(<EinHandy />);
    await geladen();
    expect(screen.getByTestId(`spieler-${ICH}`)).toHaveTextContent(/Lars/);
    expect(screen.getByTestId('ein-handy-starten')).toBeDisabled();
    expect(screen.getByText(/mindestens 3/i)).toBeOnTheScreen();
  });

  it('übernimmt die Gruppe der letzten Partie und startet die Partie', async () => {
    await mitspieler.merke(
      [
        { id: 'm1', name: 'Ben', avatar: null },
        { id: 'm2', name: 'Cem', avatar: null },
      ],
      10,
    );
    await render(<EinHandy />);
    await geladen();
    expect(screen.getByTestId('spieler-m1')).toBeOnTheScreen();
    expect(screen.getByTestId('spieler-m2')).toBeOnTheScreen();
    // Mit 14 Minispielen reicht es inzwischen auch für „Lang“ (14 Spiele und das Finale).
    expect(screen.queryByTestId('ein-handy-kuerzer')).toBeNull();
    await fireEvent.press(screen.getByText('Lang'));
    expect(screen.queryByTestId('ein-handy-kuerzer')).toBeNull();
    await fireEvent.press(screen.getByText('Normal'));
    await fireEvent.press(screen.getByTestId('ein-handy-starten'));
    await geladen();
    expect(usePartieStore.getState().zustand?.spieler.map((s) => s.name)).toEqual([
      'Lars',
      'Ben',
      'Cem',
    ]);
    expect(mockRouter.replace).toHaveBeenCalledWith('/partie');
  });

  it('zeigt die Hausregeln, wird mit wenigen Spielen kürzer und startet mit ihnen', async () => {
    await mitspieler.merke(
      [
        { id: 'm1', name: 'Ben', avatar: null },
        { id: 'm2', name: 'Cem', avatar: null },
      ],
      10,
    );
    const alle = SPIEL_IDS.length;
    const nur = ['schaetzWette', 'innereUhr', 'fachgebiet', 'chipturm'];
    useEinstellungsStore.setState((z) => ({
      werte: {
        ...z.werte,
        joker: false,
        startchips: 1500,
        tempo: 'gemuetlich',
        // Mehr als 5 abwählen geht nur mit Vollversion (Lars 22.12.2026).
        vollversion: true,
        abgewaehlteSpiele: SPIEL_IDS.filter((id) => !nur.includes(id)),
      },
    }));
    await render(<EinHandy />);
    await geladen();
    expect(screen.getByTestId('hausregeln-zeile')).toHaveTextContent(
      `4 von ${alle} Spielen, Joker aus, Chaos-Runden automatisch, Tempo Gemütlich, 1.500 Chips, Wortfilter aus.`,
    );
    expect(screen.getByTestId('ein-handy-kuerzer')).toHaveTextContent(
      'Mit euren Hausregeln spielt ihr 4 Spiele und das Finale.',
    );
    await fireEvent.press(screen.getByTestId('hausregeln-zeile-knopf'));
    expect(mockRouter.push).toHaveBeenCalledWith('/hausregeln');
    await fireEvent.press(screen.getByTestId('ein-handy-starten'));
    await geladen();
    const z = usePartieStore.getState().zustand!;
    expect(z.joker.an).toBe(false);
    expect(z.tempo).toBe(1.5);
    expect(z.spieler.every((s) => s.chips === 1500)).toBe(true);
    expect(z.wortfilter).toBe(false);
    expect(
      z.plan
        .filter((p) => p.id !== 'finale')
        .map((p) => p.id)
        .sort(),
    ).toEqual([...nur].sort());
    // Die passende Länge ist vorgewählt: Kurz reicht für 4 Spiele (Wunsch des Nutzers 22.12.2026).
    expect(z.laenge).toBe('kurz');
  });

  it('wählt bei 7 ausgewählten Spielen Normal, damit alle drankommen, und nennt Spiele, die zu dritt nicht gehen', async () => {
    await mitspieler.merke(
      [
        { id: 'm1', name: 'Ben', avatar: null },
        { id: 'm2', name: 'Cem', avatar: null },
      ],
      10,
    );
    const nur = [
      'schaetzWette',
      'fachgebiet',
      'innereUhr',
      'chipturm',
      'glaubstDuMir',
      'zeitstrahl',
      'werVonUns',
    ];
    useEinstellungsStore.setState((z) => ({
      werte: {
        ...z.werte,
        vollversion: true,
        abgewaehlteSpiele: SPIEL_IDS.filter((id) => !nur.includes(id)),
      },
    }));
    await render(<EinHandy />);
    await geladen();
    const moeglich = nur.filter(
      (id) => id !== 'werVonUns' && id !== 'handAufsHerz' && id !== 'exot' && id !== 'einerMeinung',
    ).length;
    expect(screen.getByTestId('ein-handy-kuerzer')).toHaveTextContent(
      new RegExp(`^Mit euren Hausregeln spielt ihr ${moeglich} Spiele und das Finale\\. `),
    );
    expect(screen.getByTestId('ein-handy-kuerzer')).toHaveTextContent(
      /Wer von uns …\?.*erst ab 4 Spielern/,
    );
    await fireEvent.press(screen.getByTestId('ein-handy-starten'));
    await geladen();
    const z = usePartieStore.getState().zustand!;
    expect(z.laenge).toBe(passendeLaenge(moeglich));
    // Lang hat 10 Runden: höchstens 9 Spiele und das Finale.
    expect(z.plan.filter((p) => p.id !== 'finale')).toHaveLength(Math.min(moeglich, 9));
  });

  it('hält mit Vollversion immer ein Spiel plus Finale spielbar, auch wenn fast alles abgewählt ist', async () => {
    await mitspieler.merke(
      [
        { id: 'm1', name: 'Ben', avatar: null },
        { id: 'm2', name: 'Cem', avatar: null },
      ],
      10,
    );
    useEinstellungsStore.setState((z) => ({
      werte: {
        ...z.werte,
        vollversion: true,
        abgewaehlteSpiele: SPIEL_IDS.filter((id) => id !== 'werVonUns' && id !== 'handAufsHerz'),
      },
    }));
    await render(<EinHandy />);
    await geladen();
    // Nur zwei Spiele ab 4 Spielern wären an: Ein Spiel, das zu dritt geht, kommt dazu.
    expect(screen.getByTestId('ein-handy-kuerzer')).toHaveTextContent(
      /spielt ihr 1 Spiel und das Finale/,
    );
    expect(screen.getByTestId('ein-handy-starten')).not.toBeDisabled();
  });

  it('sagt bei eigener Rundenzahl, welche Spiele mit zu wenigen Spielern wegfallen und dass sich Spiele wiederholen', async () => {
    await mitspieler.merke(
      [
        { id: 'm1', name: 'Ben', avatar: null },
        { id: 'm2', name: 'Cem', avatar: null },
        { id: 'm3', name: 'Dora', avatar: null },
      ],
      10,
    );
    useEinstellungsStore.setState((z) => ({
      werte: { ...z.werte, vollversion: true, rundenzahl: 25, finale: true },
    }));
    await render(<EinHandy />);
    await geladen();
    // Zu viert geht alles: kein Hinweis.
    expect(screen.queryByTestId('ein-handy-kuerzer')).toBeNull();
    await fireEvent.press(screen.getByLabelText(/Dora entfernen/));
    const hinweis = screen.getByTestId('ein-handy-kuerzer');
    expect(hinweis).toHaveTextContent(
      /^Mit 3 Spielern fallen .*Wer von uns …\?.* weg \(erst ab 4 Spielern\)\./,
    );
    expect(hinweis).toHaveTextContent(/Es bleiben 23 Spiele, darum kommen manche mehrmals dran\.$/);
  });

  it('sagt bei eigener Rundenzahl, wenn nur ein Spiel übrig bleibt', async () => {
    await mitspieler.merke(
      [
        { id: 'm1', name: 'Ben', avatar: null },
        { id: 'm2', name: 'Cem', avatar: null },
      ],
      10,
    );
    useEinstellungsStore.setState((z) => ({
      werte: {
        ...z.werte,
        vollversion: true,
        rundenzahl: 6,
        finale: false,
        abgewaehlteSpiele: SPIEL_IDS.filter((id) => id !== 'werVonUns' && id !== 'schaetzWette'),
      },
    }));
    await render(<EinHandy />);
    await geladen();
    expect(screen.getByTestId('ein-handy-kuerzer')).toHaveTextContent(
      'Mit 3 Spielern fällt Wer von uns …? weg (erst ab 4 Spielern). Es bleibt nur Schätz & Wette. Es läuft jetzt am Stück.',
    );
  });

  it('holt entfernte Mitspieler mit einem Tipp zurück', async () => {
    await mitspieler.merke([{ id: 'm1', name: 'Ben', avatar: null }], 10);
    await render(<EinHandy />);
    await geladen();
    await fireEvent.press(screen.getByLabelText(/Ben entfernen/));
    expect(screen.queryByTestId('spieler-m1')).toBeNull();
    await fireEvent.press(screen.getByTestId('zuletzt-m1'));
    expect(screen.getByTestId('spieler-m1')).toBeOnTheScreen();
  });

  it('löscht frühere Mitspieler über „Bearbeiten“ aus „Zuletzt dabei“', async () => {
    await mitspieler.merke([{ id: 'm1', name: 'Ben', avatar: null }], 10);
    await mitspieler.merke([{ id: 'm2', name: 'Cem', avatar: null }], 5);
    await render(<EinHandy />);
    await geladen();
    await fireEvent.press(screen.getByLabelText(/Ben entfernen/));
    await fireEvent.press(screen.getByTestId('zuletzt-bearbeiten'));
    await fireEvent.press(screen.getByTestId('zuletzt-m1'));
    expect(screen.queryByTestId('zuletzt-m1')).toBeNull();
    expect(screen.queryByTestId('spieler-m1')).toBeNull();
    expect((await mitspieler.lade()).map((m) => m.id)).toEqual(['m2']);
  });

  it('sagt bei 12 Spielern, dass nicht mehr gehen', async () => {
    await mitspieler.merke(
      Array.from({ length: 11 }, (_, i) => ({ id: `m${i}`, name: `Name ${i}`, avatar: null })),
      10,
    );
    await render(<EinHandy />);
    await geladen();
    expect(screen.getByTestId('ein-handy-voll')).toHaveTextContent(
      'Mehr als 12 Spieler sind nicht möglich.',
    );
    await fireEvent.press(screen.getByLabelText(/Name 0 entfernen/));
    expect(screen.queryByTestId('ein-handy-voll')).toBeNull();
  });

  it('öffnet „Neuer Spieler“', async () => {
    await render(<EinHandy />);
    await geladen();
    await fireEvent.press(screen.getByTestId('ein-handy-neu'));
    expect(mockRouter.push).toHaveBeenCalledWith('/ein-handy/neuer-spieler');
  });
});

describe('Ein Handy: Schwierigkeit und 18+ beim Spielstart', () => {
  async function mitDrei() {
    await mitspieler.merke(
      [
        { id: 'm1', name: 'Ben', avatar: null },
        { id: 'm2', name: 'Cem', avatar: null },
      ],
      10,
    );
    await render(<EinHandy />);
    await geladen();
  }
  const stufe = () => useEinstellungsStore.getState().werte.schwierigkeit;

  it('zeigt drei Knöpfe mit Erklärung', async () => {
    await mitDrei();
    expect(screen.getByTestId('alter-leicht')).toHaveTextContent(
      'LeichtFragen für die ganze Runde. Hier kann jeder mitreden.',
    );
    expect(screen.getByTestId('alter-leicht')).not.toHaveTextContent(/Kinder|Familie/);
    expect(screen.getByTestId('alter-mittel')).toHaveTextContent(
      'MittelSchon anspruchsvoller, aber trotzdem gut machbar.',
    );
    expect(screen.getByTestId('alter-schwer')).toHaveTextContent(
      'SchwerAnspruchsvolle Fragen, die ein gutes Allgemeinwissen voraussetzen.',
    );
    expect(screen.getByTestId('alter-ab18-zeile')).toHaveTextContent(/Spicy Fragen/);
  });

  it('wählt 18+ erst nach Bestätigung und startet die Partie damit', async () => {
    useEinstellungsStore.setState((z) => ({ werte: { ...z.werte, schwierigkeit: 2 } }));
    await mitDrei();
    await fireEvent.press(screen.getByTestId('alter-ab18'));
    await fireEvent.press(screen.getByText('Abbrechen'));
    expect(screen.getByTestId('alter-ab18')).not.toBeChecked();
    await fireEvent.press(screen.getByTestId('alter-ab18'));
    await fireEvent.press(screen.getByText('Alle hier sind mindestens 18'));
    expect(screen.getByTestId('alter-ab18')).toBeChecked();
    expect(screen.getByTestId('alter-mittel')).toBeChecked();
    await fireEvent.press(screen.getByTestId('ein-handy-starten'));
    await geladen();
    expect(usePartieStore.getState().einrichtung?.stufe).toEqual({ schwierigkeit: 2, ab18: true });
  });

  it('merkt sich die Schwierigkeit, aber 18+ ist nie vorgewählt', async () => {
    useEinstellungsStore.setState((z) => ({ werte: { ...z.werte, schwierigkeit: 3 } }));
    await mitDrei();
    expect(screen.getByTestId('alter-schwer')).toBeChecked();
    expect(screen.getByTestId('alter-ab18')).not.toBeChecked();
    await fireEvent.press(screen.getByTestId('alter-leicht'));
    expect(stufe()).toBe(1);
    await fireEvent.press(screen.getByTestId('ein-handy-starten'));
    await geladen();
    expect(usePartieStore.getState().einrichtung?.stufe).toEqual({ schwierigkeit: 1, ab18: false });
  });
});

describe('Neuer Spieler', () => {
  it('legt einen Spieler mit Name an und lässt keinen doppelten Namen zu', async () => {
    useSpielerAuswahl.setState({
      spieler: [{ id: ICH, name: 'Lars', avatar: null }],
      vorbelegt: true,
    });
    await render(<NeuerSpieler />);
    const knopf = screen.getByTestId('neuer-spieler-hinzufuegen');
    expect(knopf).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('profil-name'), 'lars ');
    expect(knopf).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('profil-name'), 'Mia');
    expect(knopf).toBeEnabled();
    await fireEvent.press(knopf);
    expect(useSpielerAuswahl.getState().spieler.map((s) => s.name)).toEqual(['Lars', 'Mia']);
    expect(mockRouter.back).toHaveBeenCalled();
  });
});
