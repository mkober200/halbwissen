import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Podium, PODIUM_ABLAUF, type PodiumEintrag } from './Podium';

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

describe('Podium (DECISIONS.md „Siegerehrung mit Podium“)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('deckt erst Platz 3, dann Platz 2 und zuletzt Platz 1 auf', async () => {
    const stufen: number[] = [];
    await render(<Podium eintraege={EINTRAEGE} onStufe={(s) => stufen.push(s)} />);
    const beschriftet = (id: string) =>
      screen.getByTestId(`podium-${id}`).props.accessibilityLabel as string | undefined;
    expect(beschriftet('c')).toBeUndefined();

    await warte(PODIUM_ABLAUF[0]);
    expect(beschriftet('c')).toBe('Platz 3: Cem, 980 Chips');
    expect(beschriftet('b')).toBeUndefined();

    await warte(PODIUM_ABLAUF[1] - PODIUM_ABLAUF[0]);
    expect(beschriftet('b')).toBe('Platz 2: Ben, 1.200 Chips');
    expect(beschriftet('a')).toBeUndefined();

    await warte(PODIUM_ABLAUF[2] - PODIUM_ABLAUF[1]);
    expect(beschriftet('a')).toBe('Platz 1: Ana, 1.450 Chips');
    await warte(PODIUM_ABLAUF[3]);
    expect(stufen.at(-1)).toBe(PODIUM_ABLAUF.length);
  });

  it('zeigt Platz und Chips auf jedem Turm', async () => {
    await render(<Podium eintraege={EINTRAEGE} />);
    await fireEvent.press(screen.getByTestId('podium'));
    expect(screen.getByTestId('podium-a')).toHaveTextContent(/1.*1\.450/);
    expect(screen.getByTestId('podium-b')).toHaveTextContent(/2.*1\.200/);
    expect(screen.getByTestId('podium-c')).toHaveTextContent(/3.*980/);
  });

  it('zeigt mit einem Tipp sofort alle Plätze', async () => {
    const stufen: number[] = [];
    await render(<Podium eintraege={EINTRAEGE} onStufe={(s) => stufen.push(s)} />);
    await fireEvent.press(screen.getByTestId('podium'));
    expect(stufen.at(-1)).toBe(PODIUM_ABLAUF.length);
  });
});
