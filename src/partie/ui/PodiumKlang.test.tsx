import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { bewegung } from '@/ui/tokens';

import { Podium, PODIUM_ABLAUF, type PodiumEintrag } from './Podium';

const mockKlang = jest.fn();
jest.mock('@/ui/klang', () => ({ useKlang: () => mockKlang }));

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

  it('spielt vor Platz 1 den Trommelwirbel, sein Ende fällt auf Platz 1, dann die Fanfare', async () => {
    await render(<Podium eintraege={EINTRAEGE} />);
    const wirbelAb = PODIUM_ABLAUF[2] - bewegung.trommelwirbel;
    await warte(wirbelAb - 1);
    expect(gespielt('trommel')).toBe(0);
    await warte(1);
    expect(gespielt('trommel')).toBe(1);
    expect(gespielt('fanfare')).toBe(0);
    await warte(PODIUM_ABLAUF[2] - wirbelAb - 1);
    expect(gespielt('fanfare')).toBe(0);
    await warte(1);
    expect(gespielt('fanfare')).toBe(1);
    // Nur einmal, auch wenn danach der Rest erscheint.
    await warte(PODIUM_ABLAUF[3]);
    expect(gespielt('fanfare')).toBe(1);
    expect(gespielt('trommel')).toBe(1);
  });

  it('spielt beim Überspringen sofort die Fanfare und keinen Trommelwirbel mehr', async () => {
    await render(<Podium eintraege={EINTRAEGE} />);
    await fireEvent.press(screen.getByTestId('podium'));
    expect(gespielt('fanfare')).toBe(1);
    await warte(PODIUM_ABLAUF[3]);
    expect(gespielt('trommel')).toBe(0);
    expect(gespielt('fanfare')).toBe(1);
  });
});
