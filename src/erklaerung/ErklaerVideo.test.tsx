import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ErklaerKnopf } from './ErklaerKnopf';
import { erklaervideo } from './videos';

const audio = jest.requireMock('expo-audio') as {
  createAudioPlayer: jest.Mock;
  __player: { play: jest.Mock; pause: jest.Mock; seekTo: jest.Mock; remove: jest.Mock };
};

describe('Erklärvideo', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  it('zeigt keinen Knopf für ein Spiel ohne Video', async () => {
    await render(<ErklaerKnopf id="gibtEsNicht" name="Nichts" />);
    expect(screen.queryByTestId('erklaerung-gibtEsNicht')).toBeNull();
  });

  it('spielt Ton und Bilder passend ab, mit Pause, Nochmal und Schließen', async () => {
    const video = erklaervideo('schaetzWette')!;
    await render(<ErklaerKnopf id="schaetzWette" name="Schätz & Wette" />);
    await fireEvent.press(screen.getByTestId('erklaerung-schaetzWette'));

    expect(audio.createAudioPlayer).toHaveBeenCalledWith(video.ton);
    expect(audio.__player.play).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('erklaervideo-text')).toHaveTextContent(video.szenen[0]!.text);
    expect(screen.getByTestId('erklaervideo-bild-0')).toBeTruthy();

    // Die zweite Szene kommt, sobald ihr Satz beginnt.
    await act(async () => {
      jest.advanceTimersByTime(video.szenen[1]!.ab * 1000 + 300);
    });
    expect(screen.getByTestId('erklaervideo-text')).toHaveTextContent(video.szenen[1]!.text);

    // Pause hält Ton und Bilder an.
    await fireEvent.press(screen.getByTestId('erklaervideo-knopf'));
    expect(audio.__player.pause).toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(60_000);
    });
    expect(screen.getByTestId('erklaervideo-text')).toHaveTextContent(video.szenen[1]!.text);

    // Weiter bis zum Ende: dann „Nochmal ansehen“ und wieder von vorn.
    await fireEvent.press(screen.getByTestId('erklaervideo-knopf'));
    await act(async () => {
      jest.advanceTimersByTime(video.dauer * 1000);
    });
    expect(screen.getByText('erklaerung.nochmal')).toBeTruthy();
    expect(screen.getByTestId('erklaervideo-text')).toHaveTextContent(video.szenen.at(-1)!.text);
    await fireEvent.press(screen.getByTestId('erklaervideo-knopf'));
    await act(async () => {
      await Promise.resolve();
    });
    expect(audio.__player.seekTo).toHaveBeenCalledWith(0);
    expect(screen.getByTestId('erklaervideo-text')).toHaveTextContent(video.szenen[0]!.text);

    await fireEvent.press(screen.getByTestId('erklaervideo-schliessen'));
    expect(audio.__player.remove).toHaveBeenCalled();
    expect(screen.queryByTestId('erklaervideo')).toBeNull();
  });
});
