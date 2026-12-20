import { renderHook } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';

import { useKlang } from './klang';

const audio = jest.requireMock('expo-audio') as {
  createAudioPlayer: jest.Mock;
  __player: { play: jest.Mock; seekTo: jest.Mock };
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
    expect(audio.__player.play).toHaveBeenCalledTimes(1);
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
