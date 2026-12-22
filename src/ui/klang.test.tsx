import { renderHook, waitFor } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';

import { stoppeKlang, useKlang } from './klang';

const audio = jest.requireMock('expo-audio') as {
  createAudioPlayer: jest.Mock;
  __player: { play: jest.Mock; pause: jest.Mock; seekTo: jest.Mock };
};

describe('Klänge', () => {
  beforeEach(() => jest.clearAllMocks());

  it('spielt den Klang von vorn, wenn Sound an ist', async () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, sound: true },
      geladen: true,
    });
    const { result } = await renderHook(() => useKlang());
    result.current('chip');
    expect(audio.__player.seekTo).toHaveBeenCalledWith(0);
    await waitFor(() => expect(audio.__player.play).toHaveBeenCalledTimes(1));
  });

  it('hält einen Klang sofort an, auch wenn er gerade erst startet (Walze überspringen)', async () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, sound: true },
      geladen: true,
    });
    const { result } = await renderHook(() => useKlang());
    result.current('walze');
    stoppeKlang('walze');
    expect(audio.__player.pause).toHaveBeenCalled();
    await new Promise((fertig) => setTimeout(fertig, 0));
    expect(audio.__player.play).not.toHaveBeenCalled();
    // Danach startet er wieder normal.
    result.current('walze');
    await waitFor(() => expect(audio.__player.play).toHaveBeenCalledTimes(1));
  });

  it('bleibt still, wenn Sound aus ist', async () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, sound: false },
      geladen: true,
    });
    const { result } = await renderHook(() => useKlang());
    result.current('stapel');
    expect(audio.__player.play).not.toHaveBeenCalled();
  });
});

describe('Audio-Modus', () => {
  it('spielt auch bei Stumm-Schalter und mischt mit anderer Musik, einmal pro Start', () => {
    const modus = jest.requireMock('expo-audio') as { setAudioModeAsync: jest.Mock };
    modus.setAudioModeAsync.mockClear();
    jest.isolateModules(() => {
      const frisch = jest.requireActual('./klang') as typeof import('./klang');
      frisch.ladeKlaenge();
      frisch.ladeKlaenge();
    });
    expect(modus.setAudioModeAsync).toHaveBeenCalledTimes(1);
    expect(modus.setAudioModeAsync).toHaveBeenCalledWith({
      playsInSilentMode: true,
      interruptionMode: 'mixWithOthers',
    });
  });
});
