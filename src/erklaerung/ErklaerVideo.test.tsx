import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ErklaerKnopf } from './ErklaerKnopf';
import { AppState } from 'react-native';

import {
  AM_ENDE_ZU_MS,
  ErklaerVideo,
  TON_NEU_MS,
  TON_NEU_VERSUCHE,
  TON_WARTEN_MS,
} from './ErklaerVideo';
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

    // Der Ton-Kanal bleibt offen, solange das Video läuft (DECISIONS.md „Erklärvideo: Ton auf dem
    // iPhone festhalten“).
    expect(audio.createAudioPlayer).toHaveBeenCalledWith(video.ton, {
      keepAudioSessionActive: true,
    });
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

  it('schließt sich vor dem Spiel am Ende von selbst, außer man schaut noch einmal (Lobby-Test 25.12., A5)', async () => {
    const video = erklaervideo('schaetzWette')!;
    const zu = jest.fn();
    await render(
      <ErklaerVideo
        video={video}
        titel="Schätz & Wette"
        sichtbar
        onSchliessen={zu}
        vonVorn
        schliesstAmEnde
      />,
    );
    await act(async () => {
      jest.advanceTimersByTime(video.dauer * 1000 + 300);
    });
    expect(screen.getByText('erklaerung.nochmal')).toBeTruthy();
    expect(zu).not.toHaveBeenCalled();
    // Noch einmal ansehen: Das Video bleibt offen.
    await fireEvent.press(screen.getByTestId('erklaervideo-knopf'));
    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      jest.advanceTimersByTime(AM_ENDE_ZU_MS + 1_000);
    });
    expect(zu).not.toHaveBeenCalled();
    // Wieder am Ende und niemand tippt: Es schließt sich.
    await act(async () => {
      jest.advanceTimersByTime(video.dauer * 1000);
    });
    await act(async () => {
      jest.advanceTimersByTime(AM_ENDE_ZU_MS + 100);
    });
    expect(zu).toHaveBeenCalledTimes(1);
  });

  it('bleibt am Ende offen, wenn man es selbst auf der Spielkarte geöffnet hat', async () => {
    const video = erklaervideo('schaetzWette')!;
    const zu = jest.fn();
    await render(<ErklaerVideo video={video} titel="Schätz & Wette" sichtbar onSchliessen={zu} />);
    await act(async () => {
      jest.advanceTimersByTime(video.dauer * 1000 + 300);
    });
    await act(async () => {
      jest.advanceTimersByTime(AM_ENDE_ZU_MS + 5_000);
    });
    expect(zu).not.toHaveBeenCalled();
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

  describe('Ton auf dem iPhone (DECISIONS.md „Erklärvideo: Ton auf dem iPhone festhalten“)', () => {
    const p = audio.__player as typeof audio.__player & {
      isLoaded?: boolean;
      playing?: boolean;
      currentTime?: number;
    };
    afterEach(() => {
      delete p.isLoaded;
      delete p.playing;
      delete p.currentTime;
    });
    const tick = async (ms: number) =>
      act(async () => {
        jest.advanceTimersByTime(ms);
      });

    it('lässt die Bilder kurz auf den Ton warten, solange er lädt', async () => {
      const video = erklaervideo('schaetzWette')!;
      p.isLoaded = false;
      p.playing = false;
      p.currentTime = 0;
      await render(
        <ErklaerVideo
          video={erklaervideo('schaetzWette')!}
          titel="x"
          sichtbar
          onSchliessen={() => {}}
          vonVorn
        />,
      );
      await tick(TON_WARTEN_MS - 300);
      expect(screen.getByTestId('erklaervideo-balken')).toHaveProp(
        'accessibilityValue',
        expect.objectContaining({ now: 0 }),
      );
      // Geladen und läuft: Ab jetzt zählt die Zeit des Tons.
      p.isLoaded = true;
      p.playing = true;
      p.currentTime = video.szenen[1]!.ab + 0.2;
      await tick(300);
      expect(screen.getByTestId('erklaervideo-bild-1')).toBeTruthy();
    });

    it('läuft nach der Wartezeit auch ohne Ton weiter', async () => {
      const video = erklaervideo('werVonUns')!;
      p.isLoaded = false;
      p.currentTime = 0;
      await render(
        <ErklaerVideo
          video={erklaervideo('werVonUns')!}
          titel="x"
          sichtbar
          onSchliessen={() => {}}
          vonVorn
        />,
      );
      await tick(TON_WARTEN_MS + video.szenen[1]!.ab * 1000 + 500);
      expect(screen.getByTestId('erklaervideo-bild-1')).toBeTruthy();
    });

    it('startet einen geladenen Ton, der nicht anläuft, ein paar Mal neu', async () => {
      p.isLoaded = true;
      p.playing = false;
      p.currentTime = 0;
      await render(
        <ErklaerVideo
          video={erklaervideo('fachgebiet')!}
          titel="x"
          sichtbar
          onSchliessen={() => {}}
          vonVorn
        />,
      );
      expect(p.play).toHaveBeenCalledTimes(1);
      await tick(TON_NEU_MS + 200);
      expect(p.play).toHaveBeenCalledTimes(2);
      await tick(TON_NEU_MS * (TON_NEU_VERSUCHE + 3));
      expect(p.play).toHaveBeenCalledTimes(1 + TON_NEU_VERSUCHE);
    });
  });
});
