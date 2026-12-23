import '@/i18n';
import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { bewegung } from '@/ui/tokens';
import { Spannung } from './gemeinsam';

const mockKlang = jest.fn();
jest.mock('@/ui/klang', () => ({ useKlang: () => mockKlang, stoppeKlang: jest.fn() }));

describe('„Und …“ (DECISIONS.md „Kürzerer Trommelwirbel und Klang beim kurzen „Und …““)', () => {
  beforeEach(() => {
    mockKlang.mockClear();
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  it('spielt beim kurzen „Und …“ den kurzen Klang und zeigt danach die Auflösung', async () => {
    await render(
      <Spannung>
        <Text>Auflösung</Text>
      </Spannung>,
    );
    expect(mockKlang).toHaveBeenCalledWith('spannung');
    expect(screen.getByTestId('spannung-text')).toHaveTextContent('Und …');
    await act(async () => {
      jest.advanceTimersByTime(bewegung.spannungspause);
    });
    expect(screen.getByText('Auflösung')).toBeOnTheScreen();
  });

  it('spielt vor dem Zwischenstand den Trommelwirbel, der nach 2 s endet', async () => {
    expect(bewegung.trommelwirbel).toBe(2000);
    await render(
      <Spannung trommel>
        <Text>Stand</Text>
      </Spannung>,
    );
    expect(mockKlang).toHaveBeenCalledWith('trommel');
    expect(mockKlang).not.toHaveBeenCalledWith('spannung');
    await act(async () => {
      jest.advanceTimersByTime(1999);
    });
    expect(screen.queryByText('Stand')).toBeNull();
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.getByText('Stand')).toBeOnTheScreen();
  });
});
