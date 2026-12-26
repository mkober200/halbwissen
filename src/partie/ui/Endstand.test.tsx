import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { PartieZustand } from '@/engine/partie';

import { Endstand } from './Endstand';

const NAMEN = ['Ana', 'Ben', 'Cem', 'Dora', 'Emil', 'Fiona', 'Gül'];
const zustand = {
  spieler: NAMEN.map((name, i) => ({ id: `s${i}`, name, avatar: null, chips: 2000 - i * 100 })),
  endstand: NAMEN.map((_, i) => ({ spieler: `s${i}`, platz: i + 1, chips: 2000 - i * 100 })),
  statistik: {
    s2: { reingelegt: 4 },
    s0: { treffer: 7 },
    s5: { groessterVerlust: 250 },
  },
} as unknown as PartieZustand;

describe('Endstand mit Podium', () => {
  it('zeigt nach dem Podium Platz 4 und 5, den Rest per Knopf', async () => {
    await render(<Endstand zustand={zustand} onRevanche={jest.fn()} onZumStart={jest.fn()} />);
    expect(screen.queryByTestId('rang-s3')).toBeNull();
    await fireEvent.press(screen.getByTestId('podium'));
    expect(screen.getByTestId('sieger')).toHaveTextContent('Ana gewinnt!');
    expect(screen.getByTestId('rang-s3')).toBeOnTheScreen();
    expect(screen.getByTestId('rang-s4')).toBeOnTheScreen();
    expect(screen.queryByTestId('rang-s5')).toBeNull();
    await fireEvent.press(screen.getByTestId('ganze-rangliste'));
    expect(screen.getByTestId('rang-s6')).toBeOnTheScreen();
  });

  it('hat „Revanche“ und „Zum Start“ schon während der Siegerehrung', async () => {
    const onZumStart = jest.fn();
    await render(<Endstand zustand={zustand} onRevanche={jest.fn()} onZumStart={onZumStart} />);
    await fireEvent.press(screen.getByTestId('zum-start'));
    expect(onZumStart).toHaveBeenCalled();
  });

  it('sperrt die Revanche mit Hinweis, wenn zu wenige Spieler im Raum sind (Lobby-Test 25.12., A11)', async () => {
    const onRevanche = jest.fn();
    await render(
      <Endstand
        zustand={zustand}
        onRevanche={onRevanche}
        revancheGesperrt="Für eine Revanche braucht ihr mindestens 3 Spieler."
        onZumStart={jest.fn()}
      />,
    );
    expect(screen.getByTestId('revanche')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('revanche'));
    expect(onRevanche).not.toHaveBeenCalled();
    expect(screen.getByTestId('revanche-gesperrt')).toHaveTextContent(/mindestens 3 Spieler/);
  });

  it('zeigt mit dem Podium darunter die Ehrungen nacheinander, ohne Knopf', async () => {
    jest.useFakeTimers();
    await render(<Endstand zustand={zustand} onRevanche={jest.fn()} onZumStart={jest.fn()} />);
    expect(screen.queryByTestId('ehrungen')).toBeNull();
    await fireEvent.press(screen.getByTestId('podium'));
    expect(screen.getByTestId('ehrungen')).toBeOnTheScreen();
    expect(screen.queryByTestId('ehrung-luegenbaron')).toBeNull();
    for (let i = 0; i < 6; i += 1) {
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
    }
    expect(screen.getByTestId('ehrung-luegenbaron')).toHaveTextContent(
      /Cem.*Lügenbaron.*4 Mitspieler/,
    );
    expect(screen.getByTestId('ehrung-lexikon')).toHaveTextContent(/Ana/);
    expect(screen.getByTestId('ehrung-pechvogel')).toHaveTextContent(/Fiona.*Pechvogel.*250 Chips/);
    expect(screen.queryByTestId('ehrung-zocker')).toBeNull();
    expect(screen.getByTestId('revanche')).toBeOnTheScreen();
    jest.useRealTimers();
  });
});
