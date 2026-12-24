import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { vergissFortsetzenFrage } from '@/bildschirme/FortsetzenFrage';
import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { FluechtigerSpielstandSpeicher } from '@/partie/spielstand';
import {
  setzeDienste,
  sichereSpielstand,
  starteEinHandyPartie,
  usePartieStore,
  verlassePartie,
} from '@/partie/store';
import { useEinstellungsStore } from '@/einstellungen/store';
import { direktZurueck, setzeLobbyDienst } from '@/lobby/store';
import { ProbeDienst } from '@/lobby/probe';

import { buehnenMasse } from '@/bildschirme/Buehne';

import Intro, { INTRO_DAUER, WECHSEL_DAUER } from '../../app/index';
import Startbildschirm from '../../app/start';

jest.mock('expo-router', () => ({
  router: {
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
    canDismiss: jest.fn(() => false),
    dismissTo: jest.fn(),
    setParams: jest.fn(),
  },
  useLocalSearchParams: () => mockParameter,
}));
let mockParameter: { zurueck?: string } = {};
const mockRouter = (jest.requireMock('expo-router') as { router: Record<string, jest.Mock> })
  .router;

function setzeGesehen(gesehen: boolean) {
  useEinstellungsStore.setState({
    werte: { ...STANDARD_EINSTELLUNGEN, einfuehrungGesehen: gesehen },
    geladen: true,
  });
}

describe('Intro', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });
  afterEach(() => jest.useRealTimers());

  it('dauert etwa 4 Sekunden (30 % langsamer als zuerst)', () => {
    expect(INTRO_DAUER).toBeGreaterThanOrEqual(3500);
    expect(INTRO_DAUER).toBeLessThanOrEqual(4500);
  });

  it('führt beim ersten Start in die Einführung', async () => {
    setzeGesehen(false);
    await render(<Intro />);
    expect(
      screen.getByLabelText('HALBWISSEN-Logo: Pokerchip, oben schwarz, unten rot'),
    ).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(INTRO_DAUER - 100));
    expect(mockRouter.replace).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTime(200));
    expect(mockRouter.replace).toHaveBeenCalledWith('/einfuehrung');
  });

  it('führt später zum Startbildschirm, nachdem Knöpfe und „Spiel starten“ eingeblendet sind', async () => {
    setzeGesehen(true);
    await render(<Intro />);
    await act(() => jest.advanceTimersByTime(INTRO_DAUER + 100));
    expect(mockRouter.replace).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTime(WECHSEL_DAUER));
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
    expect(mockRouter.replace).toHaveBeenCalledTimes(1);
  });

  it('lässt sich mit einem Tipp überspringen', async () => {
    setzeGesehen(true);
    await render(<Intro />);
    await fireEvent.press(screen.getByTestId('intro'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
    await act(() => jest.advanceTimersByTime(INTRO_DAUER + WECHSEL_DAUER + 100));
    expect(mockRouter.replace).toHaveBeenCalledTimes(1);
  });
});

describe('Zurück nach einem Neustart (Nachtest 10a)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockParameter = {};
  });
  afterEach(() => {
    setzeLobbyDienst(null);
    jest.useRealTimers();
  });

  it('wartet auf langsam geladene Einstellungen, statt die Einführung noch einmal zu zeigen', async () => {
    useEinstellungsStore.setState({ werte: { ...STANDARD_EINSTELLUNGEN }, geladen: false });
    await render(<Intro />);
    await fireEvent.press(screen.getByTestId('intro'));
    await act(() => jest.advanceTimersByTime(INTRO_DAUER + WECHSEL_DAUER + 500));
    expect(mockRouter.replace).not.toHaveBeenCalled();
    await act(() => setzeGesehen(true));
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
  });

  it('geht aus einer laufenden Lobby ohne Intro und ohne Klick zurück in den Raum', async () => {
    setzeLobbyDienst(new ProbeDienst({ anlegen: async () => null as never }), true);
    useEinstellungsStore.setState({
      werte: {
        ...STANDARD_EINSTELLUNGEN,
        einfuehrungGesehen: true,
        letzterRaum: 'ABCD',
        letzterRaumZeit: Date.now() - 10 * 60_000,
      },
      geladen: true,
    });
    await render(<Intro />);
    expect(mockRouter.replace).toHaveBeenCalledWith({
      pathname: '/start',
      params: { zurueck: 'ABCD' },
    });
    mockParameter = { zurueck: 'ABCD' };
    await render(<Startbildschirm />);
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/lobby/beitreten',
      params: { code: 'ABCD', sofort: '1' },
    });
  });
});

describe('Zurück in den Raum nach einem Neustart', () => {
  it('geht nur bis 30 Minuten nach dem letzten Lebenszeichen im Raum direkt zurück', () => {
    const jetzt = 1_000_000_000;
    const werte = (vorMin: number) => ({
      letzterRaum: 'ABCD',
      letzterRaumZeit: jetzt - vorMin * 60_000,
    });
    expect(direktZurueck(werte(0), jetzt)).toBe(true);
    expect(direktZurueck(werte(30), jetzt)).toBe(true);
    expect(direktZurueck(werte(31), jetzt)).toBe(false);
    expect(direktZurueck({ letzterRaum: '', letzterRaumZeit: jetzt }, jetzt)).toBe(false);
  });

  it('zeigt nach einem alten Raum normal den Startbildschirm', async () => {
    jest.clearAllMocks();
    setzeLobbyDienst(new ProbeDienst({ anlegen: async () => null as never }), true);
    useEinstellungsStore.setState({
      werte: {
        ...STANDARD_EINSTELLUNGEN,
        einfuehrungGesehen: true,
        letzterRaum: 'ABCD',
        letzterRaumZeit: Date.now() - 3 * 60 * 60_000,
      },
      geladen: true,
    });
    await render(<Intro />);
    expect(mockRouter.replace).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('intro'));
    await act(() => jest.advanceTimersByTime(WECHSEL_DAUER + 500));
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
  });
});

