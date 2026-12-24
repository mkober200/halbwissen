import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { ErklaerKnopf } from '@/erklaerung/ErklaerKnopf';

import { VideoFuerAlle } from './LobbyPartie';

const audio = jest.requireMock('expo-audio') as {
  createAudioPlayer: jest.Mock;
  __player: { play: jest.Mock; muted?: boolean };
};

/** DECISIONS.md „Erklärvideo vor dem Spiel“: Die Spielleitung startet das Video für alle. */
describe('Lobby: Erklärvideo für alle', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    audio.__player.muted = false;
  });

  it('geht bei einem neuen Start auf, stumm mit „Ton an“, und jeder schließt es bei sich', async () => {
    const baum = (nr: number) => (
      <VideoFuerAlle id="reaktion" runde={2} start={{ runde: 2, nr }} mitTon={false} />
    );
    // Wer erst nach dem Start dazukommt oder neu lädt, bekommt es nicht aufgedrängt.
    const { rerender } = await render(baum(1));
    expect(screen.queryByTestId('erklaervideo')).toBeNull();
    await rerender(baum(2));
    expect(screen.getByTestId('erklaervideo')).toBeOnTheScreen();
    expect(audio.__player.muted).toBe(true);
    await fireEvent.press(screen.getByText('Ton an'));
    expect(audio.__player.muted).toBe(false);
    expect(screen.getByText('Ton aus')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('erklaervideo-schliessen'));
    expect(screen.queryByTestId('erklaervideo')).toBeNull();
    // Ein weiterer Start öffnet es noch einmal, von vorn.
    await rerender(baum(3));
    expect(screen.getByTestId('erklaervideo')).toBeOnTheScreen();
  });

  it('spielt bei der Spielleitung mit Ton und ohne Ton-Knopf', async () => {
    const { rerender } = await render(
      <VideoFuerAlle id="reaktion" runde={0} start={undefined} mitTon />,
    );
    await rerender(<VideoFuerAlle id="reaktion" runde={0} start={{ runde: 0, nr: 1 }} mitTon />);
    expect(screen.getByTestId('erklaervideo')).toBeOnTheScreen();
    expect(audio.__player.muted).toBe(false);
    expect(screen.queryByTestId('erklaervideo-ton')).toBeNull();
  });

  it('öffnet nichts für den Start einer anderen Runde', async () => {
    const { rerender } = await render(
      <VideoFuerAlle id="reaktion" runde={3} start={undefined} mitTon={false} />,
    );
    await rerender(
      <VideoFuerAlle id="reaktion" runde={3} start={{ runde: 2, nr: 4 }} mitTon={false} />,
    );
    expect(screen.queryByTestId('erklaervideo')).toBeNull();
  });

  it('der Knopf der Spielleitung startet das Video für alle statt nur bei sich', async () => {
    const fuerAlle = jest.fn();
    await render(<ErklaerKnopf id="reaktion" name="Reaktion" onFuerAlle={fuerAlle} />);
    await fireEvent.press(screen.getByText('Erklärvideo für alle starten'));
    expect(fuerAlle).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('erklaervideo')).toBeNull();
  });
});
