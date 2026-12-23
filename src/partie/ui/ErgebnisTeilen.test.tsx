import '@/i18n';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

import type { PartieZustand } from '@/engine/partie';

import { bildDatum, turmReihen, turmScheiben } from './ErgebnisBild';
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

async function oeffneVorschau() {
  await render(<Endstand zustand={zustand} onRevanche={jest.fn()} onZumStart={jest.fn()} />);
  expect(screen.queryByTestId('ergebnis-teilen')).toBeNull();
  await fireEvent.press(screen.getByTestId('podium'));
  await fireEvent.press(screen.getByTestId('ergebnis-teilen'));
}

describe('Ergebnis-Bild zum Teilen', () => {
  beforeEach(() => jest.clearAllMocks());

  it('erscheint erst nach dem Podium und zeigt alle Plätze und die Ehrungen', async () => {
    await oeffneVorschau();
    expect(screen.getByTestId('ergebnis-bild')).toBeOnTheScreen();
    expect(screen.getByTestId('ergebnis-sieger')).toHaveTextContent('Ana gewinnt!');
    // Im Bild hat jeder Spieler einen Chipturm, nicht nur die ersten fünf.
    for (const id of ['s0', 's1', 's2', 's3', 's4', 's5', 's6']) {
      expect(screen.getByTestId(`ergebnis-rang-${id}`)).toBeOnTheScreen();
    }
    expect(screen.getByTestId('ergebnis-rang-s6')).toHaveTextContent(/1\.400.*Gül/);
    expect(screen.getByTestId('ergebnis-ehrung-luegenbaron')).toHaveTextContent(/Cem.*Lügenbaron/);
    expect(screen.getByTestId('ergebnis-ehrung-pechvogel')).toHaveTextContent(/Fiona.*Pechvogel/);
  });

  it('nimmt das Bild als PNG auf und öffnet das Teilen-Fenster', async () => {
    await oeffneVorschau();
    await fireEvent.press(screen.getByTestId('ergebnis-teilen-los'));
    await waitFor(() => expect(Sharing.shareAsync).toHaveBeenCalled());
    expect(captureRef).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ format: 'png', result: 'tmpfile' }),
    );
    expect(Sharing.shareAsync).toHaveBeenCalledWith(
      'file:///tmp/ergebnis.png',
      expect.objectContaining({ mimeType: 'image/png' }),
    );
    expect(screen.queryByTestId('ergebnis-fehler')).toBeNull();
  });

  it('meldet einen Fehler, wenn das Bild nicht entsteht', async () => {
    jest.mocked(captureRef).mockRejectedValueOnce(new Error('kaputt'));
    await oeffneVorschau();
    await fireEvent.press(screen.getByTestId('ergebnis-teilen-los'));
    await waitFor(() => expect(screen.getByTestId('ergebnis-fehler')).toBeOnTheScreen());
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });

  it('baut jeden Turm so hoch wie seine Chips, mindestens eine Scheibe', () => {
    expect(turmScheiben(2000, 2000)).toBe(15);
    expect(turmScheiben(1000, 2000)).toBe(8);
    expect(turmScheiben(0, 2000)).toBe(1);
    expect(turmScheiben(0, 0)).toBe(1);
    expect(turmScheiben(2000, 2000, 80)).toBe(8);
  });

  it('stellt die Türme ab 8 Spielern in zwei Reihen auf', () => {
    expect(turmReihen([1, 2, 3, 4, 5, 6, 7])).toEqual([[1, 2, 3, 4, 5, 6, 7]]);
    expect(turmReihen([1, 2, 3, 4, 5, 6, 7, 8])).toEqual([
      [1, 2, 3, 4],
      [5, 6, 7, 8],
    ]);
    expect(turmReihen([1, 2, 3, 4, 5, 6, 7, 8, 9])).toEqual([
      [1, 2, 3, 4, 5],
      [6, 7, 8, 9],
    ]);
  });

  it('schreibt das Datum deutsch aus', () => {
    expect(bildDatum(new Date(2026, 11, 31))).toBe('31. Dezember 2026');
  });
});
