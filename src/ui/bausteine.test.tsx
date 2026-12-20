import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { leseAvatar } from '../engine/avatar';
import { Avatar } from './Avatar';
import { ChipAnzeige } from './ChipAnzeige';
import { Timer } from './Timer';
import { bewegung } from './tokens';
import { Weitergabe } from './Weitergabe';
import { formatiereZahl, zifferAnhaengen, zifferLoeschen } from './zahlen';
import { Zahleneingabe } from './Zahleneingabe';

describe('Zahlen', () => {
  it('setzt Tausenderpunkte und ein echtes Minuszeichen', () => {
    expect(formatiereZahl(1234567)).toBe('1.234.567');
    expect(formatiereZahl(-1500)).toBe('−1.500');
    expect(formatiereZahl(0)).toBe('0');
  });

  it('lässt keine führenden Nullen und keine zu langen Zahlen zu', () => {
    expect(zifferAnhaengen('0', '5', 12)).toBe('5');
    expect(zifferAnhaengen('123', '4', 3)).toBe('123');
    expect(zifferAnhaengen('12', 'x', 12)).toBe('12');
    expect(zifferLoeschen('123')).toBe('12');
  });
});

function EingabeTest() {
  const [wert, setWert] = useState('');
  return <Zahleneingabe wert={wert} onAendern={setWert} einheit="Stück" />;
}

describe('Zahleneingabe', () => {
  it('zeigt 1234567 als „1.234.567“ und löscht die letzte Ziffer', async () => {
    await render(<EingabeTest />);
    for (const z of '1234567') await fireEvent.press(screen.getByLabelText(z));
    expect(screen.getByTestId('zahleneingabe-wert')).toHaveTextContent('1.234.567');
    expect(screen.getByLabelText('Eingabe: 1.234.567 Stück')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Löschen'));
    expect(screen.getByTestId('zahleneingabe-wert')).toHaveTextContent('123.456');
  });
});

describe('Weitergabe', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('deckt erst nach dem Halten auf, nicht bei kurzem Tippen', async () => {
    const aufgedeckt = jest.fn();
    await render(
      <Weitergabe
        name="Lisa"
        avatar={leseAvatar({ figur: 7, farbe: 2 })}
        onAufgedeckt={aufgedeckt}
      />,
    );
    expect(screen.getByLabelText('Gib das Handy an Lisa')).toBeOnTheScreen();
    expect(screen.getByTestId('weitergabe-name')).toHaveTextContent('Lisa');
    expect(screen.getByLabelText('Figur auf Rosa')).toBeOnTheScreen();

    const knopf = screen.getByTestId('halten-knopf');
    await fireEvent(knopf, 'pressIn');
    await act(() => jest.advanceTimersByTime(bewegung.aufdeckenHalten - 100));
    await fireEvent(knopf, 'pressOut');
    await act(() => jest.advanceTimersByTime(1000));
    expect(aufgedeckt).not.toHaveBeenCalled();

    await fireEvent(knopf, 'pressIn');
    await act(() => jest.advanceTimersByTime(bewegung.aufdeckenHalten));
    expect(aufgedeckt).toHaveBeenCalledTimes(1);
  });
});

describe('Timer', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('läuft ab und meldet das genau einmal', async () => {
    const ablauf = jest.fn();
    await render(<Timer dauerMs={3000} laeuft onAbgelaufen={ablauf} testID="timer" />);
    expect(screen.getByLabelText('Noch 3 Sekunden')).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(2100));
    expect(screen.getByLabelText('Noch 1 Sekunde')).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(2000));
    expect(ablauf).toHaveBeenCalledTimes(1);
  });

  it('bleibt in der Pause stehen und läuft danach weiter', async () => {
    const ablauf = jest.fn();
    const ansicht = await render(<Timer dauerMs={10000} laeuft onAbgelaufen={ablauf} />);
    await act(() => jest.advanceTimersByTime(4000));
    await ansicht.rerender(<Timer dauerMs={10000} laeuft={false} onAbgelaufen={ablauf} />);
    await act(() => jest.advanceTimersByTime(20000));
    expect(ablauf).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Noch 6 Sekunden')).toBeOnTheScreen();
    await ansicht.rerender(<Timer dauerMs={10000} laeuft onAbgelaufen={ablauf} />);
    await act(() => jest.advanceTimersByTime(6100));
    expect(ablauf).toHaveBeenCalledTimes(1);
  });
});

describe('Chip-Anzeige und Avatar', () => {
  it('liest den Betrag mit Tausenderpunkt vor', async () => {
    await render(<ChipAnzeige betrag={1000} />);
    expect(screen.getByLabelText('1.000 Chips')).toBeOnTheScreen();
  });

  it('beschreibt einen fehlenden Avatar', async () => {
    await render(<Avatar wahl={null} groesse={48} />);
    expect(screen.getByLabelText('Noch keine Figur')).toBeOnTheScreen();
  });
});
