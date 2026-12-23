import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Podium, PODIUM_ABLAUF, type PodiumEintrag } from './Podium';

const mockKlang = jest.fn();
jest.mock('@/ui/klang', () => ({ useKlang: () => mockKlang, stoppeKlang: jest.fn() }));

const eintrag = (id: string, name: string, chips: number, platz: number): PodiumEintrag => ({
  spieler: { id, name, avatar: null, chips },
  platz,
});
const EINTRAEGE = [
  eintrag('a', 'Ana', 1450, 1),
  eintrag('b', 'Ben', 1200, 2),
  eintrag('c', 'Cem', 980, 3),
];

async function warte(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}
const gespielt = (name: string) => mockKlang.mock.calls.filter(([k]) => k === name).length;

describe('Podium mit Ton (DECISIONS.md „Fanfare bei der Siegerehrung“)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockKlang.mockClear();
  });
  afterEach(() => jest.useRealTimers());

  it('startet die Fanfare mit dem Podium, genau einmal und ohne Trommelwirbel', async () => {
    await render(<Podium eintraege={EINTRAEGE} />);
    expect(gespielt('fanfare')).toBe(1);
    await warte(PODIUM_ABLAUF[3] + 1000);
    expect(gespielt('fanfare')).toBe(1);
    expect(gespielt('trommel')).toBe(0);
  });

  it('spielt beim Überspringen keine zweite Fanfare', async () => {
    await render(<Podium eintraege={EINTRAEGE} />);
    await fireEvent.press(screen.getByTestId('podium'));
    await warte(PODIUM_ABLAUF[3]);
    expect(gespielt('fanfare')).toBe(1);
  });
});
