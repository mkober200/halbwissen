import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

import type { PartieZustand } from '@/engine/partie';

import { Endstand } from './Endstand';

const NAMEN = ['Ana', 'Ben', 'Cem', 'Dora', 'Emil', 'Fiona', 'Gül'];
const zustand = {
  spieler: NAMEN.map((name, i) => ({ id: `s${i}`, name, avatar: null, chips: 2000 - i * 100 })),
  endstand: NAMEN.map((_, i) => ({ spieler: `s${i}`, platz: i + 1 })),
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
});