describe('Startbildschirm', () => {
  beforeEach(() => jest.clearAllMocks());

  it('passt Schrift und Chip an kleine und große Bildschirme an', () => {
    // Normales Handy: volle Größe.
    expect(buehnenMasse(390, 763)).toEqual({
      schrift: 69,
      chip: 107,
      tiefe: 62,
      eng: false,
      mitTitel: true,
    });
    expect(buehnenMasse(430, 880)).toMatchObject({ schrift: 79, chip: 118 });
    // Kleines Handy: alles kleiner, die Zeile über dem Fächer bleibt.
    expect(buehnenMasse(360, 616)).toMatchObject({
      schrift: 55,
      chip: 86,
      eng: true,
      mitTitel: true,
    });
    // Sehr kleines Handy: kleinster Chip, keine Zeile über dem Fächer.
    expect(buehnenMasse(320, 548)).toMatchObject({ schrift: 49, chip: 64, mitTitel: false });
    // Tablet: Schrift wächst nicht über die Inhaltsbreite hinaus.
    expect(buehnenMasse(1024, 1300)).toMatchObject({ schrift: 96, chip: 118, tiefe: 72 });
  });

  it('zeigt Schriftzug, Slogan, Logo-Chip, die vier Säulen, das Zahnrad „Einstellungen“ und „Spiel starten“', async () => {
    setzeGesehen(true);
    await render(<Startbildschirm />);
    expect(screen.getByLabelText('HALBWISSEN')).toBeOnTheScreen();
    expect(
      screen.getByLabelText('HALBWISSEN-Logo: Pokerchip, oben schwarz, unten rot'),
    ).toBeOnTheScreen();
    expect(
      screen.getByText('Das Partyspiel für alle, die von allem ein bisschen Ahnung haben.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('27 Minispiele in vier Säulen')).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('kartenfaecher'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 342, height: 200 } },
    });
    for (const name of ['Wissen', 'Bluff', 'Soziales', 'Skill']) {
      expect(screen.getByLabelText(`Säule ${name}`)).toBeOnTheScreen();
    }
    await fireEvent.press(screen.getByTestId('start-einstellungen'));
    expect(mockRouter.push).toHaveBeenCalledWith('/einstellungen');
    await fireEvent.press(screen.getByText('Spiel starten'));
    expect(mockRouter.push).toHaveBeenCalledWith('/spielen');
    await fireEvent.press(screen.getByLabelText('Anleitung'));
    expect(mockRouter.push).toHaveBeenCalledWith('/anleitung');
  });
});

describe('Partie fortsetzen? (SPEC 18)', () => {
  const spieler = ['Ana', 'Ben', 'Cem', 'Dana', 'Emil'].map((name, i) => ({
    id: `s${i}`,
    name,
    avatar: null,
  }));
  let speicher: FluechtigerSpielstandSpeicher;

  async function abgestuerztePartie() {
    speicher = new FluechtigerSpielstandSpeicher();
    setzeDienste({ spielstand: () => Promise.resolve(speicher) });
    await starteEinHandyPartie({ spieler, laenge: 'normal' });
    await sichereSpielstand();
    // Absturz: Der Store ist leer, nur der gespeicherte Stand bleibt.
    usePartieStore.setState({ zustand: null, einrichtung: null });
  }

  beforeEach(() => {
    jest.clearAllMocks();
    vergissFortsetzenFrage();
    setzeGesehen(true);
  });
  afterEach(() => verlassePartie());

  it('fragt beim Öffnen und setzt die Partie fort', async () => {
    await abgestuerztePartie();
    await render(<Startbildschirm />);
    expect(await screen.findByText('Partie fortsetzen?')).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Die Partie mit Ana, Ben, Cem und 2 weiteren Personen ist noch nicht fertig. Sie stand bei Runde 1 von 8.',
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Fortsetzen'));
    expect(usePartieStore.getState().zustand?.phase).toBe('spielkarte');
    expect(mockRouter.replace).toHaveBeenCalledWith('/partie');
  });

  it('verwirft die Partie auf Wunsch und fragt pro App-Start nur einmal', async () => {
    await abgestuerztePartie();
    const erster = await render(<Startbildschirm />);
    await fireEvent.press(await screen.findByText('Verwerfen'));
    expect(screen.queryByText('Partie fortsetzen?')).toBeNull();
    await sichereSpielstand();
    expect(await speicher.lade()).toBeNull();
    erster.unmount();
    await abgestuerztePartie();
    await render(<Startbildschirm />);
    await act(() => Promise.resolve());
    expect(screen.queryByText('Partie fortsetzen?')).toBeNull();
  });

  it('fragt nicht, wenn keine Partie offen ist', async () => {
    setzeDienste({ spielstand: () => Promise.resolve(new FluechtigerSpielstandSpeicher()) });
    await render(<Startbildschirm />);
    await act(() => Promise.resolve());
    expect(screen.queryByText('Partie fortsetzen?')).toBeNull();
  });
});
