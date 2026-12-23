import '@/i18n';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { SPIEL_IDS } from '@/games';

import { WALZE_KLACKS } from '../walzeTakt';
import { Auslosung, WALZE_HALTEN_MS, WALZE_MS, walzenKacheln } from './Auslosung';

describe('Auslosung als Walze (DECISIONS.md)', () => {
  it('endet auf dem gelosten Spiel, ohne zwei gleiche nebeneinander', () => {
    for (const ziel of SPIEL_IDS) {
      for (let runde = 0; runde < 15; runde += 1) {
        const kacheln = walzenKacheln(ziel, runde);
        expect(kacheln[kacheln.length - 3]).toBe(ziel);
        expect(kacheln.length).toBeGreaterThan(SPIEL_IDS.length * 2);
        kacheln.forEach((id, i) => {
          if (i > 0) expect(id).not.toBe(kacheln[i - 1]);
        });
      }
    }
  });

  it('zeigt mit einer Auswahl nur diese Spiele, gleich lang wie sonst (Lobby)', () => {
    const aus = ['schaetzWette', 'werVonUns', 'innereUhr'] as const;
    for (const ziel of aus) {
      for (let runde = 0; runde < 15; runde += 1) {
        const kacheln = walzenKacheln(ziel, runde, aus);
        expect(kacheln[kacheln.length - 3]).toBe(ziel);
        expect(kacheln.length).toBeGreaterThan(SPIEL_IDS.length * 2);
        kacheln.forEach((id, i) => {
          expect(aus).toContain(id);
          if (i > 0) expect(id).not.toBe(kacheln[i - 1]);
        });
      }
    }
  });

  it('hat immer gleich viele Kacheln vor dem Ziel, passend zum Klang walze.wav', () => {
    const auswahlen = [SPIEL_IDS, ['schaetzWette', 'werVonUns', 'innereUhr'] as const];
    for (const aus of auswahlen) {
      for (const ziel of aus) {
        for (let runde = 0; runde < 30; runde += 1) {
          expect(walzenKacheln(ziel, runde, aus).length - 3).toBe(WALZE_KLACKS);
        }
      }
    }
  });

  it('läuft aus, zeigt das Spiel und ruft danach von selbst weiter', async () => {
    jest.useFakeTimers();
    const fertig = jest.fn();
    await render(<Auslosung ziel="chipturm" runde={2} onFertig={fertig} />);
    expect(screen.getByText('Runde 3')).toBeOnTheScreen();
    expect(screen.getByText('Das nächste Spiel wird gelost …')).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(WALZE_MS);
    });
    expect(screen.getByTestId('auslosung-ziel-chipturm')).toBeOnTheScreen();
    expect(fertig).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(WALZE_HALTEN_MS);
    });
    expect(fertig).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it('Tippen zeigt sofort das Spiel, lässt es kurz stehen, der Klang hört sofort auf', async () => {
    jest.useFakeTimers();
    const audio = jest.requireMock('expo-audio') as { __player: { pause: jest.Mock } };
    audio.__player.pause.mockClear();
    const fertig = jest.fn();
    await render(<Auslosung ziel="fachgebiet" runde={0} onFertig={fertig} />);
    await fireEvent.press(screen.getByTestId('auslosung'));
    expect(audio.__player.pause).toHaveBeenCalled();
    expect(screen.getByTestId('auslosung-ziel-fachgebiet')).toBeOnTheScreen();
    expect(fertig).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(WALZE_HALTEN_MS);
    });
    expect(fertig).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it('ein zweites Tippen geht gleich weiter', async () => {
    const fertig = jest.fn();
    await render(<Auslosung ziel="fachgebiet" runde={0} onFertig={fertig} />);
    await fireEvent.press(screen.getByTestId('auslosung'));
    await fireEvent.press(screen.getByTestId('auslosung'));
    expect(fertig).toHaveBeenCalledTimes(1);
  });

  it('Lobby: Ist der Host weiter, steht das Spiel noch kurz da', async () => {
    jest.useFakeTimers();
    const fertig = jest.fn();
    const ansicht = await render(<Auslosung ziel="fachgebiet" runde={0} fest onFertig={fertig} />);
    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    await ansicht.rerender(
      <Auslosung ziel="fachgebiet" runde={0} fest anhalten onFertig={fertig} />,
    );
    expect(screen.getByTestId('auslosung-ziel-fachgebiet')).toBeOnTheScreen();
    expect(fertig).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(WALZE_HALTEN_MS);
    });
    expect(fertig).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it('hält den Klang an, wenn die Walze verschwindet (Lobby: Host schaltet weiter)', async () => {
    const audio = jest.requireMock('expo-audio') as { __player: { pause: jest.Mock } };
    audio.__player.pause.mockClear();
    const { unmount } = await render(
      <Auslosung ziel="fachgebiet" runde={0} fest onFertig={jest.fn()} />,
    );
    await unmount();
    expect(audio.__player.pause).toHaveBeenCalled();
  });
});
