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
  it('zeigt nach dem Podium ab Platz 4 alles per Knopf', async () => {
    await render(<Endstand zustand={zustand} onRevanche={jest.fn()} onZumStart={jest.fn()} />);
    expect(screen.queryByTestId('ganze-rangliste')).toBeNull();
    await fireEvent.press(screen.getByTestId('podium'));
    expect(screen.getByTestId('sieger')).toHaveTextContent('Ana gewinnt!');
    expect(screen.queryByTestId('rang-s3')).toBeNull();
    await fireEvent.press(screen.getByTestId('ganze-rangliste'));
    expect(screen.getByTestId('rang-s3')).toBeOnTheScreen();
    expect(screen.getByTestId('rang-s6')).toBeOnTheScreen();
  });

  it('zeigt bei 3 Spielern keinen Ranglisten-Knopf', async () => {
    const drei = {
      ...zustand,
      spieler: zustand.spieler.slice(0, 3),
      endstand: zustand.endstand!.slice(0, 3),
    } as PartieZustand;
    await render(<Endstand zustand={drei} onRevanche={jest.fn()} onZumStart={jest.fn()} />);
    await fireEvent.press(screen.getByTestId('podium'));
    expect(screen.queryByTestId('ganze-rangliste')).toBeNull();
  });

  it('hat „Revanche“ und „Zum Start“ schon während der Siegerehrung', async () => {
    const onZumStart = jest.fn();
    await render(<Endstand zustand={zustand} onRevanche={jest.fn()} onZumStart={onZumStart} />);
    await fireEvent.press(screen.getByTestId('zum-start'));
    expect(onZumStart).toHaveBeenCalled();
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
    expect(screen.getByTestId('ehrung-luegenbaron')).toHaveTextContent(/Lügenbaron.*Cem/);
    expect(screen.getByTestId('ehrung-lexikon')).toHaveTextContent(/Ana/);
    expect(screen.getByTestId('ehrung-pechvogel')).toHaveTextContent(/Pechvogel.*Fiona/);
    // Wofür es die Rolle gab, steht nach dem Antippen da.
    expect(screen.queryByTestId('ehrung-pechvogel-text')).toBeNull();
    await fireEvent.press(screen.getByTestId('ehrung-pechvogel'));
    expect(screen.getByTestId('ehrung-pechvogel-text')).toHaveTextContent(
      'Fiona: 250 Chips in einer Runde verloren',
    );
    expect(screen.queryByTestId('ehrung-zocker')).toBeNull();
    expect(screen.getByTestId('revanche')).toBeOnTheScreen();
    jest.useRealTimers();
  });
});
