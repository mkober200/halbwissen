import '@/i18n';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

import type { PartieZustand } from '@/engine/partie';

import { bildDatum } from './ErgebnisBild';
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
    for (const id of ['s0', 's1', 's2']) {
      expect(screen.getByTestId(`ergebnis-podium-${id}`)).toBeOnTheScreen();
    }
    // Im Bild stehen alle Plätze, nicht nur 4 und 5.
    for (const id of ['s3', 's4', 's5', 's6']) {
      expect(screen.getByTestId(`ergebnis-rang-${id}`)).toBeOnTheScreen();
    }
    expect(screen.getByTestId('ergebnis-rang-s6')).toHaveTextContent(/7\..*Gül.*1\.400/);
    expect(screen.getByTestId('ergebnis-ehrung-luegenbaron')).toHaveTextContent(/Lügenbaron.*Cem/);
    expect(screen.getByTestId('ergebnis-ehrung-pechvogel')).toHaveTextContent(/Pechvogel.*Fiona/);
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

  it('schreibt das Datum deutsch aus', () => {
    expect(bildDatum(new Date(2026, 11, 31))).toBe('31. Dezember 2026');
  });
});
