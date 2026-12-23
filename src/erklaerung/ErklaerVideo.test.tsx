import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ErklaerKnopf } from './ErklaerKnopf';
import { AppState } from 'react-native';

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
    // Keine Untertitel mehr, der Satz steht nur für Bildschirmleser am Bild.
    expect(screen.queryByText(video.szenen[0]!.text)).toBeNull();
    expect(screen.getByTestId('erklaervideo-bild-0')).toHaveProp(
      'accessibilityLabel',
      video.szenen[0]!.text,
    );

    // Die zweite Szene kommt, sobald ihr Satz beginnt.
    await act(async () => {
      jest.advanceTimersByTime(video.szenen[1]!.ab * 1000 + 300);
    });
    expect(screen.getByTestId('erklaervideo-bild-1')).toBeTruthy();

    // Pause hält Ton und Bilder an.
    await fireEvent.press(screen.getByTestId('erklaervideo-knopf'));
    expect(audio.__player.pause).toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(60_000);
    });
    expect(screen.getByTestId('erklaervideo-bild-1')).toBeTruthy();

    // Weiter bis zum Ende: dann „Nochmal ansehen“ und wieder von vorn.
    await fireEvent.press(screen.getByTestId('erklaervideo-knopf'));
    await act(async () => {
      jest.advanceTimersByTime(video.dauer * 1000);
    });
    expect(screen.getByText('erklaerung.nochmal')).toBeTruthy();
    expect(screen.getByTestId(`erklaervideo-bild-${video.szenen.length - 1}`)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('erklaervideo-knopf'));
    await act(async () => {
      await Promise.resolve();
    });
    expect(audio.__player.seekTo).toHaveBeenCalledWith(0);
    expect(screen.getByTestId('erklaervideo-bild-0')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('erklaervideo-schliessen'));
    expect(audio.__player.remove).toHaveBeenCalled();
    expect(screen.queryByTestId('erklaervideo')).toBeNull();
  });

  it('hält an, wenn man die App verlässt, und steht danach nicht am Ende', async () => {
    let melde: ((stand: string) => void) | undefined;
    const abo = jest.spyOn(AppState, 'addEventListener').mockImplementation((_art, fn) => {
      melde = fn as (stand: string) => void;
      return { remove: jest.fn() } as never;
    });
    const video = erklaervideo('schaetzWette')!;
    await render(<ErklaerKnopf id="schaetzWette" name="Schätz & Wette" />);
    await fireEvent.press(screen.getByTestId('erklaerung-schaetzWette'));
    await act(async () => {
      jest.advanceTimersByTime(video.szenen[1]!.ab * 1000 + 300);
    });
    await act(async () => {
      melde?.('background');
    });
    expect(audio.__player.pause).toHaveBeenCalled();
    await act(async () => {
      melde?.('active');
      jest.advanceTimersByTime(60_000);
    });
    // Weiter steht an der Stelle, kein „Nochmal ansehen“.
    expect(screen.getByText('erklaerung.weiter')).toBeTruthy();
    expect(screen.getByTestId('erklaervideo-bild-1')).toBeTruthy();
    const balken = screen.getByTestId('erklaervideo-balken');
    expect(balken.props.accessibilityValue.now).toBeLessThan(100);
    abo.mockRestore();
  });

  it('steht nach Schließen und Wiederöffnen an derselben Stelle, nach dem Ende wieder vorn', async () => {
    const video = erklaervideo('fachgebiet')!;
    await render(<ErklaerKnopf id="fachgebiet" name="Fachgebiet" />);
    await fireEvent.press(screen.getByTestId('erklaerung-fachgebiet'));
    await act(async () => {
      jest.advanceTimersByTime(video.szenen[1]!.ab * 1000 + 300);
    });
    await fireEvent.press(screen.getByTestId('erklaervideo-schliessen'));
    audio.__player.play.mockClear();

    await fireEvent.press(screen.getByTestId('erklaerung-fachgebiet'));
    // Kein Neustart: „Weiter“, zweites Bild, Balken nicht bei 0, Ton an die Stelle gespult.
    expect(screen.getByText('erklaerung.weiter')).toBeTruthy();
    expect(screen.getByTestId('erklaervideo-bild-1')).toBeTruthy();
    expect(screen.getByTestId('erklaervideo-balken').props.accessibilityValue.now).toBeGreaterThan(
      0,
    );
    expect(audio.__player.play).not.toHaveBeenCalled();
    expect(audio.__player.seekTo).toHaveBeenCalledWith(expect.any(Number));

    // Weiter bis zum Ende, schließen: beim nächsten Öffnen von vorn.
    await fireEvent.press(screen.getByTestId('erklaervideo-knopf'));
    await act(async () => {
      jest.advanceTimersByTime(video.dauer * 1000);
    });
    await fireEvent.press(screen.getByTestId('erklaervideo-schliessen'));
    await fireEvent.press(screen.getByTestId('erklaerung-fachgebiet'));
    expect(screen.getByText('erklaerung.pause')).toBeTruthy();
    expect(screen.getByTestId('erklaervideo-bild-0')).toBeTruthy();
  });
});
